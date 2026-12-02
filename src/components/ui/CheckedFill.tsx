import { cn } from "@/lib/cn";

type CheckedFillProps = {
  done: boolean;
  /** Change à chaque fois que l'utilisateur coche : rejoue le reflet. Absent = pas de reflet. */
  flashKey?: number;
};

/**
 * Décor d'une ligne cochée, à placer en premier enfant d'un conteneur `relative overflow-hidden`
 * dont la case à cocher est centrée à 28px du bord gauche (px-4 + size-6) :
 * un disque violet part de la case et remplit la ligne, un liseré lumineux s'allume à gauche,
 * et un reflet traverse la ligne quand on vient de cocher.
 */
export function CheckedFill({ done, flashKey }: CheckedFillProps) {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-7 size-[64rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgb(167 139 250 / 0.42), rgb(139 92 246 / 0.24) 6%, rgb(139 92 246 / 0.12) 30%, rgb(139 92 246 / 0.08) 60%)",
          transform: `translate(-50%, -50%) scale(${done ? 1 : 0})`,
          transition: `transform ${done ? 750 : 450}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      />
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-violet-300 to-violet-500 shadow-[0_0_10px_rgb(167_139_250/0.8)] transition-[opacity,scale] duration-500",
          done ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0",
        )}
      />
      {done && flashKey !== undefined && flashKey > 0 && (
        <span key={flashKey} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute inset-y-0 left-0 w-1/3 animate-shimmer -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
        </span>
      )}
    </>
  );
}

/** Trait qui barre progressivement le titre (couleur du texte à gérer par l'appelant). */
export function strikeClass(done: boolean) {
  return cn(
    "relative after:pointer-events-none after:absolute after:inset-x-0 after:top-1/2 after:h-px after:origin-left after:bg-violet-300/70 after:transition-transform after:duration-500 after:ease-out after:content-['']",
    done ? "after:scale-x-100" : "after:scale-x-0",
  );
}
