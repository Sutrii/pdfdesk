"use client";

import { Accessibility, Contrast, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";

export type TextScale = "normal" | "large" | "xlarge";

const SCALE_PX: Record<TextScale, string> = {
  normal: "16px",
  large: "18px",
  xlarge: "20px",
};

export function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [textScale, setTextScale] = useState<TextScale>("normal");
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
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

  const handleReset = () => {
    setTextScale("normal");
    setHighContrast(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      {open && (
        <div className="hc-card w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-[#114B3F]" />
              <span className="text-sm font-semibold text-slate-900">
                Aksesibilitas
              </span>
            </div>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setOpen(false)}
              aria-label="Tutup menu aksesibilitas"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-3.5">
            <div>
              <span className="block text-xs font-semibold text-slate-700 hc-muted mb-1.5">
                Ukuran Teks
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "normal", label: "A", desc: "Normal" },
                    { id: "large", label: "A+", desc: "Besar" },
                    { id: "xlarge", label: "A++", desc: "Ekstra" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setTextScale(item.id)}
                    className={`rounded-md border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                      textScale === item.id
                        ? "border-[#114B3F] bg-[#EFF7F4] text-[#114B3F] font-semibold"
                        : "border-[#E4E1D8] bg-white text-stone-700 hover:bg-[#F6F4EF]"
                    }`}
                  >
                    <div className="text-sm leading-tight">{item.label}</div>
                    <div className="text-[10px] opacity-80">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setHighContrast((v) => !v)}
              aria-pressed={highContrast}
              className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                highContrast
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-2">
                <Contrast className="h-4 w-4" />
                Mode Kontras Tinggi
              </span>
              <span className="text-[11px] font-semibold">
                {highContrast ? "AKTIF" : "MATI"}
              </span>
            </button>

            {(textScale !== "normal" || highContrast) && (
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleReset}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Kembalikan Default
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setOpen((v) => !v)}
        aria-label="Pengaturan Aksesibilitas"
        title="Pengaturan Aksesibilitas (Ukuran Teks & Kontras)"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#0C382F] bg-[#114B3F] text-white shadow-md hover:bg-[#0C382F] transition-colors cursor-pointer"
      >
        <Accessibility className="h-5 w-5" />
      </button>
    </div>
  );
}
