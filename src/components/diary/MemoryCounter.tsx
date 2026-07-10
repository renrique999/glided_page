import { useEffect, useRef, useState } from "react";

interface Props {
  count: number;
  className?: string;
}

/** "You have preserved N memories together." — N tweens gently. */
export function MemoryCounter({ count, className }: Props) {
  const [shown, setShown] = useState(count);
  const startRef = useRef<number | null>(null);
  const fromRef = useRef(count);

  useEffect(() => {
    if (count === shown) return;
    fromRef.current = shown;
    startRef.current = null;
    const target = count;
    const from = shown;
    const duration = 900;
    let raf = 0;
    const step = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const p = Math.min(1, (t - startRef.current) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  if (count === 0) {
    return (
      <p className={className ?? "font-serif italic text-ink-soft"}>
        No memories yet — tonight is a good night to write the first.
      </p>
    );
  }

  const noun = shown === 1 ? "memory" : "memories";
  return (
    <p className={className ?? "font-serif italic text-ink-soft"}>
      You have preserved <span className="font-display not-italic text-ink">{shown}</span> {noun} together.
    </p>
  );
}
