import os
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .pdf_engine import check_engines, compress_pdf, merge_pdfs, split_pdf
from .security import (
    MAX_FILE_SIZE_BYTES,
    MAX_MERGE_FILES,
    MAX_TOTAL_MERGE_BYTES,
    MAX_TOTAL_MERGE_MB,
    check_rate_limit,
    ephemeral_workdir,
    read_upload_limited,
    sha256_bytes,
    sha256_iter,
    validate_pdf_bytes,
)

enable_docs = os.getenv("ENABLE_DOCS", "false").lower() == "true"

app = FastAPI(
    title="PDFDesk Isolated Engine",
    version="1.0.0",
    docs_url="/api/docs" if enable_docs else None,
    redoc_url=None,
    openapi_url="/api/openapi.json" if enable_docs else None,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
    expose_headers=[
        "X-Input-SHA256",
        "X-Output-SHA256",
        "X-Input-Size",
        "X-Output-Size",
        "Content-Disposition",
    ],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next) -> Response:
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@app.get("/api/v1/health")
def health() -> dict:
    return {
        "status": "ok",
        "mode": "ephemeral-ram",
        "engines": check_engines(),
    }


@app.post("/api/v1/pdf/merge")
async def api_merge(
    request: Request,
    files: Annotated[list[UploadFile], File(...)],
    sanitize_metadata: Annotated[bool, Form()] = True,
    password: Annotated[str | None, Form()] = None,
) -> Response:
    check_rate_limit(request)

    if len(files) < 2:
        raise HTTPException(status_code=400, detail="At least 2 PDF files are required to merge.")
    if len(files) > MAX_MERGE_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_MERGE_FILES} PDF files allowed per merge.",
        )

    raw_files: list[bytes] = []
    total_input_size = 0
    for f in files:
        fname = f.filename or "document.pdf"
        remaining = MAX_TOTAL_MERGE_BYTES - total_input_size
        if remaining <= 0:
            raise HTTPException(
                status_code=413,
                detail=f"Combined upload size exceeds {MAX_TOTAL_MERGE_MB} MB limit.",
            )
        data = await read_upload_limited(f, min(MAX_FILE_SIZE_BYTES, remaining), fname)
        validate_pdf_bytes(data, fname)
        raw_files.append(data)
        total_input_size += len(data)

    input_hash = sha256_iter(raw_files)
    clean_password = password.strip() if password and password.strip() else None

    with ephemeral_workdir() as workdir:
        out_bytes = merge_pdfs(
            raw_files,
            workdir=workdir,
            sanitize_metadata=sanitize_metadata,
            password=clean_password,
        )

    output_hash = sha256_bytes(out_bytes)
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="merged_document.pdf"',
            "X-Input-SHA256": input_hash,
            "X-Output-SHA256": output_hash,
            "X-Input-Size": str(total_input_size),
            "X-Output-Size": str(len(out_bytes)),
            "Cache-Control": "no-store",
        },
    )


@app.post("/api/v1/pdf/split")
async def api_split(
    request: Request,
    file: Annotated[UploadFile, File(...)],
    mode: Annotated[str, Form()] = "range",
    ranges: Annotated[str | None, Form()] = None,
    sanitize_metadata: Annotated[bool, Form()] = True,
    password: Annotated[str | None, Form()] = None,
) -> Response:
    check_rate_limit(request)

    fname = file.filename or "document.pdf"
    data = await read_upload_limited(file, MAX_FILE_SIZE_BYTES, fname)
    validate_pdf_bytes(data, fname)
    input_hash = sha256_bytes(data)
    clean_password = password.strip() if password and password.strip() else None

    with ephemeral_workdir() as workdir:
        out_bytes, media_type, out_name = split_pdf(
            data,
            mode=mode,
            ranges_str=ranges,
            workdir=workdir,
            sanitize_metadata=sanitize_metadata,
            password=clean_password,
        )

    output_hash = sha256_bytes(out_bytes)
    return Response(
        content=out_bytes,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{out_name}"',
            "X-Input-SHA256": input_hash,
            "X-Output-SHA256": output_hash,
            "X-Input-Size": str(len(data)),
            "X-Output-Size": str(len(out_bytes)),
            "Cache-Control": "no-store",
        },
    )


@app.post("/api/v1/pdf/compress")
async def api_compress(
    request: Request,
    file: Annotated[UploadFile, File(...)],
    preset: Annotated[str, Form()] = "balanced",
    sanitize_metadata: Annotated[bool, Form()] = True,
    password: Annotated[str | None, Form()] = None,
) -> Response:
    check_rate_limit(request)

    if preset not in ("lossless", "balanced", "aggressive"):
        raise HTTPException(status_code=400, detail="Preset must be 'lossless', 'balanced', or 'aggressive'.")

    fname = file.filename or "document.pdf"
    data = await read_upload_limited(file, MAX_FILE_SIZE_BYTES, fname)
    validate_pdf_bytes(data, fname)
    input_hash = sha256_bytes(data)
    clean_password = password.strip() if password and password.strip() else None

    with ephemeral_workdir() as workdir:
        out_bytes = compress_pdf(
            data,
            preset=preset,
            workdir=workdir,
            sanitize_metadata=sanitize_metadata,
            password=clean_password,
        )

    output_hash = sha256_bytes(out_bytes)
    return Response(
        content=out_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="compressed_document.pdf"',
            "X-Input-SHA256": input_hash,
            "X-Output-SHA256": output_hash,
            "X-Input-Size": str(len(data)),
            "X-Output-Size": str(len(out_bytes)),
            "Cache-Control": "no-store",
        },
    )
