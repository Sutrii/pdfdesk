"use client";

import {
  ArrowDown,
  ArrowUp,
  Contrast,
  FileText,
  HelpCircle,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DocumentVector } from "@/components/DocumentVector";
import { GuideModal } from "@/components/GuideModal";
import { formatBytes, ResultCard } from "@/components/ResultCard";
import {
  checkServerHealth,
  compressPdfServer,
  mergePdfsServer,
  splitPdfServer,
  type ServerHealth,
} from "@/lib/api";
import {
  compressPdfClient,
  getPdfPageCount,
  mergePdfsClient,
  splitPdfClient,
  type ProcessResult,
} from "@/lib/pdfClient";

type ToolTab = "merge" | "split" | "compress";
type ExecutionEnv = "local" | "server";
type SplitMode = "range" | "each";
type CompressPreset = "lossless" | "balanced" | "aggressive";
type TextScale = "normal" | "large" | "xlarge";

interface QueuedFile {
  id: string;
  file: File;
  pages: number | null;
}

const SCALE_PX: Record<TextScale, string> = {
  normal: "16px",
  large: "18px",
  xlarge: "20px",
};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ToolTab>("merge");
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [execEnv, setExecEnv] = useState<ExecutionEnv>("local");
  const [serverHealth, setServerHealth] = useState<ServerHealth>({ available: false });
  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  // Accessibility preferences
  const [textScale, setTextScale] = useState<TextScale>("normal");
  const [highContrast, setHighContrast] = useState<boolean>(false);

  // Split options
  const [splitMode, setSplitMode] = useState<SplitMode>("range");
  const [pageRanges, setPageRanges] = useState<string>("1-2");

  // Compress options
  const [compressPreset, setCompressPreset] = useState<CompressPreset>("lossless");

  // Security options
  const [sanitizeMetadata, setSanitizeMetadata] = useState<boolean>(true);
  const [password, setPassword] = useState<string>("");

  // Processing state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkServerHealth().then(setServerHealth);
    const savedScale = localStorage.getItem("pdfdesk_text_scale") as TextScale | null;
    const savedContrast = localStorage.getItem("pdfdesk_high_contrast") === "true";
    if (savedScale && SCALE_PX[savedScale]) setTextScale(savedScale);
    if (savedContrast) setHighContrast(true);
  }, []);

  useEffect(() => {
    document.documentElement.style.fontSize = SCALE_PX[textScale];
    localStorage.setItem("pdfdesk_text_scale", textScale);
  }, [textScale]);

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", highContrast);
    localStorage.setItem("pdfdesk_high_contrast", String(highContrast));
  }, [highContrast]);

  const addFiles = useCallback(
    async (incoming: FileList | File[]) => {
      setError(null);
      setResult(null);

      const pdfs = Array.from(incoming).filter(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );

      if (pdfs.length === 0) {
        setError("Hanya file berformat .pdf yang didukung.");
        return;
      }

      const mapped: QueuedFile[] = await Promise.all(
        pdfs.map(async (file) => {
          let pages: number | null = null;
          try {
            pages = await getPdfPageCount(file);
          } catch {
            pages = null;
          }
          return {
            id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
            file,
            pages,
          };
        })
      );

      if (activeTab === "merge") {
        setFiles((prev) => [...prev, ...mapped]);
      } else {
        setFiles([mapped[0]]);
      }
    },
    [activeTab]
  );

  const handleTabChange = (tab: ToolTab) => {
    setActiveTab(tab);
    setError(null);
    setResult(null);
    if (tab !== "merge" && files.length > 1) {
      setFiles([files[0]]);
    }
  };

  const moveFile = (index: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setResult(null);
  };

  const requiresServer =
    execEnv === "server" ||
    password.trim().length > 0 ||
    (activeTab === "compress" && compressPreset !== "lossless");

  const handleProcess = async () => {
    setError(null);
    setResult(null);

    if (files.length === 0) {
      setError("Pilih minimal satu file PDF terlebih dahulu.");
      return;
    }
    if (activeTab === "merge" && files.length < 2) {
      setError("Mode Merge membutuhkan minimal 2 file PDF.");
      return;
    }
    if (requiresServer && !serverHealth.available) {
      setError(
        "Opsi ini (Kompresi DPI / Password AES-256 / Server Aman) membutuhkan backend aktif. Jalankan backend atau pilih mode Di Perangkat Anda."
      );
      return;
    }

    setIsProcessing(true);
    try {
      const rawFiles = files.map((f) => f.file);
      let res: ProcessResult;

      if (requiresServer) {
        if (activeTab === "merge") {
          res = await mergePdfsServer(rawFiles, sanitizeMetadata, password);
        } else if (activeTab === "split") {
          res = await splitPdfServer(
            rawFiles[0],
            splitMode,
            pageRanges,
            sanitizeMetadata,
            password
          );
        } else {
          res = await compressPdfServer(
            rawFiles[0],
            compressPreset,
            sanitizeMetadata,
            password
          );
        }
      } else {
        if (activeTab === "merge") {
          res = await mergePdfsClient(rawFiles, sanitizeMetadata);
        } else if (activeTab === "split") {
          res = await splitPdfClient(
            rawFiles[0],
            splitMode,
            pageRanges,
            sanitizeMetadata
          );
        } else {
          res = await compressPdfClient(rawFiles[0], sanitizeMetadata);
        }
      }

      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat memproses PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#fafafa] text-zinc-900">
      {/* Top Bar with Accessibility Controls */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 bg-zinc-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-zinc-900 leading-tight">
                PDFDesk
              </h1>
              <p className="text-xs text-zinc-600 hc-muted">
                Olah Dokumen PDF Secara Aman &amp; Privat
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Accessibility: Font Size */}
            <div
              className="hc-card inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 p-0.5"
              role="group"
              aria-label="Ukuran teks"
            >
              <span className="px-2 text-xs font-medium text-zinc-600 hc-muted hidden sm:inline">
                Teks:
              </span>
              {(
                [
                  { id: "normal", label: "A", title: "Ukuran Normal" },
                  { id: "large", label: "A+", title: "Ukuran Besar" },
                  { id: "xlarge", label: "A++", title: "Ukuran Ekstra Besar" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  suppressHydrationWarning
                  title={item.title}
                  aria-label={item.title}
                  onClick={() => setTextScale(item.id)}
                  className={`rounded px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    textScale === item.id
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-700 hover:bg-zinc-200/70"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Accessibility: High Contrast */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setHighContrast((v) => !v)}
              aria-pressed={highContrast}
              title="Aktifkan mode kontras tinggi agar teks lebih jelas"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                highContrast
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <Contrast className="h-3.5 w-3.5" />
              Kontras Tinggi
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setGuideOpen(true)}
              className="hc-card inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 text-zinc-600" />
              Panduan
            </button>

            <div className="hidden md:flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 hc-muted">
              <span
                className={`h-2 w-2 rounded-full ${
                  serverHealth.available ? "bg-emerald-600" : "bg-zinc-400"
                }`}
              />
              <span>
                {serverHealth.available ? "Server: Online" : "Mode Lokal Siap"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Single-Screen Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 flex flex-col justify-center px-6 py-5">
        {/* Segmented Tool Switcher */}
        <div className="mb-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="hc-card inline-flex rounded-lg border border-zinc-200 bg-white p-1">
            {(
              [
                { id: "merge", label: "Gabung (Merge)" },
                { id: "split", label: "Pisah (Split)" },
                { id: "compress", label: "Kompres (Compress)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                suppressHydrationWarning
                onClick={() => handleTabChange(tab.id)}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-700 hover:text-zinc-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-sm text-zinc-700 hc-muted">
            {activeTab === "merge" && "Gabungkan beberapa dokumen PDF menjadi satu file terurut."}
            {activeTab === "split" && "Ambil halaman tertentu atau pecah menjadi dokumen terpisah."}
            {activeTab === "compress" && "Perkecil ukuran PDF agar mudah dikirim dan diarsipkan."}
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-12 items-stretch">
          {/* Left Panel: Dropzone, File Queue, Tool Options & Result */}
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple={activeTab === "merge"}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />

            {files.length === 0 ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files.length > 0) {
                    addFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`hc-card group flex-1 min-h-[280px] flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
                  isDragging
                    ? "border-zinc-900 bg-zinc-100/70"
                    : "border-zinc-300 bg-white hover:border-zinc-500"
                }`}
              >
                <DocumentVector active={isDragging} />
                <p className="mt-3 text-base font-semibold text-zinc-900">
                  {activeTab === "merge"
                    ? "Pilih atau seret beberapa file PDF ke sini"
                    : "Pilih atau seret satu file PDF ke sini"}
                </p>
                <p className="mt-1 text-sm text-zinc-600 hc-muted">
                  Format .pdf · Aman tanpa penyimpanan permanen
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-900 group-hover:bg-zinc-900 group-hover:text-white transition-colors">
                  <Plus className="h-4 w-4" />
                  Pilih File PDF
                </span>
              </div>
            ) : (
              <div className="hc-card rounded-lg border border-zinc-200 bg-white">
                <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
                  <span className="text-sm font-semibold text-zinc-900">
                    Dokumen Terpilih ({files.length})
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-sm font-medium text-zinc-800 hover:text-zinc-950 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      {activeTab === "merge" ? "Tambah File" : "Ganti File"}
                    </button>
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => {
                        setFiles([]);
                        setResult(null);
                      }}
                      className="text-sm text-zinc-600 hover:text-zinc-950 cursor-pointer"
                    >
                      Bersihkan
                    </button>
                  </div>
                </div>
                <ul className="max-h-44 divide-y divide-zinc-100 overflow-y-auto">
                  {files.map((item, idx) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText className="h-5 w-5 shrink-0 text-zinc-500" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900">
                            {item.file.name}
                          </p>
                          <p className="font-mono text-xs text-zinc-600 hc-muted font-mono-tabular">
                            {formatBytes(item.file.size)}
                            {item.pages !== null && ` · ${item.pages} halaman`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {activeTab === "merge" && (
                          <>
                            <button
                              type="button"
                              suppressHydrationWarning
                              disabled={idx === 0}
                              onClick={() => moveFile(idx, -1)}
                              aria-label="Naikkan urutan"
                              className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              suppressHydrationWarning
                              disabled={idx === files.length - 1}
                              onClick={() => moveFile(idx, 1)}
                              aria-label="Turunkan urutan"
                              className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          suppressHydrationWarning
                          onClick={() => removeFile(item.id)}
                          aria-label="Hapus file"
                          className="rounded p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tool-specific controls */}
            {activeTab === "split" && (
              <div className="hc-card rounded-lg border border-zinc-200 bg-white p-4 space-y-3">
                <span className="block text-sm font-semibold text-zinc-900">
                  Metode Pemecahan Halaman
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setSplitMode("range")}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      splitMode === "range"
                        ? "border-zinc-900 bg-zinc-50 font-semibold text-zinc-900"
                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    Rentang Halaman
                  </button>
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setSplitMode("each")}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      splitMode === "each"
                        ? "border-zinc-900 bg-zinc-50 font-semibold text-zinc-900"
                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    Pisah Tiap Halaman (ZIP)
                  </button>
                </div>

                {splitMode === "range" && (
                  <div className="flex items-center gap-3">
                    <label className="shrink-0 text-sm font-medium text-zinc-700">
                      Halaman:
                    </label>
                    <input
                      type="text"
                      suppressHydrationWarning
                      value={pageRanges}
                      onChange={(e) => setPageRanges(e.target.value)}
                      placeholder="Contoh: 1-3, 5, 8-10"
                      className="hc-input w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === "compress" && (
              <div className="hc-card rounded-lg border border-zinc-200 bg-white p-4 space-y-3">
                <span className="block text-sm font-semibold text-zinc-900">
                  Tingkat Kompresi
                </span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: "lossless",
                        title: "Lossless",
                        desc: "Kualitas 100% utuh (Lokal).",
                      },
                      {
                        id: "balanced",
                        title: "Balanced",
                        desc: "150 DPI, pas untuk scan (Server).",
                      },
                      {
                        id: "aggressive",
                        title: "Aggressive",
                        desc: "72 DPI, ukuran terkecil (Server).",
                      },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setCompressPreset(preset.id)}
                      className={`rounded-md border p-3 text-left transition-colors cursor-pointer ${
                        compressPreset === preset.id
                          ? "border-zinc-900 bg-zinc-50"
                          : "border-zinc-200 hover:bg-zinc-50"
                      }`}
                    >
                      <div className="text-sm font-semibold text-zinc-900">
                        {preset.title}
                      </div>
                      <div className="mt-1 text-xs leading-snug text-zinc-600 hc-muted">
                        {preset.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Result Area */}
            {result && (
              <ResultCard
                result={result}
                onReset={() => {
                  setResult(null);
                  setError(null);
                }}
              />
            )}
          </div>

          {/* Right Panel: Security & Execution */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="hc-card flex-1 flex flex-col justify-between rounded-lg border border-zinc-200 bg-white p-5 space-y-4">
              <div className="space-y-4">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 hc-muted">
                    Tempat Pemrosesan File
                  </h2>
                  <p className="mt-1 text-xs text-zinc-600 hc-muted">
                    Mode lokal mengolah file langsung di perangkat Anda tanpa internet.
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setExecEnv("local")}
                      className={`rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        !requiresServer
                          ? "border-zinc-900 bg-zinc-50"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      <div className="text-sm font-semibold text-zinc-900">
                        Di Perangkat
                      </div>
                      <div className="text-xs text-zinc-600 hc-muted">
                        Tanpa upload
                      </div>
                    </button>
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setExecEnv("server")}
                      className={`rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        requiresServer
                          ? "border-zinc-900 bg-zinc-50"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      <div className="text-sm font-semibold text-zinc-900">
                        Server Aman
                      </div>
                      <div className="text-xs text-zinc-600 hc-muted">
                        RAM auto-hapus
                      </div>
                    </button>
                  </div>
                </div>

                <div className="border-t border-zinc-200 pt-4 space-y-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 hc-muted">
                    Kontrol Keamanan Dokumen
                  </h2>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      suppressHydrationWarning
                      checked={sanitizeMetadata}
                      onChange={(e) => setSanitizeMetadata(e.target.checked)}
                      className="mt-0.5 h-5 w-5 rounded border-zinc-400 accent-zinc-900"
                    />
                    <div>
                      <span className="block text-sm font-semibold text-zinc-900">
                        Hapus Metadata (Jejak File)
                      </span>
                      <span className="block text-xs text-zinc-600 hc-muted leading-relaxed">
                        Bersihkan info penulis, perangkat, dan tanggal edit tersembunyi.
                      </span>
                    </div>
                  </label>

                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900 mb-0.5">
                      <Lock className="h-4 w-4 text-zinc-600" />
                      Kunci dengan Password (Opsional)
                    </label>
                    <p className="text-xs text-zinc-600 hc-muted mb-2">
                      Wajib password untuk membuka file (enkripsi AES-256).
                    </p>
                    <input
                      type="password"
                      suppressHydrationWarning
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Kosongkan jika tidak perlu dikunci"
                      className="hc-input w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {error && (
                  <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  suppressHydrationWarning
                  disabled={isProcessing || files.length === 0}
                  onClick={handleProcess}
                  className="w-full rounded-md bg-zinc-900 px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45 transition-colors cursor-pointer"
                >
                  {isProcessing ? "Memproses Dokumen..." : "Proses Dokumen"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Compact Single-Line Footer Bar */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-3 text-xs text-zinc-700 hc-muted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong className="font-mono text-zinc-900">01</strong> Pilih Alat &amp; File
            </span>
            <span className="text-zinc-400">→</span>
            <span>
              <strong className="font-mono text-zinc-900">02</strong> Atur Privasi &amp; Password
            </span>
            <span className="text-zinc-400">→</span>
            <span>
              <strong className="font-mono text-zinc-900">03</strong> Unduh &amp; Verifikasi SHA-256
            </span>
          </div>

          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setGuideOpen(true)}
            className="font-semibold text-zinc-900 hover:underline underline-offset-2 cursor-pointer"
          >
            Baca Penjelasan Istilah &amp; Keamanan
          </button>
        </div>
      </footer>

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
