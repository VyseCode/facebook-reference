"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function Menu({ trigger, children, align = "right" }: { trigger: ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open ? (
        <div
          className={`animate-pop-in absolute top-full z-40 mt-1 min-w-56 rounded-lg border border-border-subtle bg-bg-panel p-2 shadow-[var(--shadow-menu)] ${align === "right" ? "right-0" : "left-0"}`}
          role="menu"
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export function MenuItem({ icon, children, onClick, danger }: { icon?: ReactNode; children: ReactNode; onClick?: () => void; danger?: boolean }) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm font-medium hover:bg-bg-hover ${danger ? "text-danger" : "text-text-primary"}`}
    >
      {icon ? <span className="text-text-secondary">{icon}</span> : null}
      {children}
    </button>
  );
}
