import { useEffect, useRef, useState } from "react";

interface Photo {
  id: string;
  dataUrl: string;
  rotation: number;
  caption?: string;
}

interface Props {
  photo: Photo;
  index: number;
  readOnly?: boolean;
  onCaption?: (caption: string) => void;
  onRemove?: () => void;
}

// Deterministic pseudo-random from an id — keeps rotation & tape stable across renders.
function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Polaroid({ photo, index, readOnly, onCaption, onRemove }: Props) {
  const seed = hash(photo.id);
  const tapeSkew = ((seed % 11) - 5); // -5..5deg
  const tapeShift = ((seed >> 3) % 30) - 15; // -15..15px
  const rotation = photo.rotation ?? (((seed >> 6) % 9) - 4);
  const lift = ((seed >> 9) % 6) - 3;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(photo.caption ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  function commit() {
    setEditing(false);
    const next = draft.trim();
    if ((next || "") !== (photo.caption ?? "")) onCaption?.(next);
  }

  return (
    <figure
      className="polaroid group relative transition-transform duration-500 ease-out will-change-transform hover:-translate-y-2 hover:rotate-0"
      style={{
        transform: `rotate(${rotation}deg) translateY(${lift}px)`,
        zIndex: 10 + (index % 5),
      }}
    >
      {/* Beige masking tape */}
      <span
        aria-hidden
        className="polaroid-tape absolute -top-3 left-1/2 h-5 w-16 -translate-x-1/2"
        style={{
          transform: `translateX(calc(-50% + ${tapeShift}px)) rotate(${tapeSkew}deg)`,
        }}
      />

      {/* Paper frame */}
      <div className="polaroid-frame">
        <div className="polaroid-image-wrap">
          <img
            src={photo.dataUrl}
            alt={photo.caption || "Diary photograph"}
            loading="lazy"
            decoding="async"
            className="polaroid-image"
          />
          <span aria-hidden className="polaroid-gloss" />
        </div>

        {/* Caption strip */}
        <figcaption className="polaroid-caption">
          {readOnly ? (
            photo.caption ? (
              <span className="font-hand text-base text-ink/80">{photo.caption}</span>
            ) : (
              <span aria-hidden className="text-transparent">·</span>
            )
          ) : editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "Escape") { setDraft(photo.caption ?? ""); setEditing(false); }
              }}
              maxLength={60}
              placeholder="a little note…"
              className="w-full bg-transparent text-center font-hand text-base text-ink placeholder:text-ink-soft/60 focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="w-full text-center font-hand text-base text-ink/80 transition hover:text-ink"
              aria-label={photo.caption ? "Edit caption" : "Add a caption"}
            >
              {photo.caption || <span className="italic text-ink-soft/60">add a caption</span>}
            </button>
          )}
        </figcaption>
      </div>

      {!readOnly && onRemove && (
        <button
          onClick={onRemove}
          aria-label="Remove photo"
          className="absolute -right-2 -top-2 z-20 hidden h-6 w-6 items-center justify-center rounded-full bg-ink/85 text-xs leading-none text-paper shadow-md focus-visible:flex focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold group-hover:flex"
        >
          ×
        </button>
      )}
    </figure>
  );
}
