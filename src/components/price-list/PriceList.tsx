"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { GripIcon } from "@/components/icons";
import { CheckedFill, strikeClass } from "@/components/ui/CheckedFill";
import { Checkbox } from "@/components/ui/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlassCard } from "@/components/ui/GlassCard";
import { cn } from "@/lib/cn";
import { formatEuros } from "@/lib/money";
import type { PriceItem } from "./types";
import { applyOrder } from "./usePriceList";

type PriceListProps = {
  items: PriceItem[];
  checkLabel: string;
  emptyText: string;
  emptyIcon: ReactNode;
  onToggle: (item: PriceItem, checked: boolean) => void;
  onOpen: (item: PriceItem) => void;
  /** Nouvel ordre après un glisser-déposer (ids dans l'ordre voulu). */
  onReorder: (ids: string[]) => void;
};

/** Geste en cours. Positions mesurées au début du geste, relatives à la première ligne. */
type Drag = {
  id: string;
  ids: string[];
  from: number;
  startY: number;
  dy: number;
  tops: number[];
  heights: number[];
};

function moveItem(ids: string[], from: number, to: number) {
  const next = [...ids];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** Index d'arrivée : nombre d'autres lignes dont le centre est au-dessus du centre de la ligne déplacée. */
function targetIndex(d: Drag) {
  const center = d.tops[d.from] + d.heights[d.from] / 2 + d.dy;
  let to = 0;
  for (let j = 0; j < d.ids.length; j++) {
    if (j !== d.from && d.tops[j] + d.heights[j] / 2 < center) to++;
  }
  return to;
}

/** Décalage vertical d'une ligne pendant le geste (les voisines s'écartent pour laisser la place). */
function shiftOf(j: number, d: Drag, to: number) {
  if (j === d.from) return d.dy;
  const h = d.heights[d.from];
  if (d.from < to && j > d.from && j <= to) return -h;
  if (to < d.from && j >= to && j < d.from) return h;
  return 0;
}

/**
 * Liste titre + montant, réordonnable via la poignée (doigt, souris, ou flèches ↑ ↓ au clavier).
 * Case cochée = c'est fait : la ligne se remplit de violet depuis la case et le titre est barré.
 */
export function PriceList({ items, checkLabel, emptyText, emptyIcon, onToggle, onOpen, onReorder }: PriceListProps) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  // Ordre affiché juste après un dépôt, le temps que la liste parente se mette à jour.
  const [pending, setPending] = useState<{ order: string[]; base: PriceItem[] } | null>(null);
  // Ligne déposée : part de sa position lâchée puis glisse jusqu'à sa place.
  const [settle, setSettle] = useState<{ id: string; offset: number } | null>(null);
  // Reflet lumineux sur la ligne qu'on vient de cocher.
  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());

  const list = pending && pending.base === items ? applyOrder(items, pending.order) : items;

  if (list.length === 0) return <EmptyState icon={emptyIcon}>{emptyText}</EmptyState>;

  const to = drag ? targetIndex(drag) : -1;

  function commitOrder(ids: string[]) {
    setPending({ order: ids, base: items });
    onReorder(ids);
  }

  function onHandleDown(e: PointerEvent<HTMLButtonElement>, item: PriceItem) {
    if (dragRef.current || item.id.startsWith("temp-") || (e.pointerType === "mouse" && e.button !== 0)) return;
    const ids = list.map((i) => i.id);
    const els = ids.map((id) => rows.current.get(id));
    if (els.some((el) => !el)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const first = els[0]!.offsetTop;
    const d: Drag = {
      id: item.id,
      ids,
      from: ids.indexOf(item.id),
      startY: e.clientY,
      dy: 0,
      tops: els.map((el) => el!.offsetTop - first),
      heights: els.map((el) => el!.offsetHeight),
    };
    dragRef.current = d;
    setDrag(d);
    setSettle(null);
    navigator.vibrate?.(12);
  }

  function onHandleMove(e: PointerEvent<HTMLButtonElement>) {
    const d = dragRef.current;
    if (!d) return;
    const total = d.tops[d.tops.length - 1] + d.heights[d.heights.length - 1];
    const min = -d.tops[d.from];
    const max = total - d.tops[d.from] - d.heights[d.from];
    const dy = Math.min(max, Math.max(min, e.clientY - d.startY));
    const next = { ...d, dy };
    if (targetIndex(next) !== targetIndex(d)) navigator.vibrate?.(6);
    dragRef.current = next;
    setDrag(next);
  }

  function onHandleUp() {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    const dest = targetIndex(d);
    const order = moveItem(d.ids, d.from, dest);
    // Position finale de la ligne dans le nouvel ordre.
    const heightOf = new Map(d.ids.map((id, i) => [id, d.heights[i]]));
    const newTop = order.slice(0, dest).reduce((sum, id) => sum + (heightOf.get(id) ?? 0), 0);

    setDrag(null);
    setSettle({ id: d.id, offset: d.tops[d.from] + d.dy - newTop });
    if (dest !== d.from) commitOrder(order);
    // Deux images plus tard, la transition ramène la ligne à 0.
    requestAnimationFrame(() => requestAnimationFrame(() => setSettle(null)));
  }

  function onHandleKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    const dest = index + delta;
    if (!delta || dest < 0 || dest >= list.length) return;
    e.preventDefault();
    commitOrder(moveItem(list.map((i) => i.id), index, dest));
  }

  function toggle(item: PriceItem, checked: boolean) {
    if (checked) setFlash((f) => ({ id: item.id, n: (f?.n ?? 0) + 1 }));
    onToggle(item, checked);
  }

  return (
    <GlassCard className="animate-fade-in overflow-hidden">
      <ul className={cn("divide-y divide-white/5", drag && "cursor-grabbing select-none")}>
        {list.map((item, index) => {
          const isTemp = item.id.startsWith("temp-");
          const isDragged = drag?.id === item.id;
          const dragIndex = drag ? drag.ids.indexOf(item.id) : -1;
          const y =
            settle?.id === item.id ? settle.offset : drag && dragIndex >= 0 ? shiftOf(dragIndex, drag, to) : 0;

          return (
            <li
              key={item.id}
              ref={(el) => {
                if (el) rows.current.set(item.id, el);
                else rows.current.delete(item.id);
              }}
              className={cn(
                "relative animate-fade-in",
                isDragged ? "z-10" : !settle && "transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
              )}
              style={y ? { transform: `translateY(${y}px)` } : undefined}
            >
              <div
                className={cn(
                  "relative flex items-center gap-3 overflow-hidden py-3.5 pr-2 pl-4 transition-[background-color,box-shadow,scale,border-radius] duration-200",
                  isDragged &&
                    "scale-[1.03] rounded-xl bg-zinc-900/95 shadow-2xl shadow-black/70 ring-1 ring-violet-400/40",
                )}
              >
                <CheckedFill done={item.done} flashKey={flash?.id === item.id ? flash.n : undefined} />

                <Checkbox
                  checked={item.done}
                  label={`${checkLabel} : ${item.title}`}
                  onChange={(checked) => toggle(item, checked)}
                />
                <button
                  type="button"
                  onClick={() => !isTemp && onOpen(item)}
                  className="relative flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                >
                  <span
                    className={cn(
                      "truncate text-[15px] transition-colors duration-300",
                      item.done ? "text-violet-100/60" : "text-white",
                      strikeClass(item.done),
                    )}
                  >
                    {item.title}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-medium tabular-nums transition-colors duration-300",
                      item.done ? "text-violet-300/70" : "text-zinc-100",
                    )}
                  >
                    {formatEuros(item.priceCents)}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Déplacer ${item.title} (flèches haut et bas)`}
                  title="Glisser pour réordonner"
                  disabled={isTemp}
                  onPointerDown={(e) => onHandleDown(e, item)}
                  onPointerMove={onHandleMove}
                  onPointerUp={onHandleUp}
                  onPointerCancel={onHandleUp}
                  onKeyDown={(e) => onHandleKey(e, index)}
                  className={cn(
                    "relative flex size-8 shrink-0 touch-none items-center justify-center rounded-lg transition-colors duration-200 disabled:opacity-30",
                    isDragged
                      ? "cursor-grabbing bg-violet-500/15 text-violet-300"
                      : "cursor-grab text-zinc-600 hover:bg-white/5 hover:text-zinc-300",
                  )}
                >
                  <GripIcon className="size-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
