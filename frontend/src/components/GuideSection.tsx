"use client";

import { ChevronDown, HelpCircle, Lock, Server, Shield, Smartphone } from "lucide-react";
import { useState } from "react";

export function GuideSection() {
  const [open, setOpen] = useState(true);

  return (
    <section className="mt-8 rounded-lg border border-zinc-200 bg-white">
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left cursor-pointer hover:bg-zinc-50/70 transition-colors rounded-lg"
      >
        <div className="flex items-center gap-2.5">
          <HelpCircle className="h-4 w-4 text-zinc-500" />
          <div>
            <h2 className="text-xs font-semibold text-zinc-900">
              Panduan Singkat &amp; Penjelasan Keamanan
            </h2>
            <p className="text-[11px] text-zinc-500">
              Penjelasan sederhana fitur-fitur PDFDesk untuk pengguna umum maupun profesional
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="border-t border-zinc-100 px-5 py-5 space-y-6">
          {/* 3-Step Quick How-To */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-md border border-zinc-100 bg-zinc-50/60 p-3.5">
              <div className="text-[11px] font-mono font-semibold text-zinc-400">
                01 · PILIH ALAT
              </div>
              <h3 className="mt-1 text-xs font-semibold text-zinc-900">
                Merge, Split, atau Compress
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                <strong>Merge</strong> untuk menggabungkan beberapa PDF, <strong>Split</strong> untuk
                mengambil halaman tertentu, dan <strong>Compress</strong> untuk memperkecil ukuran file.
              </p>
            </div>

            <div className="rounded-md border border-zinc-100 bg-zinc-50/60 p-3.5">
              <div className="text-[11px] font-mono font-semibold text-zinc-400">
                02 · ATUR KEAMANAN
              </div>
              <h3 className="mt-1 text-xs font-semibold text-zinc-900">
                Privasi &amp; Password
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Aktifkan <strong>Hapus Metadata</strong> agar info pembuat tidak ikut tersebar, atau
                pasang <strong>Password</strong> jika dokumen bersifat rahasia.
              </p>
            </div>

            <div className="rounded-md border border-zinc-100 bg-zinc-50/60 p-3.5">
              <div className="text-[11px] font-mono font-semibold text-zinc-400">
                03 · PROSES &amp; UNDUH
              </div>
              <h3 className="mt-1 text-xs font-semibold text-zinc-900">
                Hasil Instan &amp; Terverifikasi
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                File hasil langsung siap diunduh disertai kode sidik jari digital (<strong>SHA-256</strong>)
                untuk memastikan keaslian dokumen.
              </p>
            </div>
          </div>

          {/* Glossary for everyday users */}
          <div className="border-t border-zinc-100 pt-4">
            <h3 className="text-xs font-semibold text-zinc-900 mb-3">
              Penjelasan Istilah Teknis
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Di Perangkat Anda (Browser Local)
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    Semua proses terjadi langsung di HP/laptop Anda. File <strong>tidak pernah diunggah ke internet</strong>, sehingga privasi terjaga 100%.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Server className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Server Aman · RAM-Only (Isolated Server)
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    Dipakai saat mengompres file scan berukuran besar atau mengunci password. File hanya singgah di memori sementara (RAM), bukan di harddisk, dan <strong>langsung terhapus otomatis</strong> setelah selesai.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Kunci Password AES-256
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    Mengunci file PDF menggunakan standar enkripsi kelas perbankan (AES-256). Siapa pun tidak bisa membuka dokumen tanpa memasukkan password yang Anda buat.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Hapus Metadata &amp; Kode SHA-256
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    <strong>Metadata</strong> adalah jejak tersembunyi (nama penulis, aplikasi, tanggal edit) yang dibersihkan sebelum file dibagikan. <strong>SHA-256</strong> adalah kode unik untuk membuktikan file tidak pernah diubah pihak lain.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
