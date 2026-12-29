"use client";

import { useEffect, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Info,
  Loader2,
  Trash2,
} from "lucide-react";

export type ConfirmDialogVariant = "danger" | "primary" | "success" | "warning";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const VARIANT_STYLES: Record<
  ConfirmDialogVariant,
  { iconWrap: string; button: string }
> = {
  danger: {
    iconWrap: "border border-red-500/30 bg-red-500/15 text-red-400",
    button:
      "bg-red-600 text-white shadow-[0_0_18px_rgba(220,38,38,0.3)] hover:bg-red-500",
  },
  primary: {
    iconWrap: "border border-blue-500/30 bg-blue-500/15 text-blue-400",
    button:
      "bg-blue-600 text-white shadow-[0_0_18px_rgba(37,99,235,0.35)] hover:bg-blue-500",
  },
  success: {
    iconWrap: "border border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
    button:
      "bg-emerald-600 text-white shadow-[0_0_18px_rgba(16,185,129,0.3)] hover:bg-emerald-500",
  },
  warning: {
    iconWrap: "border border-amber-500/30 bg-amber-500/15 text-amber-400",
    button:
      "bg-amber-600 text-white shadow-[0_0_18px_rgba(217,119,6,0.3)] hover:bg-amber-500",
  },
};

function VariantIcon({
  variant,
  size,
}: {
  variant: ConfirmDialogVariant;
  size: number;
}) {
  if (variant === "success") return <CheckCircle size={size} />;
  if (variant === "primary") return <Info size={size} />;
  if (variant === "warning") return <AlertTriangle size={size} />;
  return <Trash2 size={size} />;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const styles = VARIANT_STYLES[variant];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#0b1222] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="mb-4 flex justify-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${styles.iconWrap}`}
          >
            <VariantIcon variant={variant} size={22} />
          </div>
        </div>

        <h3 className="mb-2 text-lg font-semibold tracking-tight text-white">
          {title}
        </h3>
        <div className="mb-6 text-sm leading-relaxed text-slate-400">
          {message}
        </div>

        <div className="flex flex-col-reverse justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl border border-white/[0.1] bg-[#070d1b] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.05] hover:text-white disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition-all disabled:opacity-50 ${styles.button}`}
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
