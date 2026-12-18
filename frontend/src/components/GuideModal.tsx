"use client";

import { Lock, Server, Shield, Smartphone, X } from "lucide-react";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-zinc-200 bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Panduan Penggunaan &amp; Penjelasan Keamanan
            </h2>
            <p className="text-xs text-zinc-500">
              Ringkasan cara kerja PDFDesk agar mudah dipahami siapa saja
            </p>
          </div>
          <button
            type="button"
            suppressHydrationWarning
            onClick={onClose}
            aria-label="Tutup panduan"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-5 py-5 space-y-5">
          {/* 3 Steps */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-zinc-100 bg-zinc-50/70 p-3">
              <div className="text-[11px] font-mono font-semibold text-zinc-400">
                01 · PILIH ALAT
              </div>
              <h3 className="mt-1 text-xs font-semibold text-zinc-900">
                Merge, Split, Compress
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Gabungkan beberapa PDF (<strong>Merge</strong>), ambil halaman tertentu (<strong>Split</strong>), atau perkecil ukuran file (<strong>Compress</strong>).
              </p>
            </div>

            <div className="rounded-md border border-zinc-100 bg-zinc-50/70 p-3">
              <div className="text-[11px] font-mono font-semibold text-zinc-400">
                02 · ATUR PRIVASI
              </div>
              <h3 className="mt-1 text-xs font-semibold text-zinc-900">
                Metadata &amp; Password
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Hapus jejak pembuat file secara otomatis atau kunci dokumen dengan password sebelum dikirim ke orang lain.
              </p>
            </div>

            <div className="rounded-md border border-zinc-100 bg-zinc-50/70 p-3">
              <div className="text-[11px] font-mono font-semibold text-zinc-400">
                03 · UNDUH HASIL
              </div>
              <h3 className="mt-1 text-xs font-semibold text-zinc-900">
                Kode Sidik Jari SHA-256
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Unduh file hasil beserta kode unik <strong>SHA-256</strong> sebagai bukti keaslian dokumen.
              </p>
            </div>
          </div>

          {/* Glossary */}
          <div className="border-t border-zinc-100 pt-4 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-900">
              Penjelasan Istilah Teknis
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Di Perangkat Anda (Tanpa Upload)
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    Semua proses berjalan langsung di HP/laptop Anda. File <strong>tidak pernah dikirim ke internet</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Server className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Server Aman (RAM-Only)
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    Untuk kompresi berat atau password. File hanya singgah di memori sementara (RAM), bukan harddisk, lalu <strong>langsung terhapus otomatis</strong>.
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
                    Enkripsi standar perbankan. File tidak bisa dibuka siapa pun tanpa password yang Anda buat.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <div>
                  <p className="text-xs font-medium text-zinc-900">
                    Hapus Metadata &amp; SHA-256
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">
                    Membersihkan jejak tersembunyi (nama penulis, perangkat, tanggal edit) dan memberi segel digital <strong>SHA-256</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
