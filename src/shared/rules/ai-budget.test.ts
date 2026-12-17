import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DAILY_CAP_USD, aiGate, costMicroUsd, pauseMinutesFor } from "@/shared/rules/ai-budget";

test("costs follow the Haiku 5.5 price list", () => {
  assert.equal(costMicroUsd({ input: 1_000_000, output: 0 }), 100_000); // $0.10
  assert.equal(costMicroUsd({ input: 0, output: 1_000_000 }), 500_000); // $0.50
  assert.equal(costMicroUsd({ input: 8000, output: 300, cacheRead: 0 }), 950); // an 8k-token Jinn turn is about a tenth of a cent
  assert.equal(costMicroUsd({ input: 0, output: 0 }), 0);
  assert.ok(costMicroUsd({ input: 1, output: 0 }) >= 1);
});

test("cached input tokens are ten times cheaper than fresh ones", () => {
  assert.equal(costMicroUsd({ input: 0, output: 0, cacheRead: 1_000_000 }), 10_000);
});

test("the gate stops AI calls when switched off, paused or over the daily cap", () => {
  const base = { enabled: true, spentTodayMicroUsd: 0, capUsd: DEFAULT_DAILY_CAP_USD, pausedUntilMs: 0, nowMs: 1000 };
  assert.deepEqual(aiGate(base), { ok: true });
  assert.deepEqual(aiGate({ ...base, enabled: false }), { ok: false, reason: "switched_off" });
  assert.deepEqual(aiGate({ ...base, pausedUntilMs: 5000 }), { ok: false, reason: "paused" });
  assert.deepEqual(aiGate({ ...base, spentTodayMicroUsd: 999_999 }), { ok: true });
  assert.deepEqual(aiGate({ ...base, spentTodayMicroUsd: 1_000_000 }), { ok: false, reason: "daily_cap" });
  assert.deepEqual(aiGate({ ...base, pausedUntilMs: 500 }), { ok: true }); // the pause has ended
});

test("an empty credit balance or a bad key pauses the AI, a one-off failure does not", () => {
  assert.ok(pauseMinutesFor({ status: 400, message: "Your credit balance is too low to access the Anthropic API." }) > 0);
  assert.ok(pauseMinutesFor({ status: 401 }) > 0);
  assert.equal(pauseMinutesFor({ status: 500, message: "internal error" }), 0);
  assert.equal(pauseMinutesFor({ status: 429, message: "rate limited" }), 0);
});
