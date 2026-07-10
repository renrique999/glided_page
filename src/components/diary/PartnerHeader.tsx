import type { PartnerProfile } from "@/lib/space";

interface Props {
  left: PartnerProfile | null;
  right: PartnerProfile | null;
  myUserId: string | null;
  invite?: string | null;
}

function initials(name: string | null | undefined) {
  if (!name) return "·";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "·";
}

function PersonBadge({
  p, side, isMe,
}: { p: PartnerProfile | null; side: "left" | "right"; isMe: boolean }) {
  const align = side === "left" ? "flex-row" : "flex-row-reverse";
  const text = side === "left" ? "text-left" : "text-right";
  const name = p?.nickname || p?.display_name || "…";
  const accent = p?.accent_color || "var(--rose)";

  return (
    <div className={`flex items-center gap-3 ${align}`}>
      <div
        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full"
        style={{ boxShadow: `0 0 0 2px ${accent}, 0 4px 10px rgba(62,58,54,0.15)` }}
      >
        {p?.avatar_url ? (
          <img src={p.avatar_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center font-display text-base"
            style={{ background: `color-mix(in oklab, ${accent} 20%, var(--paper))`, color: "var(--ink)" }}
          >
            {initials(name)}
          </div>
        )}
      </div>
      <div className={`min-w-0 ${text}`}>
        <p className="truncate font-serif text-base leading-tight text-ink">
          {name}
          {isMe && <span className="ml-1.5 text-[10px] uppercase tracking-[0.2em] text-ink-soft">you</span>}
        </p>
        {p?.display_name && p.nickname && p.nickname !== p.display_name && (
          <p className="truncate font-hand text-sm text-ink-soft">{p.display_name}</p>
        )}
      </div>
    </div>
  );
}

export function PartnerHeader({ left, right, myUserId, invite }: Props) {
  return (
    <div className="mx-auto mb-4 flex max-w-6xl items-center justify-between gap-4 px-4">
      <PersonBadge p={left} side="left" isMe={!!left && left.user_id === myUserId} />
      <div className="flex flex-col items-center gap-0.5">
        <span
          aria-hidden
          className="block h-px w-16 sm:w-24"
          style={{ background: "color-mix(in oklab, var(--ink) 15%, transparent)" }}
        />
        <span className="font-hand text-xs text-ink-soft/70">between</span>
        {invite && (
          <span className="mt-0.5 hidden font-display text-[10px] tracking-[0.35em] text-ink-soft/60 sm:block">
            {invite}
          </span>
        )}
      </div>
      <PersonBadge p={right} side="right" isMe={!!right && right.user_id === myUserId} />
    </div>
  );
}
