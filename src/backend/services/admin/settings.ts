import { TRACKING_MODE } from "@/backend/config";
import { prisma } from "@/backend/db/client";
import { audit } from "@/backend/services/admin/audit";
import { AdminError } from "@/backend/services/admin/catalogue";
import { getCleaningFeePaise } from "@/backend/services/cart";
import { forgetGstRates, getGstRates } from "@/backend/services/gst";
import { aiSpendToday, forgetAiBudget } from "@/backend/services/ai-budget";
import { forgetChatSettings } from "@/backend/services/jinn/chat";
import { forgetGlobalSlotCapacity, getGlobalSlotCapacity } from "@/backend/services/slot-capacity";
import { forgetStoreList } from "@/backend/services/store";
import type { SettingsInput } from "@/backend/validation/admin";
import { resolveCapacity } from "@/shared/rules/capacity";
import { newSlotProblem, slotLabel } from "@/shared/rules/slots";
import { istToday } from "@/shared/rules/time";
import type { AdminSettings } from "@/shared/types/admin";

/** The settings of the store the admin is working in, plus the global ones that apply to every store. */
export async function getSettings(storeId: number): Promise<AdminSettings> {
  const [store, global, cleaning, gst, chatRows, ai] = await Promise.all([
    prisma.darkStore.findUniqueOrThrow({ where: { id: storeId }, include: { slotTemplates: { orderBy: { startTime: "asc" } } } }),
    getGlobalSlotCapacity(),
    getCleaningFeePaise(),
    getGstRates(),
    prisma.appSetting.findMany({ where: { key: { startsWith: "chat_" } } }),
    aiSpendToday(),
  ]);
  const chat = Object.fromEntries(chatRows.map((r) => [r.key, r.value])) as Record<string, unknown>;
  const rateMode = TRACKING_MODE === "demo" ? "demo" : "live";
  const rate = (k: string, d: number) => (typeof chat[`chat_${rateMode === "demo" ? "demo_" : ""}rate_${k}`] === "number" ? (chat[`chat_${rateMode === "demo" ? "demo_" : ""}rate_${k}`] as number) : d);
  return {
    jinn: { enabled: chat.chat_enabled !== false, guestAccess: chat.chat_guest_access === true, perMin: rate("per_min", rateMode === "demo" ? 20 : 10), perDay: rate("per_day", rateMode === "demo" ? 300 : 100), rateMode, aiEnabled: ai.enabled, aiDailyCapUsd: ai.capUsd, aiSpentTodayUsd: ai.spentUsd, aiPaused: ai.paused },
    global: { slotCapacity: global, cleaningFeePaise: cleaning, gstItemsPercent: gst.itemsPercent, gstFeesPercent: gst.feesPercent },
    store: { id: store.id, name: store.name, openTime: store.openTime, closeTime: store.closeTime, slotCapacity: store.slotCapacity, deliveryFeePaise: store.deliveryFeePaise, minOrderPaise: store.minOrderPaise, serviceRadiusKm: store.serviceRadiusKm, gstin: store.gstin },
    slots: store.slotTemplates.map((t) => ({ id: t.id, start: t.startTime, end: t.endTime, label: slotLabel(t.startTime, t.endTime), cutoffMinutes: t.cutoffMinutes, capacity: t.capacity, active: t.active })),
  };
}

/**
 * Saves the settings in one step. A new slot limit is applied to today's and future slots, but never below the orders
 * already booked in them: in that case nothing is saved and the message says which slot is the problem.
 */
