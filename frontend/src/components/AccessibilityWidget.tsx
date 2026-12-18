"use client";

import {
  Accessibility,
  AlignJustify,
  Contrast,
  Highlighter,
  MousePointer,
  PauseCircle,
  RotateCcw,
  Ruler,
  Type,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";

export type TextScale = "normal" | "large" | "xlarge";

const SCALE_PX: Record<TextScale, string> = {
  normal: "16px",
  large: "18px",
  xlarge: "20px",
};

interface A11yPrefs {
  textScale: TextScale;
  highContrast: boolean;
  dyslexiaFont: boolean;
  wideSpacing: boolean;
  highlightLinks: boolean;
  readingGuide: boolean;
  largeCursor: boolean;
  pauseMotion: boolean;
}

const DEFAULT_PREFS: A11yPrefs = {
  textScale: "normal",
  highContrast: false,
  dyslexiaFont: false,
  wideSpacing: false,
  highlightLinks: false,
  readingGuide: false,
  largeCursor: false,
  pauseMotion: false,
};

export function AccessibilityWidget({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_PREFS);
  const [guideY, setGuideY] = useState<number>(200);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const t = TRANSLATIONS[lang].a11y;

  // Load saved preferences once
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pdfdesk_a11y_prefs");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
        setPrefs({ ...DEFAULT_PREFS, ...parsed });
      }
    } catch {
      // ignore malformed storage
    }
  }, []);

  // Apply preferences to <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = SCALE_PX[prefs.textScale];
    root.classList.toggle("high-contrast", prefs.highContrast);
    root.classList.toggle("a11y-dyslexia", prefs.dyslexiaFont);
    root.classList.toggle("a11y-wide-spacing", prefs.wideSpacing);
    root.classList.toggle("a11y-highlight-links", prefs.highlightLinks);
    root.classList.toggle("a11y-large-cursor", prefs.largeCursor);
    root.classList.toggle("reduce-motion", prefs.pauseMotion);
    localStorage.setItem("pdfdesk_a11y_prefs", JSON.stringify(prefs));
  }, [prefs]);

  // Reading Guide mouse tracker
  useEffect(() => {
    if (!prefs.readingGuide) return;
    const onMove = (e: MouseEvent) => setGuideY(e.clientY);
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [prefs.readingGuide]);

  // Stop speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const togglePref = (key: keyof Omit<A11yPrefs, "textScale">) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const selection = window.getSelection()?.toString().trim();
    const textToRead = selection || t.speechIntro;
    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = lang === "id" ? "id-ID" : "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleReset = () => {
    setPrefs(DEFAULT_PREFS);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const hasActiveMods =
    prefs.textScale !== "normal" ||
    prefs.highContrast ||
    prefs.dyslexiaFont ||
    prefs.wideSpacing ||
    prefs.highlightLinks ||
    prefs.readingGuide ||
    prefs.largeCursor ||
    prefs.pauseMotion;

  const toggleItems: Array<{
    key: keyof Omit<A11yPrefs, "textScale">;
    label: string;
    icon: React.ReactNode;
  }> = [
    { key: "highContrast", label: t.highContrast, icon: <Contrast className="h-4 w-4" /> },
    { key: "dyslexiaFont", label: t.dyslexiaFont, icon: <Type className="h-4 w-4" /> },
    { key: "wideSpacing", label: t.wideSpacing, icon: <AlignJustify className="h-4 w-4" /> },
    { key: "highlightLinks", label: t.highlightLinks, icon: <Highlighter className="h-4 w-4" /> },
    { key: "readingGuide", label: t.readingGuide, icon: <Ruler className="h-4 w-4" /> },
    { key: "largeCursor", label: t.largeCursor, icon: <MousePointer className="h-4 w-4" /> },
    { key: "pauseMotion", label: t.pauseMotion, icon: <PauseCircle className="h-4 w-4" /> },
  ];

  return (
    <>
      {/* Reading Guide Horizontal Bar */}
      {prefs.readingGuide && (
        <div
          aria-hidden="true"
          style={{ top: `${Math.max(0, guideY - 14)}px` }}
          className="pointer-events-none fixed left-0 right-0 z-50 h-7 border-y-2 border-[#D97706] bg-amber-300/20"
        />
      )}

      <div className="fixed bottom-16 right-5 z-40 flex flex-col items-end gap-2.5">
        {open && (
          <div className="hc-card w-80 rounded-xl border border-[#E4E1D8] bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Accessibility className="h-4 w-4 text-[#114B3F]" />
                <span className="text-sm font-semibold text-stone-900">
                  {t.title}
                </span>
              </div>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setOpen(false)}
                aria-label={t.ariaClose}
                className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {/* Text Size */}
              <div>
                <span className="block text-xs font-semibold text-stone-700 hc-muted mb-1.5">
                  {t.textSize}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "normal", label: "A", desc: t.normal },
                      { id: "large", label: "A+", desc: t.large },
                      { id: "xlarge", label: "A++", desc: t.xlarge },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      suppressHydrationWarning
                      onClick={() =>
                        setPrefs((prev) => ({ ...prev, textScale: item.id }))
                      }
                      className={`rounded-md border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                        prefs.textScale === item.id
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

              {/* 2-Column Feature Grid */}
              <div className="grid grid-cols-2 gap-1.5">
                {toggleItems.map((item) => {
                  const active = prefs[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      suppressHydrationWarning
                      onClick={() => togglePref(item.key)}
                      aria-pressed={active}
                      className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[#114B3F] bg-[#EFF7F4] text-[#114B3F] font-semibold"
                          : "border-[#E4E1D8] bg-white text-stone-700 hover:bg-[#F6F4EF]"
                      }`}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}

                {/* Text-to-Speech Button */}
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={handleReadAloud}
                  aria-pressed={isSpeaking}
                  className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                    isSpeaking
                      ? "border-[#D97706] bg-amber-50 text-amber-900 font-semibold"
                      : "border-[#E4E1D8] bg-white text-stone-700 hover:bg-[#F6F4EF]"
                  }`}
                >
                  <span className="shrink-0">
                    {isSpeaking ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </span>
                  <span className="truncate">
                    {isSpeaking ? t.stopRead : t.readAloud}
                  </span>
                </button>
              </div>

              {hasActiveMods && (
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={handleReset}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#E4E1D8] py-1.5 text-xs font-medium text-stone-600 hover:bg-[#F6F4EF] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetDefault}
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          suppressHydrationWarning
          onClick={() => setOpen((v) => !v)}
          aria-label={t.ariaBtn}
          title={t.ariaBtn}
          className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#0C382F] bg-[#114B3F] text-white shadow-md hover:bg-[#0C382F] transition-colors cursor-pointer"
        >
          <Accessibility className="h-5 w-5" />
          {hasActiveMods && (
            <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#D97706]" />
          )}
        </button>
      </div>
    </>
  );
}
