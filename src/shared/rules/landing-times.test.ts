import assert from "node:assert/strict";
import test from "node:test";
import { landing } from "../../../prisma/seed-data";
import { DEFAULT_LANDING, USUAL_LANDING, usualLandingClock } from "./landing-times";

test("every seeded product has the same usual landing time here as in the seed", () => {
  for (const [slug, v] of Object.entries(landing)) assert.equal(USUAL_LANDING[slug], v.landed, slug);
  assert.equal(Object.keys(USUAL_LANDING).length, Object.keys(landing).length);
});

test("the usual landing times are not all the same, and a new product gets the default", () => {
  assert.ok(new Set(Object.values(USUAL_LANDING)).size > 3);
  assert.equal(usualLandingClock("a-new-product"), DEFAULT_LANDING);
  assert.match(usualLandingClock("seer-fish"), /^\d\d:\d\d$/);
});

test("a product's own landing time wins; the table and the default are only fallbacks", async () => {
  const { landingClockFor, landingTimeProblem } = await import("./landing-times");
  assert.equal(landingClockFor({ slug: "seer-fish", usualLandingTime: "07:15" }), "07:15");
  assert.equal(landingClockFor({ slug: "seer-fish", usualLandingTime: null }), USUAL_LANDING["seer-fish"]);
  assert.equal(landingClockFor({ slug: "a-new-product" }), DEFAULT_LANDING);
  for (const ok of ["00:00", "06:15", "23:59"]) assert.equal(landingTimeProblem(ok), null, ok);
  for (const bad of ["", "6:15", "24:00", "12:60", "ab:cd", "06:15:00"]) assert.notEqual(landingTimeProblem(bad), null, bad);
});
