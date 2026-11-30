"use client";

import { AlertIcon, CheckIcon, XIcon } from "@/components/icons";

export type ToastKind = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

const STYLES: Record<ToastKind, { ring: string; icon: React.ReactNode; bar: string }> = {
  success: {
    ring: "border-emerald-200 bg-white",
    bar: "bg-emerald-500",
    icon: <CheckIcon className="h-5 w-5 text-emerald-600" />,
  },
  error: {
    ring: "border-rose-200 bg-white",
    bar: "bg-rose-500",
    icon: <XIcon className="h-5 w-5 text-rose-600" />,
  },
  warning: {
    ring: "border-amber-200 bg-white",
    bar: "bg-amber-500",
    icon: <AlertIcon className="h-5 w-5 text-amber-600" />,
  },
  info: {
    ring: "border-sky-200 bg-white",
    bar: "bg-sky-500",
    icon: <AlertIcon className="h-5 w-5 text-sky-600" />,
  },
};

export default function Toasts({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end sm:px-0"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const style = STYLES[toast.kind];
        return (
          <div
            key={toast.id}
            className={`animate-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border ${style.ring} p-0 shadow-[0_18px_40px_rgba(15,23,42,0.18)]`}
          >
            <span className={`w-1.5 shrink-0 self-stretch ${style.bar}`} />
            <div className="flex w-full items-start gap-3 py-3 pr-3">
              <span className="mt-0.5 shrink-0 rounded-full bg-slate-100 p-1">{style.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
                {toast.message ? (
                  <p className="mt-0.5 text-sm leading-snug text-slate-600">{toast.message}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Dismiss notification"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
