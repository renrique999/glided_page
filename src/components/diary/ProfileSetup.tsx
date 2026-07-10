import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { updateProfile, type PartnerProfile } from "@/lib/space";
import { ambientBackground, timeOfDay } from "@/lib/time-of-day";

const ACCENTS = [
  { label: "Rose", value: "#C89898" },
  { label: "Sage", value: "#9BB59A" },
  { label: "Gold", value: "#D6B77A" },
  { label: "Lavender", value: "#B6A6CE" },
  { label: "Sky", value: "#9CB8D6" },
  { label: "Peach", value: "#E6B48A" },
  { label: "Ink", value: "#3E3A36" },
];

interface Props {
  initial: PartnerProfile | null;
  onDone: (p: PartnerProfile) => void;
}

export function ProfileSetup({ initial, onDone }: Props) {
  const [displayName, setDisplayName] = useState(initial?.display_name ?? "");
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [accent, setAccent] = useState(initial?.accent_color ?? ACCENTS[0].value);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initial?.avatar_url ?? null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const tod = timeOfDay();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) throw new Error("No session");

      let avatar_url: string | undefined = undefined;
      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${uid}/avatar-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("avatars").upload(path, avatarFile, {
          cacheControl: "3600", upsert: true,
        });
        if (upErr) throw upErr;
        const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365);
        avatar_url = signed?.signedUrl;
      }

      const saved = await updateProfile({
        display_name: displayName.trim() || "Anonymous heart",
        nickname: nickname.trim() || null,
        accent_color: accent,
        ...(avatar_url ? { avatar_url } : {}),
      });
      onDone(saved);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Could not save your profile.");
    } finally { setBusy(false); }
  }

  return (
    <main
      className="relative flex min-h-dvh items-center justify-center px-6 py-12"
      style={{ background: ambientBackground(tod) }}
    >
      <form onSubmit={submit} className="paper-plain w-full max-w-md rounded-2xl px-8 py-10 shadow-photo">
        <header className="text-center">
          <p className="font-hand text-2xl text-ink-soft">tell the diary about you</p>
          <h1 className="mt-1 font-display text-3xl text-ink">Your presence here</h1>
          <p className="mt-2 font-serif text-sm italic text-ink-soft">
            Your partner will see this on every shared page.
          </p>
        </header>

        <div className="mt-8 flex items-center gap-5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full transition hover:opacity-90"
            style={{ boxShadow: `0 0 0 3px ${accent}, 0 6px 14px rgba(62,58,54,0.15)` }}
            aria-label="Choose an avatar"
          >
            {avatarPreview ? (
              <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
            ) : (
              <span
                className="flex h-full w-full items-center justify-center font-display text-2xl"
                style={{ background: `color-mix(in oklab, ${accent} 25%, var(--paper))`, color: "var(--ink)" }}
              >
                +
              </span>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setAvatarFile(f);
              const r = new FileReader();
              r.onload = () => setAvatarPreview(String(r.result));
              r.readAsDataURL(f);
            }}
          />
          <div className="text-sm text-ink-soft">
            <p className="font-serif">A small photo,</p>
            <p className="font-hand text-lg">just for the two of you.</p>
          </div>
        </div>

        <label className="mt-6 block">
          <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">display name</span>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Riley"
            required
            className="mt-1.5 w-full border-b border-ink/15 bg-transparent pb-2 font-serif text-xl text-ink placeholder:italic placeholder:text-ink-soft/50 focus:border-ink/40 focus:outline-none"
          />
        </label>

        <label className="mt-5 block">
          <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">nickname <span className="lowercase italic opacity-60">(optional)</span></span>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Ri"
            className="mt-1.5 w-full border-b border-ink/15 bg-transparent pb-2 font-hand text-2xl text-ink placeholder:italic placeholder:text-ink-soft/50 focus:border-ink/40 focus:outline-none"
          />
        </label>

        <div className="mt-6">
          <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">accent color</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENTS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setAccent(c.value)}
                aria-label={c.label}
                className={`h-9 w-9 rounded-full transition ${accent === c.value ? "ring-2 ring-offset-2 ring-ink/40" : ""}`}
                style={{ background: c.value }}
              />
            ))}
          </div>
        </div>

        {err && <p className="mt-4 text-sm text-rose">{err}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-8 w-full rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save & continue"}
        </button>
      </form>
    </main>
  );
}
