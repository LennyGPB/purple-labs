"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { logout } from "@/actions/auth";
import { ChecklistIcon, LogoutIcon, NoteIcon, WalletIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/cn";
import { SettingsMenu } from "./SettingsMenu";

/** Halo violet du bas de l'écran (partagé avec le fondu de la barre du bas). */
const GLOW =
  "radial-gradient(130% 100% at 50% 100%, rgb(124 58 237 / 0.42), rgb(109 40 217 / 0.16) 45%, transparent 75%)";

type NavItem = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

const items: NavItem[] = [
  { href: "/budget", label: "Budget", icon: WalletIcon },
  { href: "/todo", label: "TODO", icon: ChecklistIcon },
  { href: "/notes", label: "Notes", icon: NoteIcon },
];

function LogoutButton({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  return (
    <form action={logout}>
      <button
        type="submit"
        aria-label="Se déconnecter"
        title="Se déconnecter"
        className={cn(
          "flex items-center gap-3 rounded-xl text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white",
          className,
        )}
      >
        <LogoutIcon />
        {withLabel && "Se déconnecter"}
      </button>
    </form>
  );
}

/**
 * Barre de navigation : en bas sur mobile, sidebar sur desktop.
 * `prefetch` précharge entièrement chaque section (pages dynamiques) pour une navigation instantanée.
 */
export function AppNav() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const activeIndex = items.findIndex((item) => isActive(item.href));

  return (
    <>
      {/* En-tête mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-ink/60 px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-2 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-wide text-zinc-200">
          <Logo size={26} />
          PurpleLabs
        </div>
        <div className="flex items-center gap-1">
          <SettingsMenu />
          <LogoutButton className="p-2" />
        </div>
      </header>

      {/* Sidebar desktop */}
      <aside className="glass-strong fixed inset-y-4 left-4 z-30 hidden w-60 flex-col rounded-3xl p-4 md:flex">
        <div className="mb-8 flex items-center gap-2.5 px-2 pt-2">
          <Logo size={38} priority />
          <span className="text-lg font-semibold tracking-tight">PurpleLabs</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {items.map(({ href, label, icon: ItemIcon }) => (
            <Link
              key={href}
              href={href}
              prefetch
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive(href)
                  ? "bg-white/[0.08] text-white [&>svg]:text-violet-400"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white",
              )}
            >
              <ItemIcon />
              {label}
            </Link>
          ))}
        </nav>
        <SettingsMenu placement="up" withLabel className="mb-1" />
        <LogoutButton className="w-full px-3 py-2.5" withLabel />
      </aside>

      {/* Halo violet qui monte du bas de l'écran, derrière tout le contenu. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[60vh]" style={{ background: GLOW }} />

      {/* Barre du bas mobile : sans fond. Un fondu masque le contenu qui défile sous les icônes. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-[calc(env(safe-area-inset-bottom)+5rem)] md:hidden"
        style={{
          // Même fond que derrière (halo sur noir), estompé vers le haut : aucune couture visible.
          background: `${GLOW} bottom / 100% 60vh no-repeat, #000`,
          maskImage: "linear-gradient(to top, #000, rgb(0 0 0 / 0.9) 50%, transparent)",
        }}
      />
      <nav className="glass-frost fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 flex overflow-hidden rounded-2xl p-1.5 md:hidden">
        {/* Liseré lumineux + pastille qui glisse sous l'onglet actif */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/60 to-transparent"
        />
        {activeIndex >= 0 && (
          <span
            aria-hidden
            className="absolute inset-y-1.5 left-1.5 rounded-xl border border-violet-400/25 bg-gradient-to-b from-violet-500/25 to-violet-500/10 shadow-[0_0_18px_rgb(139_92_246/0.3)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `calc((100% - 0.75rem) / ${items.length})`,
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />
        )}
        {items.map(({ href, label, icon: ItemIcon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              className={cn(
                "relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors duration-200",
                active ? "text-white [&>svg]:text-violet-300" : "text-zinc-400",
              )}
            >
              <ItemIcon className={cn("transition-transform duration-200", active && "scale-110")} />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
