import hashlib
import os
import shutil
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from fastapi import HTTPException

MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "250"))
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
PDF_MAGIC = b"%PDF-"


def sha256_bytes(data: bytes) -> str:
    """Return lowercase hex SHA-256 digest of raw bytes."""
    return hashlib.sha256(data).hexdigest()


def validate_pdf_bytes(data: bytes, filename: str = "file.pdf") -> None:
    """Verify file is non-empty, within size limits, and starts with PDF magic bytes."""
    if not data:
        raise HTTPException(status_code=400, detail=f"File '{filename}' is empty.")
    if len(data) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File '{filename}' exceeds {MAX_FILE_SIZE_MB} MB limit.",
        )
    # Allow leading whitespace/BOM before %PDF- as some generators emit it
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
    tmp_path = Path(tempfile.mkdtemp(prefix="auditpdf_", dir=base_dir))
    try:
        yield tmp_path
    finally:
        shutil.rmtree(tmp_path, ignore_errors=True)
