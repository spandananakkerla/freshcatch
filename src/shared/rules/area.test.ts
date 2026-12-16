import assert from "node:assert/strict";
import test from "node:test";
import { addressInArea } from "./area";

test("within the radius is served, whatever the city name says", () => {
  assert.equal(addressInArea({ distanceKm: 12, addressCity: "Medchal", storeCity: "Hyderabad", radiusKm: 50 }), true);
});

test("farther than the radius is served only when the city is the store's city", () => {
  assert.equal(addressInArea({ distanceKm: 70, addressCity: "Rohtak", storeCity: "Delhi", radiusKm: 60 }), false);
  assert.equal(addressInArea({ distanceKm: 70, addressCity: "Delhi", storeCity: "Delhi", radiusKm: 60 }), true);
});

test("falls back to the city name, ignoring case and spacing", () => {
  assert.equal(addressInArea({ distanceKm: null, addressCity: "  delhi ", storeCity: "Delhi", radiusKm: 25 }), true);
  assert.equal(addressInArea({ distanceKm: null, addressCity: "Rohtak", storeCity: "Delhi", radiusKm: 25 }), false);
});
