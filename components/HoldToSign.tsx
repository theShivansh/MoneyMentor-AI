"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Intentional friction: a promise is signed by holding, not clicking. 1.2 s is
 * long enough to read the amount once more, short enough not to annoy.
 * Works with pointer and with a held Space/Enter key.
 */
export function HoldToSign({ onSigned, label, disabled }: { onSigned: () => void; label: string; disabled?: boolean }) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef<number | null>(null);
  const DURATION = 1200;

  const tick = (now: number) => {
    if (start.current === null) return;
    const v = Math.min(1, (now - start.current) / DURATION);
    setP(v);
    if (v >= 1) {
      start.current = null;
      onSigned();
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (disabled || start.current !== null) return;
    start.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };
  const cancel = () => {
    start.current = null;
    cancelAnimationFrame(raf.current);
    setP(0);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const C = 2 * Math.PI * 22;
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        disabled={disabled}
        className="btn select-none"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); begin(); }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); begin(); } }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") cancel(); }}
        onContextMenu={(e) => e.preventDefault()}
        aria-describedby="hold-hint"
      >
        <svg width="26" height="26" viewBox="0 0 50 50" aria-hidden>
          <circle cx="25" cy="25" r="22" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
          <circle cx="25" cy="25" r="22" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90 25 25)" strokeLinecap="round" />
        </svg>
        {label}
      </button>
      <span id="hold-hint" className="small">Press and hold for a second to sign.</span>
    </div>
  );
}
