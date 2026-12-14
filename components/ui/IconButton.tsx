import type { ButtonHTMLAttributes, ReactNode } from "react";

export function IconButton({
  label,
  className = "",
  children,
  active,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors active:scale-95 ${
        active ? "bg-bg-active text-accent" : "bg-bg-secondary-btn text-text-primary hover:bg-border-subtle"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
