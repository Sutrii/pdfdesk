"use client";

import { Lock, Server, Shield, Smartphone, X } from "lucide-react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";

interface GuideModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
}

export function GuideModal({ open, lang, onClose }: GuideModalProps) {
  if (!open) return null;
  const t = TRANSLATIONS[lang].guide;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="hc-card w-full max-w-2xl rounded-xl border border-[#E4E1D8] bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E1D8] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              {t.title}
            </h2>
            <p className="text-sm text-stone-600 hc-muted">
              {t.subtitle}
            </p>
          </div>
          <button
            type="button"
            suppressHydrationWarning
            onClick={onClose}
            aria-label={TRANSLATIONS[lang].modal.close}
            className="rounded-md p-2 text-stone-500 hover:bg-[#F6F4EF] hover:text-stone-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-5 py-5 space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="rounded-md border border-[#E4E1D8] bg-[#FAF9F6] p-3.5">
              <div className="text-xs font-mono font-semibold text-[#114B3F]">
                {t.step1Label}
              </div>
              <h3 className="mt-1 text-sm font-semibold text-stone-900">
                {t.step1Title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-700 hc-muted">
                {t.step1Desc}
              </p>
            </div>

            <div className="rounded-md border border-[#E4E1D8] bg-[#FAF9F6] p-3.5">
              <div className="text-xs font-mono font-semibold text-[#114B3F]">
                {t.step2Label}
              </div>
              <h3 className="mt-1 text-sm font-semibold text-stone-900">
                {t.step2Title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-700 hc-muted">
                {t.step2Desc}
              </p>
            </div>

            <div className="rounded-md border border-[#E4E1D8] bg-[#FAF9F6] p-3.5">
              <div className="text-xs font-mono font-semibold text-[#114B3F]">
                {t.step3Label}
              </div>
              <h3 className="mt-1 text-sm font-semibold text-stone-900">
                {t.step3Title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-700 hc-muted">
                {t.step3Desc}
              </p>
            </div>
          </div>

          <div className="border-t border-[#E4E1D8] pt-4 space-y-3.5">
            <h3 className="text-sm font-semibold text-stone-900">
              {t.glossaryTitle}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#114B3F]" />
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {t.g1Title}
                  </p>
                  <p className="text-xs leading-relaxed text-stone-700 hc-muted">
                    {t.g1Desc}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Server className="mt-0.5 h-5 w-5 shrink-0 text-[#114B3F]" />
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {t.g2Title}
                  </p>
                  <p className="text-xs leading-relaxed text-stone-700 hc-muted">
                    {t.g2Desc}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#114B3F]" />
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {t.g3Title}
                  </p>
                  <p className="text-xs leading-relaxed text-stone-700 hc-muted">
                    {t.g3Desc}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#114B3F]" />
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {t.g4Title}
                  </p>
                  <p className="text-xs leading-relaxed text-stone-700 hc-muted">
                    {t.g4Desc}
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
