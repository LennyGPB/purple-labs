"use client";

import { useState } from "react";
import { CheckIcon, ClockIcon, TrashIcon } from "@/components/icons";
import { CheckedFill, strikeClass } from "@/components/ui/CheckedFill";
import { Checkbox } from "@/components/ui/Checkbox";
import { SwipeRow } from "@/components/ui/SwipeRow";
import { cn } from "@/lib/cn";
import { dayKey, formatDue } from "@/lib/dates";
import type { TaskView } from "./types";

type TaskItemProps = {
  task: TaskView;
  todayKey: string;
  /** Nom de la catégorie à afficher (omis quand on filtre déjà dessus) */
  categoryName?: string;
  onToggle: (task: TaskView) => void;
  onDelete: (id: string) => void;
  onEdit: (task: TaskView) => void;
};

/** Tâche : glisser à droite pour terminer (ou rouvrir), à gauche pour supprimer. */
export function TaskItem({ task, todayKey, categoryName, onToggle, onDelete, onEdit }: TaskItemProps) {
  const overdue = !task.done && task.dueAt !== null && dayKey(task.dueAt) < todayKey;
  const isTemp = task.id.startsWith("temp-");
  // Incrémenté quand on coche : rejoue le reflet lumineux.
  const [flash, setFlash] = useState(0);

  function toggle() {
    if (!task.done) setFlash((n) => n + 1);
    onToggle(task);
  }

  return (
    <li className="animate-fade-in">
      <SwipeRow
        right={
          isTemp
            ? undefined
            : {
                label: task.done ? "Rouvrir" : "Terminer",
                icon: <CheckIcon className="size-5" strokeWidth={2.4} />,
                className: "bg-violet-600",
                onTrigger: toggle,
              }
        }
        left={
          isTemp
            ? undefined
            : {
                label: "Supprimer",
                icon: <TrashIcon className="size-5" />,
                className: "bg-rose-600",
                onTrigger: () => onDelete(task.id),
                exit: "collapse",
              }
        }
      >
        <div className="relative flex items-center gap-3 overflow-hidden px-4 py-3">
          <CheckedFill done={task.done} flashKey={flash} />
          <Checkbox checked={task.done} onChange={toggle} label={`Marquer « ${task.title} » comme faite`} />
          <button type="button" onClick={() => onEdit(task)} className="relative min-w-0 flex-1 text-left">
            <span
              className={cn(
                "inline-block max-w-full truncate align-top text-[15px] transition-colors duration-300",
                task.done ? "text-violet-100/60" : "text-white",
                strikeClass(task.done),
              )}
            >
              {task.title}
            </span>
            {(task.dueAt || categoryName) && (
              <span className="mt-0.5 flex items-center gap-2 text-xs">
                {task.dueAt && (
                  <span
                    className={cn(
                      "flex items-center gap-1",
                      overdue ? "text-rose-300" : task.done ? "text-violet-300/50" : "text-zinc-500",
                    )}
                  >
                    <ClockIcon className="size-3.5" />
                    {overdue && "En retard · "}
                    {formatDue(task.dueAt, task.hasTime, todayKey)}
                  </span>
                )}
                {categoryName && (
                  <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-px text-[10px] font-medium tracking-wide text-zinc-400">
                    {categoryName}
                  </span>
                )}
              </span>
            )}
          </button>
        </div>
      </SwipeRow>
    </li>
  );
}
