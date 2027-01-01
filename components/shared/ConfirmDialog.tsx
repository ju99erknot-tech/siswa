"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, HelpCircle, Info, Trash2 } from "lucide-react";
import { create } from "zustand";
import { cn } from "@/lib/utils";

export type ConfirmVariant = "danger" | "warning" | "info";

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
}

interface ConfirmState {
  open: boolean;
  options: ConfirmOptions | null;
  resolver: ((value: boolean) => void) | null;
  ask: (options: ConfirmOptions) => Promise<boolean>;
  close: (result: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  open: false,
  options: null,
  resolver: null,
  ask: (options) =>
    new Promise<boolean>((resolve) => {
      const prev = get().resolver;
      if (prev) prev(false);
      set({ open: true, options, resolver: resolve });
    }),
  close: (result) => {
    const resolve = get().resolver;
    set({ open: false, resolver: null });
    if (resolve) resolve(result);
  },
}));

/** Imperative helper: `if (!(await confirmDialog({ title: '...' }))) return` */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().ask(options);
}

const VARIANT_STYLES: Record<
  ConfirmVariant,
  { icon: typeof Trash2; iconBg: string; iconColor: string; btnClass: string }
> = {
  danger: {
    icon: Trash2,
    iconBg: "bg-rose-500/15 border-rose-500/25",
    iconColor: "text-rose-400",
    btnClass: "bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white shadow-lg shadow-rose-500/25",
  },
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-amber-500/15 border-amber-500/25",
    iconColor: "text-amber-400",
    btnClass: "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-lg shadow-amber-500/25",
  },
  info: {
    icon: Info,
    iconBg: "bg-violet-500/15 border-violet-500/25",
    iconColor: "text-violet-400",
    btnClass: "bg-gradient-to-r from-violet-500 to-violet-600 hover:from-violet-400 hover:to-violet-500 text-white shadow-lg shadow-violet-500/25",
  },
};

export function ConfirmDialogHost() {
  const { open, options, close } = useConfirmStore();
  const variant = options?.variant ?? "danger";
  const style = VARIANT_STYLES[variant] ?? {
    icon: HelpCircle,
    iconBg: "bg-violet-500/15 border-violet-500/25",
    iconColor: "text-violet-400",
    btnClass: "btn-primary",
  };
  const Icon = style.icon;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && options && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          style={{
            background: "rgba(5,8,17,0.82)",
            backdropFilter: "blur(10px)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close(false);
          }}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-2xl p-6 border border-white/10"
            style={{
              background: "#0d1221",
              boxShadow: "0 24px 64px rgba(0,0,0,0.7)",
            }}
          >
            <div className="flex items-start gap-4">
              <div
                className={cn(
                  "w-11 h-11 rounded-xl border flex items-center justify-center shrink-0",
                  style.iconBg,
                )}
              >
                <Icon size={20} className={style.iconColor} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-white/95 leading-snug">
                  {options.title}
                </h3>
                {options.description && (
                  <p className="text-sm text-white/55 mt-1.5 leading-relaxed">
                    {options.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => close(false)}
                className="px-4 h-10 rounded-xl text-sm font-semibold text-white/65 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all"
              >
                {options.cancelLabel ?? "Batal"}
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className={cn(
                  "px-5 h-10 rounded-xl text-sm font-bold transition-all active:scale-[0.98]",
                  style.btnClass,
                )}
              >
                {options.confirmLabel ?? (variant === "danger" ? "Ya, Hapus" : "Lanjutkan")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
