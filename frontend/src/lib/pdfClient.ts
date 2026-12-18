import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";

export interface ProcessResult {
  blob: Blob;
  filename: string;
  inputSha256: string;
  outputSha256: string;
  inputSize: number;
  outputSize: number;
  executionMode: "local" | "server";
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function getPdfPageCount(file: File): Promise<number> {
  const buffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  return doc.getPageCount();
}

function stripMetadata(doc: PDFDocument): void {
  doc.setTitle("");
  doc.setAuthor("");
  doc.setSubject("");
  doc.setKeywords([]);
  doc.setProducer("");
  doc.setCreator("");
}

async function loadPdfSafely(buf: ArrayBuffer, filename?: string): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(buf);
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (msg.includes("encrypted")) {
      throw new Error(
        `Dokumen${filename ? ` '${filename}'` : ""} terkunci password. Buka kuncinya terlebih dahulu sebelum diproses.`
      );
    }
    throw new Error(
      `File${filename ? ` '${filename}'` : ""} tidak dapat dibaca atau rusak.`
    );
  }
}

function parsePageRanges(rangesStr: string, totalPages: number): number[] {
  const pages: number[] = [];
  const parts = rangesStr
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    throw new Error("Rentang halaman tidak boleh kosong.");
  }

  for (const part of parts) {
    if (part.includes("-")) {
      const [startStr, endStr] = part.split("-").map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > totalPages || start > end) {
        throw new Error(`Rentang halaman '${part}' tidak valid (maksimal ${totalPages} halaman).`);
      }
      for (let i = start; i <= end; i++) pages.push(i);
    } else {
      const num = Number(part);
      if (!Number.isInteger(num) || num < 1 || num > totalPages) {
        throw new Error(`Halaman '${part}' tidak valid (maksimal ${totalPages} halaman).`);
      }
      pages.push(num);
    }
  }
  return pages;
}

export async function mergePdfsClient(
  files: File[],
  sanitizeMetadata: boolean
): Promise<ProcessResult> {
  if (files.length < 2) {
    throw new Error("Pilih minimal 2 file PDF untuk digabungkan.");
  }

  const buffers = await Promise.all(files.map((f) => f.arrayBuffer()));
  const totalInputSize = buffers.reduce((acc, b) => acc + b.byteLength, 0);

  // Concatenate buffers for a deterministic input fingerprint
  const combined = new Uint8Array(totalInputSize);
  let offset = 0;
  for (const buf of buffers) {
    combined.set(new Uint8Array(buf), offset);
    offset += buf.byteLength;
  }
  const inputSha256 = await sha256Hex(combined.buffer);

  const mergedDoc = await PDFDocument.create();
  for (let i = 0; i < buffers.length; i++) {
    const srcDoc = await loadPdfSafely(buffers[i], files[i]?.name);
    const copiedPages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    for (const page of copiedPages) {
      mergedDoc.addPage(page);
    }
  }

  if (sanitizeMetadata) {
    stripMetadata(mergedDoc);
  }

  const outBytes = await mergedDoc.save({ useObjectStreams: true });
  const outBuffer = outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer;
  const outputSha256 = await sha256Hex(outBuffer);

  return {
    blob: new Blob([outBuffer], { type: "application/pdf" }),
    filename: "merged_document.pdf",
    inputSha256,
    outputSha256,
    inputSize: totalInputSize,
    outputSize: outBytes.byteLength,
    executionMode: "local",
  };
}

export async function splitPdfClient(
  file: File,
  mode: "range" | "each",
  ranges: string,
  sanitizeMetadata: boolean
): Promise<ProcessResult> {
  const buf = await file.arrayBuffer();
  const inputSha256 = await sha256Hex(buf);
  const srcDoc = await loadPdfSafely(buf, file.name);
  const totalPages = srcDoc.getPageCount();

  if (mode === "range") {
    const selected = parsePageRanges(ranges, totalPages);
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(
      srcDoc,
      selected.map((p) => p - 1)
    );
    for (const page of copied) {
      outDoc.addPage(page);
    }
    if (sanitizeMetadata) {
      stripMetadata(outDoc);
    }
    const outBytes = await outDoc.save({ useObjectStreams: true });
    const outBuffer = outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer;
    const outputSha256 = await sha256Hex(outBuffer);

    return {
      blob: new Blob([outBuffer], { type: "application/pdf" }),
      filename: "split_document.pdf",
      inputSha256,
      outputSha256,
      inputSize: buf.byteLength,
      outputSize: outBytes.byteLength,
      executionMode: "local",
    };
  }

  const zip = new JSZip();
  for (let i = 0; i < totalPages; i++) {
    const singleDoc = await PDFDocument.create();
    const [copiedPage] = await singleDoc.copyPages(srcDoc, [i]);
    singleDoc.addPage(copiedPage);
    if (sanitizeMetadata) {
      stripMetadata(singleDoc);
    }
    const bytes = await singleDoc.save({ useObjectStreams: true });
    const numLabel = String(i + 1).padStart(3, "0");
    zip.file(`page_${numLabel}.pdf`, bytes);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  const zipBuffer = await zipBlob.arrayBuffer();
  const outputSha256 = await sha256Hex(zipBuffer);

  return {
    blob: zipBlob,
    filename: "split_pages.zip",
    inputSha256,
    outputSha256,
    inputSize: buf.byteLength,
    outputSize: zipBlob.size,
    executionMode: "local",
  };
}

export async function compressPdfClient(
  file: File,
  sanitizeMetadata: boolean
): Promise<ProcessResult> {
  const buf = await file.arrayBuffer();
  const inputSha256 = await sha256Hex(buf);
  const doc = await loadPdfSafely(buf, file.name);

  if (sanitizeMetadata) {
    stripMetadata(doc);
  }

  const outBytes = await doc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  // Avoid inflating an already-optimized PDF when metadata sanitization isn't changing it
  const useOriginal = !sanitizeMetadata && outBytes.byteLength > buf.byteLength;
  const finalBuffer = useOriginal
    ? buf
    : (outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer);
  const outputSha256 = await sha256Hex(finalBuffer);

  return {
    blob: new Blob([finalBuffer], { type: "application/pdf" }),
    filename: "compressed_document.pdf",
    inputSha256,
    outputSha256,
    inputSize: buf.byteLength,
    outputSize: finalBuffer.byteLength,
    executionMode: "local",
  };
}
