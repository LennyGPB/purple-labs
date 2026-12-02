"use client";

import { useState, type ReactNode } from "react";
import { createPurchase, deletePurchase, reorderPurchases, setPurchaseDone, updatePurchase } from "@/actions/purchases";
import { createSalary, deleteSalary, reorderSalaries, setSalaryDone, updateSalary } from "@/actions/salaries";
import {
  createSubscription,
  deleteSubscription,
  reorderSubscriptions,
  setSubscriptionDone,
  updateSubscription,
} from "@/actions/subscriptions";
import { BagIcon, BanknoteIcon, CardIcon, PlusIcon } from "@/components/icons";
import { PriceItemSheet, type PriceItemSheetTarget } from "@/components/price-list/PriceItemSheet";
import { PriceList } from "@/components/price-list/PriceList";
import type { PriceItem, PriceListLabels } from "@/components/price-list/types";
import { usePriceList } from "@/components/price-list/usePriceList";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/cn";
import { formatEuros } from "@/lib/money";

type Tab = "abonnements" | "achats" | "salaire";

const tabOrder: Tab[] = ["abonnements", "achats", "salaire"];

const tabs: Record<Tab, { label: string; icon: ReactNode; labels: PriceListLabels }> = {
  abonnements: {
    label: "Abonnements",
    icon: <CardIcon />,
    labels: {
      emptyText: "Aucun abonnement. Ajoute le premier.",
      newItem: "Nouvel abonnement",
      editItem: "Modifier l'abonnement",
      titlePlaceholder: "Netflix, Spotify…",
      amountLabel: "Prix (€)",
      checkLabel: "Marquer comme payé",
    },
  },
  achats: {
    label: "Achats",
    icon: <BagIcon />,
    labels: {
      emptyText: "Liste d'envies vide. Ajoute un premier article.",
      newItem: "Nouvel article",
      editItem: "Modifier l'article",
      titlePlaceholder: "Casque, chaussures…",
      amountLabel: "Prix (€)",
      checkLabel: "Marquer comme acheté",
    },
  },
  salaire: {
    label: "Salaire",
    icon: <BanknoteIcon />,
    labels: {
      emptyText: "Aucun salaire. Ajoute un premier revenu.",
      newItem: "Nouveau salaire",
      editItem: "Modifier le salaire",
      titlePlaceholder: "Salaire octobre, prime…",
      amountLabel: "Montant (€)",
      checkLabel: "Marquer comme reçu",
    },
  },
};

const subscriptionActions = {
  create: createSubscription,
  update: updateSubscription,
  setDone: setSubscriptionDone,
  remove: deleteSubscription,
  reorder: reorderSubscriptions,
};

const purchaseActions = {
  create: createPurchase,
  update: updatePurchase,
  setDone: setPurchaseDone,
  remove: deletePurchase,
  reorder: reorderPurchases,
};

const salaryActions = {
  create: createSalary,
  update: updateSalary,
  setDone: setSalaryDone,
  remove: deleteSalary,
  reorder: reorderSalaries,
};

/** Vert si positif, rouge (avec « - ») si négatif. */
function balanceTone(cents: number) {
  if (cents < 0) return { text: "text-rose-400", dot: "bg-rose-400 shadow-[0_0_8px_rgb(251_113_133/0.9)]" };
  if (cents > 0) return { text: "text-emerald-400", dot: "bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153/0.9)]" };
  return { text: "text-white", dot: "bg-zinc-400" };
}

type ProgressCardProps = { title: string; amountCents: number; detail: string; progress?: number };

