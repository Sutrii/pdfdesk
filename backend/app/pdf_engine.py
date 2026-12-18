import io
import os
import secrets
import shutil
import subprocess
import zipfile
from pathlib import Path
from typing import Sequence

from fastapi import HTTPException
from pypdf import PdfReader, PdfWriter

PROCESS_TIMEOUT_SEC = int(os.getenv("PROCESS_TIMEOUT_SEC", "120"))


def _which_bin(name: str) -> str | None:
    return shutil.which(name)


def check_engines() -> dict[str, bool]:
    return {
        "qpdf": _which_bin("qpdf") is not None,
        "ghostscript": _which_bin("gs") is not None,
        "tmpfs": Path("/dev/shm").exists(),
    }


def _run_cmd(cmd: Sequence[str], cwd: Path) -> None:
    try:
        res = subprocess.run(
            list(cmd),
            cwd=str(cwd),
            capture_output=True,
            timeout=PROCESS_TIMEOUT_SEC,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(
            status_code=504,
            detail="PDF processing timed out.",
        ) from exc

    # qpdf exit code 3 means succeeded with warnings
    if res.returncode not in (0, 3) and cmd[0].endswith("qpdf"):
        err = res.stderr.decode("utf-8", errors="ignore").strip()
        raise HTTPException(status_code=422, detail=f"QPDF error: {err or 'Failed to process PDF'}")
    if res.returncode != 0 and not cmd[0].endswith("qpdf"):
        err = res.stderr.decode("utf-8", errors="ignore").strip()
        raise HTTPException(status_code=422, detail=f"Engine error: {err or 'Failed to process PDF'}")


def _strip_metadata_file(src: Path, dst: Path) -> None:
    """Remove PDF Info dictionary and XMP metadata streams."""
    reader = PdfReader(str(src))
    writer = PdfWriter()
    writer.append(reader)
    writer.add_metadata({})
    if hasattr(writer, "xmp_metadata"):
        writer.xmp_metadata = None
    with dst.open("wb") as f:
        writer.write(f)


def _encrypt_pdf_file(src: Path, dst: Path, password: str) -> None:
    """Encrypt PDF with AES-256 via QPDF."""
    qpdf = _which_bin("qpdf")
    if not qpdf:
        # Fallback to pypdf AES-256 if qpdf binary isn't installed locally
        reader = PdfReader(str(src))
        writer = PdfWriter()
        writer.append(reader)
        writer.encrypt(password, algorithm="AES-256")
        with dst.open("wb") as f:
            writer.write(f)
        return

    owner_pw = secrets.token_urlsafe(24)
    _run_cmd(
        [qpdf, "--encrypt", password, owner_pw, "256", "--", str(src), str(dst)],
        cwd=src.parent,
    )


def _finalize_pdf(
    current: Path,
    workdir: Path,
    sanitize_metadata: bool,
    password: str | None,
) -> bytes:
    """Apply optional metadata sanitization and AES-256 encryption, then return bytes."""
    active = current
    if sanitize_metadata:
        sanitized = workdir / "sanitized.pdf"
        _strip_metadata_file(active, sanitized)
        active = sanitized

    if password:
        encrypted = workdir / "encrypted.pdf"
        _encrypt_pdf_file(active, encrypted, password)
        active = encrypted

    return active.read_bytes()


def parse_page_ranges(ranges_str: str, total_pages: int) -> list[int]:
    """Parse 1-based page ranges like '1-3, 5, 7-9' into sorted/ordered 1-based page numbers."""
    pages: list[int] = []
    parts = [p.strip() for p in ranges_str.split(",") if p.strip()]
    if not parts:
        raise HTTPException(status_code=400, detail="Page range cannot be empty.")

    for part in parts:
        if "-" in part:
            bounds = part.split("-", 1)
            if len(bounds) != 2 or not bounds[0].strip().isdigit() or not bounds[1].strip().isdigit():
                raise HTTPException(status_code=400, detail=f"Invalid page range: '{part}'")
            start, end = int(bounds[0].strip()), int(bounds[1].strip())
            if start < 1 or end > total_pages or start > end:
                raise HTTPException(
                    status_code=400,
                    detail=f"Page range '{part}' is out of bounds (1-{total_pages}).",
                )
            pages.extend(range(start, end + 1))
        else:
            if not part.isdigit():
                raise HTTPException(status_code=400, detail=f"Invalid page number: '{part}'")
            num = int(part)
            if num < 1 or num > total_pages:
                raise HTTPException(
                    status_code=400,
                    detail=f"Page {num} is out of bounds (1-{total_pages}).",
                )
            pages.append(num)
    return pages


def merge_pdfs(
    files_bytes: list[bytes],
    workdir: Path,
    sanitize_metadata: bool = True,
    password: str | None = None,
) -> bytes:
    qpdf = _which_bin("qpdf")
    input_paths: list[Path] = []
    for idx, data in enumerate(files_bytes):
        p = workdir / f"in_{idx}.pdf"
        p.write_bytes(data)
        input_paths.append(p)

    merged = workdir / "merged.pdf"
    if qpdf:
        cmd = [qpdf, "--empty", "--pages", *[str(p) for p in input_paths], "--", str(merged)]
        _run_cmd(cmd, cwd=workdir)
    else:
        writer = PdfWriter()
        for p in input_paths:
            writer.append(str(p))
        with merged.open("wb") as f:
            writer.write(f)

    return _finalize_pdf(merged, workdir, sanitize_metadata, password)


def split_pdf(
    pdf_bytes: bytes,
    mode: str,
    ranges_str: str | None,
    workdir: Path,
    sanitize_metadata: bool = True,
    password: str | None = None,
) -> tuple[bytes, str, str]:
    """Return (payload_bytes, media_type, filename)."""
    src = workdir / "source.pdf"
    src.write_bytes(pdf_bytes)

    reader = PdfReader(str(src))
    total_pages = len(reader.pages)
    if total_pages == 0:
        raise HTTPException(status_code=400, detail="PDF has no pages.")

    qpdf = _which_bin("qpdf")

    if mode == "range":
        if not ranges_str:
            raise HTTPException(status_code=400, detail="Page ranges are required for 'range' mode.")
        selected = parse_page_ranges(ranges_str, total_pages)
        out_pdf = workdir / "split_range.pdf"

        if qpdf:
            page_arg = ",".join(str(p) for p in selected)
            _run_cmd([qpdf, "--empty", "--pages", str(src), page_arg, "--", str(out_pdf)], cwd=workdir)
        else:
            writer = PdfWriter()
            for p_num in selected:
                writer.add_page(reader.pages[p_num - 1])
            with out_pdf.open("wb") as f:
                writer.write(f)

        final_bytes = _finalize_pdf(out_pdf, workdir, sanitize_metadata, password)
        return final_bytes, "application/pdf", "split_document.pdf"

    if mode == "each":
        zip_buf = io.BytesIO()
        with zipfile.ZipFile(zip_buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for page_num in range(1, total_pages + 1):
                page_pdf = workdir / f"page_{page_num}.pdf"
                if qpdf:
                    _run_cmd(
                        [qpdf, "--empty", "--pages", str(src), str(page_num), "--", str(page_pdf)],
                        cwd=workdir,
                    )
                else:
                    writer = PdfWriter()
                    writer.add_page(reader.pages[page_num - 1])
                    with page_pdf.open("wb") as f:
                        writer.write(f)

                page_bytes = _finalize_pdf(page_pdf, workdir, sanitize_metadata, password)
                zf.writestr(f"page_{page_num:03d}.pdf", page_bytes)

        return zip_buf.getvalue(), "application/zip", "split_pages.zip"

    raise HTTPException(status_code=400, detail="Invalid split mode. Use 'range' or 'each'.")


def compress_pdf(
    pdf_bytes: bytes,
    preset: str,
    workdir: Path,
    sanitize_metadata: bool = True,
    password: str | None = None,
) -> bytes:
    src = workdir / "source.pdf"
    src.write_bytes(pdf_bytes)
    compressed = workdir / "compressed.pdf"

    gs = _which_bin("gs")
    qpdf = _which_bin("qpdf")

    gs_settings = {
        "balanced": "/ebook",     # 150 DPI images
        "aggressive": "/screen",  # 72 DPI images
    }

    if preset in gs_settings and gs:
        _run_cmd(
            [
                gs,
                "-sDEVICE=pdfwrite",
                "-dCompatibilityLevel=1.5",
                f"-dPDFSETTINGS={gs_settings[preset]}",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                "-dDetectDuplicateImages=true",
                "-dCompressFonts=true",
                "-dSubsetFonts=true",
                f"-sOutputFile={compressed}",
                str(src),
            ],
            cwd=workdir,
        )
    elif qpdf:
        _run_cmd(
            [
                qpdf,
                "--object-streams=generate",
                "--compress-streams=y",
                "--recompress-flate",
                "--linearize",
                str(src),
                str(compressed),
            ],
            cwd=workdir,
        )
    else:
        reader = PdfReader(str(src))
        writer = PdfWriter()
        writer.append(reader)
        for page in writer.pages:
            page.compress_content_streams()
        with compressed.open("wb") as f:
            writer.write(f)

    # Keep original if compression did not reduce size (and no encryption/sanitization forced)
    if compressed.exists() and compressed.stat().st_size > src.stat().st_size and preset == "lossless":
        compressed = src

    return _finalize_pdf(compressed, workdir, sanitize_metadata, password)
