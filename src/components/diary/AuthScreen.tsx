import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ambientBackground, isNight, timeOfDay } from "@/lib/time-of-day";

export function AuthScreen() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tod = timeOfDay();
  const night = isNight(tod);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true); setError(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the letter.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="relative flex min-h-dvh items-center justify-center px-6 py-12"
      style={{ background: ambientBackground(tod) }}
    >
      <section className="paper-plain w-full max-w-md rounded-2xl px-8 py-10 text-center shadow-photo">
        <p
          className="font-hand text-2xl"
          style={{ color: night ? "rgba(120,110,130,0.9)" : "var(--ink-soft)" }}
        >
          a small ritual
        </p>
        <h1 className="mt-1 font-display text-4xl text-ink">Between Us</h1>
        <p className="mt-4 font-serif text-base italic text-ink-soft">
          Sign in with your email — we'll send a single-use link, like a letter slipped under your door.
        </p>

        {sent ? (
          <div className="mt-10 space-y-3">
            <p className="font-display text-2xl text-ink">Check your inbox.</p>
            <p className="font-serif italic text-ink-soft">
              A quiet letter is on its way to <span className="not-italic">{email}</span>.
            </p>
            <button
              onClick={() => { setSent(false); setEmail(""); }}
              className="mt-4 text-xs uppercase tracking-[0.3em] text-ink-soft hover:text-ink"
            >
              use a different address
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="mt-8 space-y-4">
            <label className="block text-left">
              <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">your email</span>
              <input
                type="email"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@somewhere.com"
                className="mt-1.5 w-full border-b border-ink/15 bg-transparent pb-2 font-serif text-lg italic text-ink placeholder:text-ink-soft/50 focus:border-ink/40 focus:outline-none"
              />
            </label>
            {error && <p className="text-sm text-rose">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="mt-6 w-full rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Sealing the envelope…" : "Send my magic letter"}
            </button>
          </form>
        )}

        <p className="mt-8 font-hand text-base text-ink-soft/70">
          Two people. One diary. Nothing else.
        </p>
      </section>
    </main>
  );
}
