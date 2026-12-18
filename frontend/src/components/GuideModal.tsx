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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="hc-card w-full max-w-2xl rounded-lg border border-zinc-200 bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              Panduan Penggunaan &amp; Penjelasan Keamanan
            </h2>
            <p className="text-sm text-zinc-600 hc-muted">
              Penjelasan ringkas mengenai cara kerja dan standar keamanan PDFDesk
            </p>
          </div>
          <button
            type="button"
            suppressHydrationWarning
            onClick={onClose}
            aria-label="Tutup panduan"
            className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-5 py-5 space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3.5">
              <div className="text-xs font-mono font-semibold text-zinc-500">
                01 · PILIH ALAT
              </div>
              <h3 className="mt-1 text-sm font-semibold text-zinc-900">
                Merge, Split, Compress
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-700 hc-muted">
                Gabungkan beberapa PDF (<strong>Merge</strong>), ambil halaman tertentu (<strong>Split</strong>), atau perkecil ukuran file (<strong>Compress</strong>).
              </p>
            </div>

            <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3.5">
              <div className="text-xs font-mono font-semibold text-zinc-500">
                02 · ATUR PRIVASI
              </div>
              <h3 className="mt-1 text-sm font-semibold text-zinc-900">
                Metadata &amp; Password
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-700 hc-muted">
                Hapus jejak pembuat file secara otomatis atau kunci dokumen dengan password sebelum dikirim ke orang lain.
              </p>
            </div>

            <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3.5">
              <div className="text-xs font-mono font-semibold text-zinc-500">
                03 · UNDUH HASIL
              </div>
              <h3 className="mt-1 text-sm font-semibold text-zinc-900">
                Kode Sidik Jari SHA-256
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-700 hc-muted">
                Unduh file hasil beserta kode unik <strong>SHA-256</strong> sebagai bukti keaslian dokumen.
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-200 pt-4 space-y-3.5">
            <h3 className="text-sm font-semibold text-zinc-900">
              Penjelasan Istilah Teknis
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-zinc-600" />
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    Di Perangkat Anda (Tanpa Upload)
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-700 hc-muted">
                    Seluruh proses dilakukan langsung di perangkat Anda. Dokumen <strong>tidak pernah dikirim melalui jaringan internet</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Server className="mt-0.5 h-5 w-5 shrink-0 text-zinc-600" />
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    Server Aman (RAM-Only)
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-700 hc-muted">
                    Digunakan untuk kompresi berkas besar atau enkripsi kata sandi. Dokumen hanya diproses sementara di memori server, tidak disimpan ke disk, dan <strong>langsung dihapus secara otomatis</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-zinc-600" />
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    Perlindungan Kata Sandi AES-256
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-700 hc-muted">
                    Menggunakan standar enkripsi kelas perbankan. Dokumen tidak dapat dibuka tanpa memasukkan kata sandi yang telah Anda tetapkan.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Shield className="mt-0.5 h-5 w-5 shrink-0 text-zinc-600" />
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    Hapus Metadata &amp; SHA-256
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-700 hc-muted">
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
