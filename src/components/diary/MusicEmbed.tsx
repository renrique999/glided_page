import { parseMusic, embedHeight } from "@/lib/music";

interface Props {
  url: string;
  onClear?: () => void;
}

export function MusicEmbed({ url, onClear }: Props) {
  const parsed = parseMusic(url);
  if (!parsed) {
    return (
      <p className="font-serif text-sm italic text-ink-soft/70">
        That link didn't quite play — try a Spotify, Apple Music, or YouTube URL.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {parsed.embedUrl ? (
        <div className="overflow-hidden rounded-xl border border-ink/10 bg-paper/60 shadow-photo">
          <iframe
            title="music"
            src={parsed.embedUrl}
            height={embedHeight(parsed)}
            width="100%"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            style={{ border: 0, display: "block" }}
          />
        </div>
      ) : (
        <a
          href={parsed.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-serif text-ink transition hover:shadow-photo"
        >
          <span aria-hidden>♪</span> Open on {parsed.label}
        </a>
      )}
      {onClear && (
        <button
          onClick={onClear}
          className="text-[10px] uppercase tracking-[0.25em] text-ink-soft hover:text-ink"
        >
          remove song
        </button>
      )}
    </div>
  );
}
