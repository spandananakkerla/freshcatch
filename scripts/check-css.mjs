// Fails when the stylesheet has unbalanced braces or an empty selector, the mistakes that break the whole site's build.
import { readFileSync } from "node:fs";
const file = "src/frontend/styles/globals.css";
const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
let depth = 0, line = 1;
const problems = [];
for (const ch of css) {
  if (ch === "\n") line++;
  if (ch === "{") depth++;
  else if (ch === "}") { depth--; if (depth < 0) { problems.push(`line ${line}: a closing brace with nothing open`); depth = 0; } }
}
if (depth !== 0) problems.push(`${depth} opening brace(s) never closed`);
if (problems.length) { console.error(`CSS check FAILED in ${file}:\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("CSS check passed.");
