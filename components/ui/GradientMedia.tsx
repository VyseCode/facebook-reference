import { PlayIcon } from "@/components/icons";

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function GradientMedia({
  hue,
  label,
  kind,
  durationSec,
  className = "",
  tall,
}: {
  hue: number;
  label?: string;
  kind?: "photo" | "video";
  durationSec?: number;
  className?: string;
  tall?: boolean;
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-md ${tall ? "h-72" : "h-56"} ${className}`}
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 50) % 360} 70% 38%) 55%, hsl(${(hue + 110) % 360} 65% 30%))`,
      }}
      role="img"
      aria-label={label ? `Simulated ${kind ?? "photo"}: ${label}` : "Simulated media"}
    >
      <div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(circle at 25% 20%, white 0%, transparent 45%), radial-gradient(circle at 80% 85%, black 0%, transparent 50%)` }} />
      {kind === "video" ? (
        <>
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-black/45 text-white">
            <PlayIcon size={28} />
          </span>
          {durationSec ? (
            <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-white">{formatDuration(durationSec)}</span>
          ) : null}
          <span className="absolute left-2 top-2 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-semibold text-white">Simulated video</span>
        </>
      ) : null}
      {label ? (
        <span className="absolute bottom-2 left-2 max-w-[85%] truncate rounded bg-black/45 px-2 py-1 text-[13px] font-medium text-white">{label}</span>
      ) : null}
    </div>
  );
}
