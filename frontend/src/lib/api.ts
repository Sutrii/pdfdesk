import type { ProcessResult } from "./pdfClient";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface ServerHealth {
  available: boolean;
  engines?: {
    qpdf: boolean;
    ghostscript: boolean;
    tmpfs: boolean;
  };
}

export async function checkServerHealth(): Promise<ServerHealth> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${API_BASE}/api/v1/health`, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return { available: false };
    const data = await res.json();
    return { available: true, engines: data.engines };
  } catch {
    return { available: false };
  }
}

async function parseServerResponse(res: Response, fallbackName: string): Promise<ProcessResult> {
  if (!res.ok) {
    let detail = "Gagal memproses dokumen di server.";
    try {
      const errJson = await res.json();
      if (errJson?.detail) detail = errJson.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackName;

  return {
    blob,
    filename,
    inputSha256: res.headers.get("X-Input-SHA256") || "-",
    outputSha256: res.headers.get("X-Output-SHA256") || "-",
    inputSize: Number(res.headers.get("X-Input-Size") || "0"),
    outputSize: Number(res.headers.get("X-Output-Size") || String(blob.size)),
    executionMode: "server",
  };
}

export async function mergePdfsServer(
  files: File[],
  sanitizeMetadata: boolean,
  password?: string
): Promise<ProcessResult> {
  const form = new FormData();
  for (const file of files) {
    form.append("files", file);
  }
  form.append("sanitize_metadata", String(sanitizeMetadata));
  if (password?.trim()) form.append("password", password.trim());

  const res = await fetch(`${API_BASE}/api/v1/pdf/merge`, {
    method: "POST",
    body: form,
  });
  return parseServerResponse(res, "merged_document.pdf");
}

export async function splitPdfServer(
  file: File,
  mode: "range" | "each",
  ranges: string,
  sanitizeMetadata: boolean,
  password?: string
): Promise<ProcessResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("mode", mode);
  if (mode === "range") form.append("ranges", ranges);
  form.append("sanitize_metadata", String(sanitizeMetadata));
  if (password?.trim()) form.append("password", password.trim());

  const res = await fetch(`${API_BASE}/api/v1/pdf/split`, {
    method: "POST",
    body: form,
  });
  return parseServerResponse(res, mode === "each" ? "split_pages.zip" : "split_document.pdf");
}

export async function compressPdfServer(
  file: File,
  preset: "lossless" | "balanced" | "aggressive",
  sanitizeMetadata: boolean,
  password?: string
): Promise<ProcessResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("preset", preset);
  form.append("sanitize_metadata", String(sanitizeMetadata));
  if (password?.trim()) form.append("password", password.trim());

  const res = await fetch(`${API_BASE}/api/v1/pdf/compress`, {
    method: "POST",
    body: form,
  });
  return parseServerResponse(res, "compressed_document.pdf");
}
