"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
};

/** Étincelles projetées autour de la case quand on la coche. */
const SPARKS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
  const distance = i % 2 ? 15 : 19;
  return { tx: `${Math.cos(angle) * distance}px`, ty: `${Math.sin(angle) * distance}px` };
});

/**
 * Case à cocher ronde animée. Le libellé n'est lu que par les lecteurs d'écran.
 * Cocher déclenche un rebond, une onde et des étincelles ; la coche se dessine.
 * Au premier affichage, une case déjà cochée reste statique.
 */
export function Checkbox({ checked, onChange, label, className }: CheckboxProps) {
  // Incrémenté à chaque action de l'utilisateur : rejoue les animations via `key`.
  const [burst, setBurst] = useState(0);
  const animated = burst > 0;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        setBurst((b) => b + 1);
        if (!checked) navigator.vibrate?.(10);
        onChange(!checked);
      }}
      className={cn(
        "relative flex size-6 shrink-0 items-center justify-center rounded-full",
        "before:absolute before:-inset-2.5 before:content-['']",
        className,
      )}
    >
      <span
        key={`box-${burst}`}
        aria-hidden
        className={cn(
          "absolute inset-0 rounded-full border transition-[background-color,border-color,box-shadow] duration-300",
          checked
            ? "border-violet-300/40 bg-gradient-to-br from-violet-400 to-violet-600 shadow-[0_0_14px_rgb(139_92_246/0.55)]"
            : "border-zinc-500/60 bg-white/5 hover:border-violet-400/70",
          animated && "animate-bounce-check",
        )}
      />

      {checked && animated && (
        <span key={`fx-${burst}`} aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute inset-0 animate-ring rounded-full border-2 border-violet-400" />
          {SPARKS.map((s, i) => (
            <span
              key={i}
              className="absolute top-1/2 left-1/2 size-1 animate-spark rounded-full bg-violet-300"
              style={{ "--tx": s.tx, "--ty": s.ty } as CSSProperties}
            />
          ))}
        </span>
      )}

      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className={cn(
          "relative size-4 text-white transition-opacity duration-150",
          checked ? "opacity-100" : "opacity-0",
        )}
      >
        <path
          key={`check-${burst}`}
          d="M5 12.5l4.5 4.5L19 7.5"
          pathLength={1}
          strokeDasharray={1}
          className={cn(checked && animated && "animate-draw")}
        />
      </svg>
    </button>
  );
}
