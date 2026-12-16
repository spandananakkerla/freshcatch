import assert from "node:assert/strict";
import test from "node:test";
import { matchCity } from "./city-match";

const cities = ["Hyderabad", "Bengaluru", "Pune", "Delhi", "Kolkata", "Mumbai", "Chennai", "Ahmedabad"];

test("exact names and old names", () => {
  assert.equal(matchCity("pune", cities), "Pune");
  assert.equal(matchCity("Bombay", cities), "Mumbai");
  assert.equal(matchCity("New Delhi", cities), "Delhi");
});

test("common misspellings", () => {
  assert.equal(matchCity("Banglore", cities), "Bengaluru");
  assert.equal(matchCity("Bangalore", cities), "Bengaluru");
  assert.equal(matchCity("Hydrabad", cities), "Hyderabad");
  assert.equal(matchCity("Ahemdabad", cities), "Ahmedabad");
});

test("other places are left to the map service", () => {
  assert.equal(matchCity("Rohtak", cities), null);
  assert.equal(matchCity("Jaipur", cities), null);
  assert.equal(matchCity("560001", cities), null);
  assert.equal(matchCity("ab", cities), null);
});