export async function saveSettings(storeId: number, input: SettingsInput, actor: { id: number; email: string }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const before = await getSettings(storeId);
    const own = await tx.slotTemplate.findMany({ where: { darkStoreId: storeId }, select: { id: true } });
    if (input.slots?.some((s) => !own.some((t) => t.id === s.id))) throw new AdminError("A slot you changed does not belong to this store.", 404);

    if (input.global) {
      await tx.appSetting.upsert({ where: { key: "slot_capacity_default" }, update: { value: input.global.slotCapacity }, create: { key: "slot_capacity_default", value: input.global.slotCapacity } });
      await tx.appSetting.upsert({ where: { key: "cleaning_fee_paise" }, update: { value: input.global.cleaningFeePaise }, create: { key: "cleaning_fee_paise", value: input.global.cleaningFeePaise } });
    }
    if (input.global) {
      await tx.appSetting.upsert({ where: { key: "gst_items_percent" }, update: { value: input.global.gstItemsPercent }, create: { key: "gst_items_percent", value: input.global.gstItemsPercent } });
      await tx.appSetting.upsert({ where: { key: "gst_fees_percent" }, update: { value: input.global.gstFeesPercent }, create: { key: "gst_fees_percent", value: input.global.gstFeesPercent } });
    }
    if (input.jinn) {
      const pre = TRACKING_MODE === "demo" ? "chat_demo_rate_" : "chat_rate_";
      for (const [key, value] of [["chat_enabled", input.jinn.enabled], ["chat_guest_access", input.jinn.guestAccess], [`${pre}per_min`, input.jinn.perMin], [`${pre}per_day`, input.jinn.perDay]] as const) {
        await tx.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
      }
      if (input.jinn.aiEnabled !== undefined) await tx.appSetting.upsert({ where: { key: "ai_enabled" }, update: { value: input.jinn.aiEnabled }, create: { key: "ai_enabled", value: input.jinn.aiEnabled } });
      if (input.jinn.aiDailyCapUsd !== undefined) await tx.appSetting.upsert({ where: { key: "ai_daily_cap_usd" }, update: { value: input.jinn.aiDailyCapUsd }, create: { key: "ai_daily_cap_usd", value: input.jinn.aiDailyCapUsd } });
    }
    if (input.store) await tx.darkStore.update({ where: { id: storeId }, data: { gstin: input.store.gstin ? input.store.gstin.trim().toUpperCase() : null, slotCapacity: input.store.slotCapacity, deliveryFeePaise: input.store.deliveryFeePaise, minOrderPaise: input.store.minOrderPaise, serviceRadiusKm: input.store.serviceRadiusKm } });
    for (const s of input.slots ?? []) await tx.slotTemplate.update({ where: { id: s.id }, data: { capacity: s.capacity, cutoffMinutes: s.cutoffMinutes, ...(s.active === undefined ? {} : { active: s.active }) } });
    if (input.newSlot) {
      const st = await tx.darkStore.findUniqueOrThrow({ where: { id: storeId }, select: { openTime: true, closeTime: true } });
      const existing = await tx.slotTemplate.findMany({ where: { darkStoreId: storeId }, select: { startTime: true, endTime: true } });
      const problem = newSlotProblem(input.newSlot, { open: st.openTime, close: st.closeTime }, existing.map((x) => ({ start: x.startTime, end: x.endTime })));
      if (problem) throw new AdminError(problem);
      await tx.slotTemplate.create({ data: { darkStoreId: storeId, startTime: input.newSlot.start, endTime: input.newSlot.end, cutoffMinutes: input.newSlot.cutoffMinutes, capacity: input.newSlot.capacity, active: true } });
    }
    if ((await tx.slotTemplate.count({ where: { darkStoreId: storeId, active: true } })) === 0) throw new AdminError("Keep at least one delivery slot active, or customers cannot choose a time.");

    // Bring today's and future slot instances up to the new limits. A global change reaches every store.
    // Few queries on purpose (each one is a round trip): read everything once, check in memory, then one update per limit value.
    const globalNow = input.global ? input.global.slotCapacity : before.global.slotCapacity;
    const stores = await tx.darkStore.findMany({ where: input.global ? {} : { id: storeId }, include: { slotTemplates: true } });
    const today = istToday();
    const templates = stores.flatMap((st) => st.slotTemplates.map((t) => ({ t, st, effective: resolveCapacity(t.capacity, st.slotCapacity, globalNow).value })));
    const instances = await tx.slotInstance.findMany({ where: { templateId: { in: templates.map((x) => x.t.id) }, date: { gte: today } }, orderBy: { date: "asc" } });
    for (const x of templates) {
      const tooFull = instances.find((i) => i.templateId === x.t.id && i.bookedCount > x.effective);
      if (tooFull) {
        const when = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(tooFull.date);
        throw new AdminError(`The ${slotLabel(x.t.startTime, x.t.endTime)} slot on ${when}${x.st.id === storeId ? "" : ` at ${x.st.name}`} already has ${tooFull.bookedCount} orders, so its limit cannot be lower than ${tooFull.bookedCount}. Nothing was changed.`, 409);
      }
    }
    const byValue = new Map<number, number[]>();
    for (const x of templates) byValue.set(x.effective, [...(byValue.get(x.effective) ?? []), x.t.id]);
    for (const [capacity, ids] of byValue) await tx.slotInstance.updateMany({ where: { templateId: { in: ids }, date: { gte: today } }, data: { capacity } });
    await audit(tx, actor.email, "SETTINGS_UPDATE", "DarkStore", storeId, before, input);
  }, { timeout: 30_000, maxWait: 10_000 });
  forgetStoreList();
  forgetGlobalSlotCapacity();
  forgetGstRates();
  forgetChatSettings();
  forgetAiBudget();
}
