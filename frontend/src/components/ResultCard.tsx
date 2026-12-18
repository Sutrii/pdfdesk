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
    <div className="rounded-lg border border-emerald-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
            <h3 className="text-xs font-semibold text-zinc-900">
              Dokumen Selesai Diproses
            </h3>
            <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
              {result.executionMode === "local" ? "Di Perangkat" : "Server RAM"}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500 font-mono-tabular">
            {result.filename} · {formatBytes(result.inputSize)} → {formatBytes(result.outputSize)}
            {deltaPercent > 0 && (
              <span className="ml-1.5 text-emerald-700 font-medium">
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
            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download Hasil
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded border border-zinc-200 bg-zinc-50/60 px-2.5 py-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Input SHA-256
            </span>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => handleCopy(result.inputSha256, "in")}
              className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              {copiedField === "in" ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" /> Disalin
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Salin
                </>
              )}
            </button>
          </div>
          <p className="mt-1 truncate font-mono text-[10px] text-zinc-700 font-mono-tabular" title={result.inputSha256}>
            {result.inputSha256}
          </p>
        </div>

        <div className="rounded border border-zinc-200 bg-zinc-50/60 px-2.5 py-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Output SHA-256
            </span>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => handleCopy(result.outputSha256, "out")}
              className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              {copiedField === "out" ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" /> Disalin
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Salin
                </>
              )}
            </button>
          </div>
          <p className="mt-1 truncate font-mono text-[10px] text-zinc-700 font-mono-tabular" title={result.outputSha256}>
            {result.outputSha256}
          </p>
        </div>
      </div>
    </div>
  );
}
