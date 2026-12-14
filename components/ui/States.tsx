import type { ReactNode } from "react";
import { Button } from "./Button";

export function EmptyState({ icon, title, message, action }: { icon?: ReactNode; title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-border-subtle bg-bg-panel px-6 py-10 text-center">
      {icon ? <div className="text-text-muted">{icon}</div> : null}
      <p className="text-[17px] font-semibold">{title}</p>
      {message ? <p className="max-w-sm text-sm text-text-secondary">{message}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel px-6 py-10 text-center" role="alert">
      <p className="text-[17px] font-semibold">Something went wrong</p>
      <p className="max-w-sm text-sm text-text-secondary">{message}</p>
      {onRetry ? <Button variant="secondary" onClick={onRetry}>Try again</Button> : null}
    </div>
  );
}

export function PostSkeleton() {
  return (
    <div className="animate-pulse rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)]" aria-hidden="true">
      <div className="flex items-center gap-2">
        <div className="h-10 w-10 rounded-full bg-bg-secondary-btn" />
        <div className="flex flex-col gap-1.5">
          <div className="h-3.5 w-32 rounded bg-bg-secondary-btn" />
          <div className="h-3 w-20 rounded bg-bg-secondary-btn" />
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <div className="h-3.5 w-3/4 rounded bg-bg-secondary-btn" />
        <div className="h-3.5 w-1/2 rounded bg-bg-secondary-btn" />
      </div>
      <div className="mt-3 h-48 rounded-md bg-bg-secondary-btn" />
    </div>
  );
}

export function CardSkeleton() {
  return <div className="h-24 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" />;
}