/** Carte d'avancement en haut de chaque onglet. */
function ProgressCard({ title, amountCents, detail, progress }: ProgressCardProps) {
  const percent = progress === undefined ? undefined : Math.round(progress * 100);
  return (
    <div className="glass-frost relative mb-4 animate-fade-in overflow-hidden rounded-2xl px-5 py-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-violet-600/25 blur-3xl"
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">{title}</p>
        {percent !== undefined && (
          <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-200 tabular-nums">
            {percent} %
          </span>
        )}
      </div>
      <p className="relative mt-1 text-3xl font-semibold tracking-tight text-white tabular-nums">
        {formatEuros(amountCents)}
      </p>
      <p className="relative mt-1 text-xs text-zinc-500 tabular-nums">{detail}</p>
      {percent !== undefined && (
        <div className="relative mt-3 h-1.5 rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 via-violet-500 to-fuchsia-400 shadow-[0_0_12px_rgb(167_139_250/0.7)] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}

/** Une moitié du bloc de solde. */
function Balance({ label, hint, cents }: { label: string; hint: string; cents: number }) {
  const tone = balanceTone(cents);
  return (
    <div className="min-w-0 flex-1 px-4 py-3">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
        <span aria-hidden className={cn("size-1.5 rounded-full", tone.dot)} />
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 truncate text-xl font-semibold tracking-tight tabular-nums transition-colors duration-300",
          tone.text,
        )}
      >
        {formatEuros(cents)}
      </p>
      <p className="text-[11px] text-zinc-500">{hint}</p>
    </div>
  );
}

type BudgetBoardProps = { subscriptions: PriceItem[]; purchases: PriceItem[]; salaries: PriceItem[] };

/**
 * Budget du mois. Case cochée = c'est fait (abonnement payé, achat acheté, salaire reçu).
 * - Solde prévu = salaires − abonnements − achats cochés (les achats non cochés sont de simples envies).
 * - Disponible maintenant = salaires reçus − abonnements payés − achats cochés.
 */
export function BudgetBoard({ subscriptions, purchases, salaries }: BudgetBoardProps) {
  const [tab, setTab] = useState<Tab>("abonnements");
  const [target, setTarget] = useState<PriceItemSheetTarget>(null);
  const lists = {
    abonnements: usePriceList(subscriptions, subscriptionActions),
    achats: usePriceList(purchases, purchaseActions),
    salaire: usePriceList(salaries, salaryActions),
  };
  const { abonnements: subs, achats, salaire } = lists;
  const current = lists[tab];
  const config = tabs[tab];

  const plannedCents = salaire.totalCents - subs.totalCents - achats.doneCents;
  const availableCents = salaire.doneCents - subs.doneCents - achats.doneCents;

  const progressOf = (doneCents: number, totalCents: number) => (totalCents > 0 ? doneCents / totalCents : 0);

  const cards: Record<Tab, ProgressCardProps> = {
    abonnements: {
      title: "Reste à payer",
      amountCents: subs.totalCents - subs.doneCents,
      detail: `Payé ${formatEuros(subs.doneCents)} sur ${formatEuros(subs.totalCents)}`,
      progress: progressOf(subs.doneCents, subs.totalCents),
    },
    achats: {
      title: "Achetés",
      amountCents: achats.doneCents,
      detail: `${achats.doneCount} / ${achats.list.length} acheté${achats.doneCount > 1 ? "s" : ""} · Envies restantes ${formatEuros(achats.totalCents - achats.doneCents)}`,
    },
    salaire: {
      title: "Reste à recevoir",
      amountCents: salaire.totalCents - salaire.doneCents,
      detail: `Reçu ${formatEuros(salaire.doneCents)} sur ${formatEuros(salaire.totalCents)}`,
      progress: progressOf(salaire.doneCents, salaire.totalCents),
    },
  };

  return (
    <>
      <PageHeader
        title="Budget"
        action={
          <Button onClick={() => setTarget("new")}>
            <PlusIcon className="size-4" />
            Ajouter
          </Button>
        }
      />

      <SegmentedControl
        className="mb-5"
        value={tab}
        onChange={setTab}
        options={tabOrder.map((t) => ({ value: t, label: tabs[t].label }))}
      />

      <ProgressCard key={`card-${tab}`} {...cards[tab]} />

      <PriceList
        key={tab}
        items={current.list}
        checkLabel={config.labels.checkLabel}
        emptyText={config.labels.emptyText}
        emptyIcon={config.icon}
        onToggle={current.toggle}
        onOpen={setTarget}
        onReorder={current.reorder}
      />

      {/* Espace réservé sous la liste pour la barre de solde fixe */}
      <div className="h-24" />

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-20 px-3 md:bottom-6 md:left-68 md:px-0">
        <div className="pointer-events-auto mx-auto max-w-3xl md:px-8">
          <div className="glass-frost relative flex animate-slide-up overflow-hidden rounded-2xl">
            {/* Liseré lumineux en haut + halo violet */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/70 to-transparent"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-10 left-1/2 h-20 w-2/3 -translate-x-1/2 rounded-full bg-violet-600/30 blur-2xl"
            />
            <Balance label="Solde prévu" hint="Fin du mois" cents={plannedCents} />
            <span aria-hidden className="my-3 w-px bg-gradient-to-b from-transparent via-white/15 to-transparent" />
            <Balance label="Disponible" hint="Maintenant" cents={availableCents} />
          </div>
        </div>
      </div>

      <PriceItemSheet
        target={target}
        labels={config.labels}
        onClose={() => setTarget(null)}
        onSave={(id, input) => {
          setTarget(null);
          current.save(id, input);
        }}
        onDelete={(id) => {
          setTarget(null);
          current.remove(id);
        }}
      />
    </>
  );
}
