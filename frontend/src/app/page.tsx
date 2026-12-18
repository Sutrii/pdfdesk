"use client";

import {
  ArrowDown,
  ArrowUp,
  FileText,
  HelpCircle,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityWidget } from "@/components/AccessibilityWidget";
import { ActionModal, type ActionModalState } from "@/components/ActionModal";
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

interface QueuedFile {
  id: string;
  file: File;
  pages: number | null;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ToolTab>("merge");
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [execEnv, setExecEnv] = useState<ExecutionEnv>("local");
  const [serverHealth, setServerHealth] = useState<ServerHealth>({ available: false });
  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  // Split options
  const [splitMode, setSplitMode] = useState<SplitMode>("range");
  const [pageRanges, setPageRanges] = useState<string>("1");

  // Compress options
  const [compressPreset, setCompressPreset] = useState<CompressPreset>("lossless");

  // Security options
  const [sanitizeMetadata, setSanitizeMetadata] = useState<boolean>(true);
  const [password, setPassword] = useState<string>("");

  // Processing state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [modal, setModal] = useState<ActionModalState>({
    open: false,
    variant: "error",
    title: "",
    message: "",
  });

  const showErrorModal = (title: string, message: string, hint?: string) => {
    setModal({
      open: true,
      variant: "error",
      title,
      message,
      hint,
    });
  };

  const showConfirmModal = (
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void,
    hint?: string
  ) => {
    setModal({
      open: true,
      variant: "confirm",
      title,
      message,
      hint,
      confirmLabel,
      cancelLabel: "Batal",
      onConfirm,
    });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const refreshHealth = () => checkServerHealth().then(setServerHealth);
    refreshHealth();
    window.addEventListener("focus", refreshHealth);
    return () => window.removeEventListener("focus", refreshHealth);
  }, []);

  const addFiles = useCallback(
    async (incoming: FileList | File[]) => {
      setResult(null);

      const pdfs = Array.from(incoming).filter(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );

      if (pdfs.length === 0) {
        showErrorModal(
          "Format File Tidak Didukung",
          "PDFDesk hanya menerima dokumen berformat .pdf.",
          "Pastikan file yang Anda pilih atau seret memiliki ekstensi .pdf yang valid."
        );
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

  const executeProcess = async () => {
    setResult(null);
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
      showErrorModal(
        "Gagal Memproses Dokumen",
        err instanceof Error ? err.message : "Terjadi kesalahan saat memproses PDF.",
        "Periksa kembali file PDF, rentang halaman, atau koneksi server Anda."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProcess = () => {
    if (files.length === 0) {
      showErrorModal(
        "Belum Ada File Dipilih",
        "Pilih minimal satu file PDF terlebih dahulu sebelum memproses."
      );
      return;
    }
    if (activeTab === "merge" && files.length < 2) {
      showErrorModal(
        "File Kurang untuk Digabungkan",
        "Mode Gabung (Merge) membutuhkan minimal 2 file PDF.",
        "Klik tombol 'Tambah File' untuk memasukkan dokumen PDF kedua."
      );
      return;
    }
    if (requiresServer && !serverHealth.available) {
      showErrorModal(
        "Server Aman Sedang Offline",
        "Opsi yang Anda pilih (Kompresi Balanced/Aggressive, Password AES-256, atau Server Aman) membutuhkan backend aktif.",
        "Jalankan backend server atau ubah ke mode 'Di Perangkat' dan kompresi 'Lossless' untuk memproses langsung di browser."
      );
      return;
    }

    if (requiresServer) {
      showConfirmModal(
        "Konfirmasi Pemrosesan Server Aman",
        `Anda akan memproses ${files.length} dokumen menggunakan Server Aman (RAM-Only).`,
        "Ya, Proses Sekarang",
        executeProcess,
        "File hanya diproses di memori sementara (RAM), tidak disimpan ke disk, dan langsung terhapus otomatis setelah selesai."
      );
      return;
    }

    executeProcess();
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F6F4EF] text-stone-900">
      {/* Top Bar */}
      <header className="border-b border-[#E4E1D8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#114B3F] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-stone-900 leading-tight">
                PDFDesk
              </h1>
              <p className="text-xs text-stone-600 hc-muted">
                Pengolahan Dokumen PDF yang Aman &amp; Privat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setGuideOpen(true)}
              className="hc-card inline-flex items-center gap-1.5 rounded-md border border-[#E4E1D8] bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-[#EFF7F4] hover:border-[#86C5B0] hover:text-[#114B3F] transition-colors cursor-pointer"
            >
              <HelpCircle className="h-4 w-4 text-[#114B3F]" />
              Panduan &amp; Keamanan
            </button>

            <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-[#B7DFD1] bg-[#EFF7F4] px-3 py-1.5 text-xs font-medium text-[#114B3F]">
              <span
                className={`h-2 w-2 rounded-full ${
                  serverHealth.available ? "bg-emerald-600" : "bg-amber-600"
                }`}
              />
              <span>
                {serverHealth.available ? "Server Aman: Online" : "Mode Lokal Siap"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Single-Screen Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 flex flex-col justify-center px-6 py-5">
        {/* Segmented Tool Switcher */}
        <div className="mb-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="hc-card inline-flex rounded-lg border border-[#E4E1D8] bg-white p-1">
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
                    ? "bg-[#114B3F] text-white"
                    : "text-stone-700 hover:bg-[#F6F4EF] hover:text-stone-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-sm text-stone-700 hc-muted">
            {activeTab === "merge" && "Gabungkan beberapa dokumen PDF menjadi satu berkas yang terurut."}
            {activeTab === "split" && "Ekstrak halaman tertentu atau pisahkan menjadi beberapa dokumen terpisah."}
            {activeTab === "compress" && "Perkecil ukuran dokumen PDF agar lebih ringkas untuk dikirim dan diarsipkan."}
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
                className={`hc-card group flex-1 min-h-[280px] flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                  isDragging
                    ? "border-[#114B3F] bg-[#EFF7F4]"
                    : "border-[#D6D3CD] bg-white hover:border-[#86C5B0] hover:bg-[#EFF7F4]/40"
                }`}
              >
                <DocumentVector active={isDragging} />
                <p className="mt-3 text-base font-semibold text-stone-900">
                  {activeTab === "merge"
                    ? "Pilih atau seret beberapa dokumen PDF ke area ini"
                    : "Pilih atau seret satu dokumen PDF ke area ini"}
                </p>
                <p className="mt-1 text-sm text-stone-600 hc-muted">
                  Format .pdf · Diproses secara aman tanpa penyimpanan permanen
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#B7DFD1] bg-[#EFF7F4] px-4 py-2 text-sm font-semibold text-[#114B3F] group-hover:bg-[#114B3F] group-hover:border-[#114B3F] group-hover:text-white transition-colors">
                  <Plus className="h-4 w-4" />
                  Pilih File PDF
                </span>
              </div>
            ) : (
              <div className="hc-card rounded-xl border border-[#E4E1D8] bg-white">
                <div className="flex items-center justify-between border-b border-[#E4E1D8] px-4 py-3">
                  <span className="text-sm font-semibold text-stone-900">
                    Dokumen Terpilih ({files.length})
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#114B3F] hover:text-[#0C382F] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      {activeTab === "merge" ? "Tambah File" : "Ganti File"}
                    </button>
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => {
                        showConfirmModal(
                          "Bersihkan Antrean Dokumen?",
                          `Seluruh ${files.length} dokumen yang sudah dipilih akan dihapus dari daftar kerja.`,
                          "Ya, Bersihkan",
                          () => {
                            setFiles([]);
                            setResult(null);
                          }
                        );
                      }}
                      className="text-sm text-stone-600 hover:text-stone-950 cursor-pointer"
                    >
                      Bersihkan
                    </button>
                  </div>
                </div>
                <ul className="max-h-44 divide-y divide-stone-100 overflow-y-auto">
                  {files.map((item, idx) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#EFF7F4] text-[#114B3F]">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-stone-900">
                            {item.file.name}
                          </p>
                          <p className="font-mono text-xs text-stone-600 hc-muted font-mono-tabular">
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
                              className="rounded p-1.5 text-stone-600 hover:bg-[#F6F4EF] hover:text-stone-950 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              suppressHydrationWarning
                              disabled={idx === files.length - 1}
                              onClick={() => moveFile(idx, 1)}
                              aria-label="Turunkan urutan"
                              className="rounded p-1.5 text-stone-600 hover:bg-[#F6F4EF] hover:text-stone-950 disabled:opacity-30 cursor-pointer"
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
                          className="rounded p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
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
              <div className="hc-card rounded-xl border border-[#E4E1D8] bg-white p-4 space-y-3">
                <span className="block text-sm font-semibold text-stone-900">
                  Metode Pemisahan Halaman
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setSplitMode("range")}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      splitMode === "range"
                        ? "border-[#114B3F] bg-[#EFF7F4] font-semibold text-[#114B3F]"
                        : "border-[#E4E1D8] text-stone-700 hover:bg-[#F6F4EF]"
                    }`}
                  >
                    Berdasarkan Rentang Halaman
                  </button>
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setSplitMode("each")}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      splitMode === "each"
                        ? "border-[#114B3F] bg-[#EFF7F4] font-semibold text-[#114B3F]"
                        : "border-[#E4E1D8] text-stone-700 hover:bg-[#F6F4EF]"
                    }`}
                  >
                    Pisah Setiap Halaman (ZIP)
                  </button>
                </div>

                {splitMode === "range" && (
                  <div className="flex items-center gap-3">
                    <label className="shrink-0 text-sm font-medium text-stone-700">
                      Halaman:
                    </label>
                    <input
                      type="text"
                      suppressHydrationWarning
                      value={pageRanges}
                      onChange={(e) => setPageRanges(e.target.value)}
                      placeholder="Contoh: 1-3, 5, 8-10"
                      className="hc-input w-full rounded-md border border-[#D6D3CD] px-3 py-2 font-mono text-sm text-stone-900 focus:border-[#114B3F] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === "compress" && (
              <div className="hc-card rounded-xl border border-[#E4E1D8] bg-white p-4 space-y-3">
                <span className="block text-sm font-semibold text-stone-900">
                  Tingkat Kompresi
                </span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: "lossless",
                        title: "Lossless",
                        desc: "Kualitas tetap utuh 100% (Pemrosesan Lokal).",
                      },
                      {
                        id: "balanced",
                        title: "Balanced",
                        desc: "150 DPI, ideal untuk dokumen pindai (Server).",
                      },
                      {
                        id: "aggressive",
                        title: "Aggressive",
                        desc: "72 DPI, ukuran berkas paling ringkas (Server).",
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
                          ? "border-[#114B3F] bg-[#EFF7F4]"
                          : "border-[#E4E1D8] hover:bg-[#F6F4EF]"
                      }`}
                    >
                      <div className="text-sm font-semibold text-stone-900">
                        {preset.title}
                      </div>
                      <div className="mt-1 text-xs leading-snug text-stone-600 hc-muted">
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
                }}
              />
            )}
          </div>

          {/* Right Panel: Security & Execution */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="hc-card flex-1 flex flex-col justify-between rounded-xl border border-[#E4E1D8] bg-white p-5 space-y-4">
              <div className="space-y-4">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#114B3F] hc-muted">
                    Cara Pemrosesan Dokumen
                  </h2>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setExecEnv("local")}
                      className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        !requiresServer
                          ? "border-[#114B3F] bg-[#EFF7F4]"
                          : "border-[#E4E1D8] text-stone-600 hover:bg-[#F6F4EF]"
                      }`}
                    >
                      <div className="text-sm font-semibold text-stone-900">
                        Di Perangkat Anda
                      </div>
                      <div className="text-xs text-stone-600 hc-muted">
                        Privat · Tanpa unggah berkas
                      </div>
                    </button>
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setExecEnv("server")}
                      className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        requiresServer
                          ? "border-[#114B3F] bg-[#EFF7F4]"
                          : "border-[#E4E1D8] text-stone-600 hover:bg-[#F6F4EF]"
                      }`}
                    >
                      <div className="text-sm font-semibold text-stone-900">
                        Server Aman
                      </div>
                      <div className="text-xs text-stone-600 hc-muted">
                        Untuk berkas besar &amp; enkripsi
                      </div>
                    </button>
                  </div>
                  <p className="mt-2 rounded-md border border-[#E4E1D8] bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-stone-700 hc-muted">
                    {!requiresServer
                      ? "Dokumen diproses langsung di perangkat Anda tanpa dikirim melalui jaringan internet. Pilihan paling aman untuk berkas pribadi maupun rahasia."
                      : "Direkomendasikan untuk mengompresi dokumen pindai berukuran besar atau menambahkan kata sandi. Berkas hanya diproses sementara di memori server, tidak disimpan, dan langsung dihapus secara otomatis."}
                  </p>
                </div>

                <div className="border-t border-[#E4E1D8] pt-4 space-y-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#114B3F] hc-muted">
                    Kontrol Keamanan Dokumen
                  </h2>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      suppressHydrationWarning
                      checked={sanitizeMetadata}
                      onChange={(e) => setSanitizeMetadata(e.target.checked)}
                      className="mt-0.5 h-5 w-5 rounded border-stone-400 accent-[#114B3F]"
                    />
                    <div>
                      <span className="block text-sm font-semibold text-stone-900">
                        Hapus Metadata (Informasi Tersembunyi)
                      </span>
                      <span className="block text-xs text-stone-600 hc-muted leading-relaxed">
                        Menghapus informasi internal dokumen seperti nama penulis, aplikasi pembuat, dan riwayat penyuntingan.
                      </span>
                    </div>
                  </label>

                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-stone-900 mb-0.5">
                      <Lock className="h-4 w-4 text-[#114B3F]" />
                      Lindungi dengan Kata Sandi (Opsional)
                    </label>
                    <p className="text-xs text-stone-600 hc-muted mb-2">
                      Penerima wajib memasukkan kata sandi ini untuk membuka dokumen (enkripsi AES-256).
                    </p>
                    <input
                      type="password"
                      suppressHydrationWarning
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Kosongkan apabila tidak memerlukan kata sandi"
                      className="hc-input w-full rounded-md border border-[#D6D3CD] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-500 focus:border-[#114B3F] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {requiresServer && !serverHealth.available && (
                  <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Opsi ini membutuhkan <strong>Server Aman</strong> yang sedang offline. Jalankan backend atau pilih mode <strong>Di Perangkat</strong> / <strong>Lossless</strong>.
                  </div>
                )}

                <button
                  type="button"
                  suppressHydrationWarning
                  disabled={isProcessing || files.length === 0}
                  onClick={handleProcess}
                  className="w-full rounded-lg bg-[#114B3F] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0C382F] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500 transition-colors cursor-pointer"
                >
                  {isProcessing ? "Memproses Dokumen..." : "Proses Dokumen"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Compact Single-Line Footer Bar */}
      <footer className="border-t border-[#E4E1D8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-3 pr-20 text-xs text-stone-700 hc-muted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong className="font-mono text-[#114B3F]">01</strong> Pilih Alat &amp; File
            </span>
            <span className="text-stone-300">→</span>
            <span>
              <strong className="font-mono text-[#114B3F]">02</strong> Atur Privasi &amp; Password
            </span>
            <span className="text-stone-300">→</span>
            <span>
              <strong className="font-mono text-[#114B3F]">03</strong> Unduh &amp; Verifikasi SHA-256
            </span>
          </div>

          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setGuideOpen(true)}
            className="font-semibold text-[#114B3F] hover:text-[#0C382F] hover:underline underline-offset-2 cursor-pointer"
          >
            Baca Penjelasan Istilah &amp; Keamanan
          </button>
        </div>
      </footer>

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <ActionModal
        modal={modal}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
      />
      <AccessibilityWidget />
    </div>
  );
}
