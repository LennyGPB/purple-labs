"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { startNewMonth } from "@/actions/budget";
import { CheckIcon, RefreshIcon, SettingsIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

type SettingsMenuProps = {
  /** "down" : menu sous le bouton (en-tête mobile) ; "up" : au-dessus (bas de la sidebar). */
  placement?: "down" | "up";
  withLabel?: boolean;
  className?: string;
};

type MonthState = "idle" | "confirm" | "done";

/** Bouton Paramètres avec menu déroulant. « Nouveau mois » demande une confirmation. */
export function SettingsMenu({ placement = "down", withLabel = false, className }: SettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<MonthState>("idle");
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(false);
    setMonth("idle");
  }

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function newMonth() {
    if (month === "idle") {
      setMonth("confirm");
      return;
    }
    if (month !== "confirm") return;
    startTransition(async () => {
      await startNewMonth();
      setMonth("done");
      navigator.vibrate?.(15);
      setTimeout(close, 900);
    });
  }

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Paramètres"
        title="Paramètres"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={cn(
          "flex items-center gap-3 rounded-xl text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white",
          withLabel ? "w-full px-3 py-2.5" : "p-2",
          open && "bg-white/[0.08] text-white",
        )}
      >
        <SettingsIcon className={cn("transition-transform duration-500", open && "rotate-90 text-violet-300")} />
        {withLabel && "Paramètres"}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            "glass-strong absolute z-40 w-64 animate-menu-in overflow-hidden rounded-2xl p-1.5",
            placement === "down" ? "top-full right-0 mt-2 origin-top-right" : "bottom-full left-0 mb-2 origin-bottom-left",
          )}
        >
          <p className="px-3 pt-2 pb-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">Budget</p>
          <button
            type="button"
            role="menuitem"
            disabled={pending || month === "done"}
            onClick={newMonth}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-200",
              month === "confirm" ? "bg-violet-500/20 text-violet-100" : "text-zinc-200 hover:bg-white/[0.07]",
              month === "done" && "bg-emerald-500/15 text-emerald-200",
            )}
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200",
                month === "done" ? "bg-emerald-500/20 text-emerald-300" : "bg-violet-500/15 text-violet-300",
              )}
            >
              {month === "done" ? (
                <CheckIcon className="size-4 animate-pop" strokeWidth={2.4} />
              ) : (
                <RefreshIcon className={cn("size-4", pending && "animate-spin")} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block font-medium">
                {month === "done" ? "Nouveau mois lancé" : month === "confirm" ? "Confirmer ?" : "Nouveau mois"}
              </span>
              <span className="block text-xs text-zinc-500">
                {month === "confirm" ? "Touche encore pour valider" : "Décoche abonnements et salaires"}
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
