"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckIcon, XIcon } from "@/components/icons";

type ToastItem = { id: number; message: string; kind: "success" | "error" };
const ToastCtx = createContext<(message: string, kind?: "success" | "error") => void>(() => {});

export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const push = useCallback((message: string, kind: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-4 z-[60] flex flex-col gap-2" aria-live="polite" role="status">
        {toasts.map((t) => (
          <div key={t.id} className="animate-fade-in pointer-events-auto flex items-center gap-2 rounded-md bg-text-primary px-4 py-3 text-sm font-medium text-white shadow-[var(--shadow-menu)]">
            {t.kind === "success" ? <CheckIcon size={16} className="text-success" /> : <XIcon size={16} className="text-danger" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
