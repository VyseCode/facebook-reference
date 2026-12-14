export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZES = { xs: "h-6 w-6 text-[10px]", sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-12 w-12 text-base", xl: "h-20 w-20 text-2xl", xxl: "h-40 w-40 text-5xl" } as const;

export function Avatar({
  name,
  hue = 210,
  size = "md",
  online,
  className = "",
}: {
  name: string;
  hue?: number;
  size?: keyof typeof SIZES;
  online?: boolean;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${SIZES[size]} ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 65% 42%))` }}
      aria-hidden="true"
    >
      {initials(name)}
      {online !== undefined ? (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-white ${online ? "bg-success" : "bg-text-muted"} ${size === "xs" || size === "sm" ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}`}
        />
      ) : null}
    </span>
  );
}
