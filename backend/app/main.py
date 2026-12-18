import os
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .pdf_engine import check_engines, compress_pdf, merge_pdfs, split_pdf
from .security import ephemeral_workdir, sha256_bytes, validate_pdf_bytes

app = FastAPI(
    title="PDFDesk Isolated Engine",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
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
    allow_headers=["*"],
    expose_headers=[
        "X-Input-SHA256",
        "X-Output-SHA256",
        "X-Input-Size",
        "X-Output-Size",
        "Content-Disposition",
    ],
)


@app.get("/api/v1/health")
def health() -> dict:
    return {
        "status": "ok",
        "mode": "ephemeral-ram",
        "engines": check_engines(),
    }


@app.post("/api/v1/pdf/merge")
async def api_merge(
    files: Annotated[list[UploadFile], File(...)],
    sanitize_metadata: Annotated[bool, Form()] = True,
    password: Annotated[str | None, Form()] = None,
) -> Response:
    if len(files) < 2:
        raise HTTPException(status_code=400, detail="At least 2 PDF files are required to merge.")

    raw_files: list[bytes] = []
    total_input_size = 0
    for f in files:
        data = await f.read()
        validate_pdf_bytes(data, f.filename or "document.pdf")
        raw_files.append(data)
        total_input_size += len(data)

    input_hash = sha256_bytes(b"".join(raw_files))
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
    file: Annotated[UploadFile, File(...)],
    mode: Annotated[str, Form()] = "range",
    ranges: Annotated[str | None, Form()] = None,
    sanitize_metadata: Annotated[bool, Form()] = True,
    password: Annotated[str | None, Form()] = None,
) -> Response:
    data = await file.read()
    validate_pdf_bytes(data, file.filename or "document.pdf")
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
    file: Annotated[UploadFile, File(...)],
    preset: Annotated[str, Form()] = "balanced",
    sanitize_metadata: Annotated[bool, Form()] = True,
    password: Annotated[str | None, Form()] = None,
) -> Response:
    if preset not in ("lossless", "balanced", "aggressive"):
        raise HTTPException(status_code=400, detail="Preset must be 'lossless', 'balanced', or 'aggressive'.")

    data = await file.read()
    validate_pdf_bytes(data, file.filename or "document.pdf")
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
