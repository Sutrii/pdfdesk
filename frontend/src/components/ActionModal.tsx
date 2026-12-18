"use client";

import { AlertTriangle, ShieldAlert, X } from "lucide-react";
import { useEffect } from "react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";

export type ModalVariant = "confirm" | "error";

export interface ActionModalState {
  open: boolean;
  variant: ModalVariant;
  title: string;
  message: string;
  hint?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
}

interface ActionModalProps {
  modal: ActionModalState;
  lang: Lang;
  onClose: () => void;
}

export function ActionModal({ modal, lang, onClose }: ActionModalProps) {
  const m = TRANSLATIONS[lang].modal;
  useEffect(() => {
    if (!modal.open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [modal.open, onClose]);

  if (!modal.open) return null;

  const isError = modal.variant === "error";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[1.5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
      onClick={onClose}
    >
      <div
        className="hc-card w-full max-w-md rounded-xl border border-[#E4E1D8] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E1D8] px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isError
                  ? "bg-red-50 text-red-700 border border-red-200"
                  : "bg-[#EFF7F4] text-[#114B3F] border border-[#B7DFD1]"
              }`}
            >
              {isError ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <h2
              id="action-modal-title"
              className="text-base font-semibold text-stone-900"
            >
              {modal.title}
            </h2>
          </div>

          <button
            type="button"
            suppressHydrationWarning
            onClick={onClose}
            aria-label={m.close}
            className="rounded-md p-1.5 text-stone-400 hover:bg-[#F6F4EF] hover:text-stone-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <p className="text-sm leading-relaxed text-stone-700 hc-muted">
            {modal.message}
          </p>

          {modal.hint && (
            <div
              className={`rounded-md border px-3 py-2.5 text-xs leading-relaxed ${
                isError
                  ? "border-red-200 bg-red-50/70 text-red-900"
                  : "border-[#E4E1D8] bg-[#F6F4EF] text-stone-700"
              }`}
            >
              {modal.hint}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E1D8] bg-[#FAF9F6] px-5 py-3.5 rounded-b-xl">
          {isError ? (
            <button
              type="button"
              suppressHydrationWarning
              onClick={onClose}
              className="rounded-md bg-[#114B3F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C382F] transition-colors cursor-pointer"
            >
              {modal.confirmLabel || m.understand}
            </button>
          ) : (
            <>
              <button
                type="button"
                suppressHydrationWarning
                onClick={onClose}
                className="rounded-md border border-[#D6D3CD] bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-[#F6F4EF] transition-colors cursor-pointer"
              >
                {modal.cancelLabel || m.cancel}
              </button>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => {
                  const cb = modal.onConfirm;
                  onClose();
                  cb?.();
                }}
                className="rounded-md bg-[#114B3F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C382F] transition-colors cursor-pointer"
              >
                {modal.confirmLabel || m.confirm}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
