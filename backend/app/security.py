import hashlib
import os
import shutil
import tempfile
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from pathlib import Path
from typing import Iterable, Iterator

from fastapi import HTTPException, Request, UploadFile

MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "250"))
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
MAX_MERGE_FILES = int(os.getenv("MAX_MERGE_FILES", "20"))
MAX_TOTAL_MERGE_MB = int(os.getenv("MAX_TOTAL_MERGE_MB", "300"))
MAX_TOTAL_MERGE_BYTES = MAX_TOTAL_MERGE_MB * 1024 * 1024
MAX_PAGES = int(os.getenv("MAX_PAGES", "500"))
RATE_LIMIT_PER_MIN = int(os.getenv("RATE_LIMIT_PER_MIN", "20"))

PDF_MAGIC = b"%PDF-"
_CHUNK_SIZE = 1024 * 1024  # 1 MB

# Simple in-memory sliding window per client IP
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)


def check_rate_limit(request: Request) -> None:
    """Enforce per-IP sliding window rate limiting on PDF processing endpoints."""
    if RATE_LIMIT_PER_MIN <= 0:
        return
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    window_start = now - 60.0
    bucket = _rate_buckets[client_ip]

    while bucket and bucket[0] < window_start:
        bucket.popleft()

    if len(bucket) >= RATE_LIMIT_PER_MIN:
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a minute before trying again.",
        )
    bucket.append(now)


def sha256_bytes(data: bytes) -> str:
    """Return lowercase hex SHA-256 digest of raw bytes."""
    return hashlib.sha256(data).hexdigest()


def sha256_iter(chunks: Iterable[bytes]) -> str:
    """Return lowercase hex SHA-256 digest across multiple byte buffers without concatenating."""
    h = hashlib.sha256()
    for chunk in chunks:
        h.update(chunk)
    return h.hexdigest()


async def read_upload_limited(upload: UploadFile, max_bytes: int, filename: str) -> bytes:
    """Stream upload in chunks and abort immediately if size exceeds max_bytes."""
    buf = bytearray()
    while True:
        chunk = await upload.read(_CHUNK_SIZE)
        if not chunk:
            break
        if len(buf) + len(chunk) > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File '{filename}' exceeds {max_bytes // (1024 * 1024)} MB limit.",
            )
        buf.extend(chunk)
    return bytes(buf)


def validate_pdf_bytes(data: bytes, filename: str = "file.pdf") -> None:
    """Verify file is non-empty, within size limits, and starts with PDF magic bytes."""
    if not data:
        raise HTTPException(status_code=400, detail=f"File '{filename}' is empty.")
    if len(data) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File '{filename}' exceeds {MAX_FILE_SIZE_MB} MB limit.",
        )
    header = data[:1024].lstrip()
    if not header.startswith(PDF_MAGIC):
        raise HTTPException(
            status_code=400,
            detail=f"File '{filename}' is not a valid PDF document.",
        )


def _get_ram_tmp_base() -> str | None:
    """Prefer /dev/shm (RAM-disk tmpfs) on Linux containers for zero-disk-trace processing."""
    shm = Path("/dev/shm")
    if shm.exists() and shm.is_dir() and os.access(shm, os.W_OK):
        return str(shm)
    return None


@contextmanager
def ephemeral_workdir() -> Iterator[Path]:
    """Create an isolated temporary directory (RAM-backed when available) and wipe on exit."""
    base_dir = _get_ram_tmp_base()
    tmp_path = Path(tempfile.mkdtemp(prefix="pdfdesk_", dir=base_dir))
    try:
        yield tmp_path
    finally:
        shutil.rmtree(tmp_path, ignore_errors=True)
