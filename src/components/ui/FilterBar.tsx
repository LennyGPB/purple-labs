"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PencilIcon, PlusIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

export type NamedItem = { id: string; name: string };

/** Filtre actif : tout, éléments sans groupe, ou un groupe précis (id). */
export type Filter = "all" | "none" | string;

/** Revient à « all » si le groupe sélectionné n'existe plus. */
export function resolveFilter(filter: Filter, items: NamedItem[]): Filter {
  return filter === "all" || filter === "none" || items.some((i) => i.id === filter) ? filter : "all";
}

export function matchesFilter(groupId: string | null, filter: Filter): boolean {
  if (filter === "all") return true;
  if (filter === "none") return groupId === null;
  return groupId === filter;
}

/** Id du groupe à pré-sélectionner pour un nouvel élément, selon le filtre actif. */
export function groupFromFilter(filter: Filter): string | null {
  return filter === "all" || filter === "none" ? null : filter;
}

type FilterBarProps = {
  items: NamedItem[];
  selected: Filter;
  /** `none` omis : pas de puce « sans groupe » */
  labels: { all: string; none?: string; create: string; edit: string };
  /** Icône affichée devant chaque groupe */
  icon?: ReactNode;
  /** Compteurs optionnels affichés dans les puces, par filtre ("all", "none" ou id). */
  counts?: Partial<Record<Filter, number>>;
  onSelect: (filter: Filter) => void;
  onCreate: () => void;
  onEdit: (item: NamedItem) => void;
};

type ChipProps = {
  active: boolean;
  onClick: () => void;
  count?: number;
  /** Puce active modifiable : affiche un crayon, et un nouveau toucher ouvre l'édition. */
  editLabel?: string;
  children: ReactNode;
};

function Chip({ active, onClick, count, editLabel, children }: ChipProps) {
  const ref = useRef<HTMLButtonElement>(null);

  // La puce sélectionnée reste visible dans la zone défilante.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, [active]);

  const editable = active && editLabel !== undefined;

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={editable ? editLabel : undefined}
      title={editable ? editLabel : undefined}
      className={cn(
        "relative flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-3.5 text-sm font-medium transition-all duration-300 active:scale-95",
        active
          ? "border-violet-300/50 bg-gradient-to-br from-violet-500/45 to-violet-700/35 text-white shadow-[0_0_18px_rgb(139_92_246/0.35),inset_0_1px_0_rgb(255_255_255/0.2)]"
          : "border-white/10 bg-white/[0.04] text-zinc-400 backdrop-blur-xl hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-200",
      )}
    >
      {children}
      {count !== undefined && count > 0 && (
        <span
          className={cn(
            "min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-semibold tabular-nums transition-colors duration-300",
            active ? "bg-white/20 text-white" : "bg-white/[0.07] text-zinc-400",
          )}
        >
          {count}
        </span>
      )}
      {editable && <PencilIcon className="size-3.5 animate-pop text-violet-200" />}
    </button>
  );
}

/**
 * Puces de filtre défilantes (Tout / Sans groupe / groupes), avec création de groupe.
 * Toucher de nouveau la puce d'un groupe sélectionné ouvre son édition.
 */
export function FilterBar({ items, selected, labels, icon, counts, onSelect, onCreate, onEdit }: FilterBarProps) {
  return (
    <div
      className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      style={{
        // Fondu sur les bords pour signaler le défilement horizontal.
        maskImage: "linear-gradient(to right, transparent, #000 1rem, #000 calc(100% - 2rem), transparent)",
      }}
    >
      <Chip active={selected === "all"} count={counts?.all} onClick={() => onSelect("all")}>
        {labels.all}
      </Chip>
      {labels.none && (
        <Chip active={selected === "none"} count={counts?.none} onClick={() => onSelect("none")}>
          {labels.none}
        </Chip>
      )}
      {items.map((item) => (
        <Chip
          key={item.id}
          active={selected === item.id}
          count={counts?.[item.id]}
          editLabel={`${labels.edit} « ${item.name} »`}
          onClick={() => (selected === item.id ? onEdit(item) : onSelect(item.id))}
        >
          {icon}
          {item.name}
        </Chip>
      ))}
      <button
        type="button"
        onClick={onCreate}
        aria-label={labels.create}
        className="group flex h-9 shrink-0 items-center gap-1 rounded-full border border-dashed border-violet-400/30 px-3 text-sm font-medium text-violet-300/80 transition-all duration-200 hover:border-violet-400/60 hover:bg-violet-500/10 hover:text-violet-200 active:scale-95"
      >
        <PlusIcon className="size-4 transition-transform duration-300 group-hover:rotate-90" />
        {labels.create}
      </button>
      {/* Marge de fin pour que le fondu ne recouvre pas le dernier bouton */}
      <span aria-hidden className="w-4 shrink-0" />
    </div>
  );
}
