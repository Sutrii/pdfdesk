"use client";

import { Check, Copy, Download, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { ProcessResult } from "@/lib/pdfClient";

interface ResultCardProps {
  result: ProcessResult;
  onReset: () => void;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

export function ResultCard({ result, onReset }: ResultCardProps) {
  const [copiedField, setCopiedField] = useState<"in" | "out" | null>(null);

  const deltaPercent =
    result.inputSize > 0
      ? Math.round(((result.inputSize - result.outputSize) / result.inputSize) * 100)
      : 0;

  const handleCopy = async (text: string, field: "in" | "out") => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleDownload = () => {
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="hc-card rounded-lg border border-emerald-300 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
            <h3 className="text-sm font-semibold text-zinc-900">
              Dokumen Selesai Diproses
            </h3>
            <span className="rounded border border-zinc-300 bg-zinc-50 px-2 py-0.5 text-xs font-medium text-zinc-700">
              {result.executionMode === "local" ? "Di Perangkat" : "Server RAM"}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-zinc-700 hc-muted font-mono-tabular">
            {result.filename} · {formatBytes(result.inputSize)} → {formatBytes(result.outputSize)}
            {deltaPercent > 0 && (
              <span className="ml-2 text-emerald-700 font-semibold">
                (-{deltaPercent}%)
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            suppressHydrationWarning
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#114B3F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C382F] transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Unduh Hasil
          </button>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <p className="text-xs text-stone-600 hc-muted leading-relaxed">
          <strong>Segel Keaslian Dokumen (SHA-256):</strong> Kode unik berfungsi sebagai sidik jari digital untuk memastikan keaslian dan keutuhan dokumen setelah diproses.
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded border border-[#E4E1D8] bg-[#FAF9F6] px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700 hc-muted">
                Dokumen Asli (Input)
              </span>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => handleCopy(result.inputSha256, "in")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#114B3F] hover:text-[#0C382F] cursor-pointer"
              >
                {copiedField === "in" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Disalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin
                  </>
                )}
              </button>
            </div>
            <p className="mt-1 truncate font-mono text-xs text-stone-800 font-mono-tabular" title={result.inputSha256}>
              {result.inputSha256}
            </p>
          </div>

          <div className="rounded border border-[#E4E1D8] bg-[#FAF9F6] px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700 hc-muted">
                Dokumen Hasil (Output)
              </span>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => handleCopy(result.outputSha256, "out")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#114B3F] hover:text-[#0C382F] cursor-pointer"
              >
                {copiedField === "out" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Disalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin
                  </>
                )}
              </button>
            </div>
            <p className="mt-1 truncate font-mono text-xs text-stone-800 font-mono-tabular" title={result.outputSha256}>
              {result.outputSha256}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
