// Contrast gate for themes (D-068). Run: npm run themes:check. Exits with an error if any theme fails.
import { THEMES, checkTheme } from "../src/shared/themes";

let failed = 0;
for (const theme of Object.values(THEMES)) {
  console.log(`\n${theme.name} (${theme.id})`);
  for (const c of checkTheme(theme)) {
    if (!c.ok) failed++;
    console.log(`  ${c.ok ? "PASS" : "FAIL"} ${c.ratio.toFixed(1).padStart(5)}  needs ${c.required}  ${c.label}`);
  }
}
if (failed) {
  console.error(`\n${failed} contrast check(s) failed.`);
  process.exit(1);
}
console.log("\nAll themes pass.");
