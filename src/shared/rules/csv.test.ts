import assert from "node:assert/strict";
import test from "node:test";
import { csvCell, toCsv } from "./csv";

test("plain cells stay plain and numbers are written as they are", () => {
  assert.equal(csvCell("Rohu"), "Rohu");
  assert.equal(csvCell(12.5), "12.5");
  assert.equal(csvCell(null), "");
});

test("commas, quotes and new lines are quoted", () => {
  assert.equal(csvCell("Tiger, large"), '"Tiger, large"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell("a\nb"), '"a\nb"');
});

test("a cell that looks like a formula is defused", () => {
  assert.equal(csvCell("=SUM(A1:A9)"), "'=SUM(A1:A9)");
  assert.equal(csvCell("+91 98765"), "'+91 98765");
  assert.equal(csvCell("@cmd"), "'@cmd");
  assert.equal(csvCell("-5 kg"), "'-5 kg");
  assert.equal(csvCell(-5), "-5", "a real negative number is left alone");
});

test("a table has a header, rows and Windows line ends", () => {
  const out = toCsv(["Product", "Kg"], [["Rohu", 1.5], ["Pomfret", 2]]);
  assert.equal(out, "﻿Product,Kg\r\nRohu,1.5\r\nPomfret,2\r\n");
});
