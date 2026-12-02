"use server";

import { revalidatePath } from "next/cache";
import { toPriceItemData, type PriceItemInput } from "@/lib/price-item";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/session";
import { requireId, requireIds } from "@/lib/validation";

export async function createSalary(input: PriceItemInput): Promise<void> {
  await requireSession();
  const data = toPriceItemData(input);
  const last = await prisma.salary.aggregate({ _max: { position: true } });
  await prisma.salary.create({ data: { ...data, position: (last._max.position ?? -1) + 1 } });
  revalidatePath("/budget");
}

export async function updateSalary(id: string, input: PriceItemInput): Promise<void> {
  await requireSession();
  await prisma.salary.update({ where: { id: requireId(id) }, data: toPriceItemData(input) });
  revalidatePath("/budget");
}

/** done = true : salaire reçu. */
export async function setSalaryDone(id: string, done: boolean): Promise<void> {
  await requireSession();
  await prisma.salary.update({ where: { id: requireId(id) }, data: { done: Boolean(done) } });
  revalidatePath("/budget");
}

export async function deleteSalary(id: string): Promise<void> {
  await requireSession();
  await prisma.salary.delete({ where: { id: requireId(id) } });
  revalidatePath("/budget");
}

/** Nouvel ordre d'affichage : `ids` dans l'ordre voulu. */
export async function reorderSalaries(ids: string[]): Promise<void> {
  await requireSession();
  const ordered = requireIds(ids);
  await prisma.$transaction(ordered.map((id, position) => prisma.salary.update({ where: { id }, data: { position } })));
  revalidatePath("/budget");
}
