// Parse common music links and produce an embed (when allowed) or a fall-back open URL.

export type MusicProvider = "spotify" | "apple" | "youtube" | "soundcloud" | "other";

export interface ParsedMusic {
  provider: MusicProvider;
  url: string;
  embedUrl?: string; // if set, can be put inside <iframe>
  label: string;    // friendly label
}

export function parseMusic(raw: string | null | undefined): ParsedMusic | null {
  if (!raw) return null;
  const url = raw.trim();
  if (!url) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");

    // Spotify
    if (host === "open.spotify.com" || host === "spotify.com") {
      const parts = u.pathname.split("/").filter(Boolean);
      const kind = parts[0]; // track | album | playlist | episode | show | artist
      const id = parts[1];
      if (kind && id) {
        return {
          provider: "spotify",
          url,
          embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=between-us`,
          label: `Spotify ${kind}`,
        };
      }
    }

    // Apple Music
    if (host === "music.apple.com" || host === "embed.music.apple.com") {
      const embed = url.replace("//music.apple.com", "//embed.music.apple.com");
      return { provider: "apple", url, embedUrl: embed, label: "Apple Music" };
    }

    // YouTube
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      if (id) return { provider: "youtube", url, embedUrl: `https://www.youtube.com/embed/${id}`, label: "YouTube" };
    }
    if (host.endsWith("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return { provider: "youtube", url, embedUrl: `https://www.youtube.com/embed/${id}`, label: "YouTube" };
    }

    // SoundCloud — needs API key for embed, fall back to link
    if (host.endsWith("soundcloud.com")) {
      return { provider: "soundcloud", url, label: "SoundCloud" };
    }

    return { provider: "other", url, label: host };
  } catch {
    return null;
  }
}

export function embedHeight(p: ParsedMusic): number {
  if (p.provider === "spotify") return 152;
  if (p.provider === "apple") return 175;
  if (p.provider === "youtube") return 200;
  return 80;
}
