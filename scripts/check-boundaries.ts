// Enforces the folder rules (D-072). Run: npm run check:boundaries. Exits with an error on any violation.
//
//   src/frontend  UI only. No database, no server-only code, no imports from src/backend or src/app.
//   src/backend   Server logic. No UI: no .tsx files, no src/frontend, no react-dom, no next/link or next/image.
//   src/shared    Pure types, labels and rules used by both sides. Imports nothing from either side, no React, no Next.
//   src/app       Route layer: may import everything and is the only place that joins the sides.
import fs from "node:fs";
import path from "node:path";

type Layer = "frontend" | "backend" | "shared";
const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");

// Prefixes (or exact names) a layer must not import.
const FORBIDDEN: Record<Layer, { why: string; test: (spec: string) => boolean }[]> = {
  frontend: [
    { why: "the frontend must not import the backend", test: (s) => s.startsWith("@/backend") },
    { why: "the frontend must not touch the database client", test: (s) => s.startsWith("@/generated") || s.startsWith("@prisma/") || s === "prisma" || s === "pg" },
    { why: "the frontend must not import the route layer", test: (s) => s.startsWith("@/app") },
    { why: "server-only package in the frontend", test: (s) => s === "bcryptjs" || s === "zod" || s === "next/headers" || s === "next/server" || s === "next-auth" || s === "next-auth/next" || s.startsWith("next-auth/providers") || s === "next-auth/jwt" },
  ],
  backend: [
    { why: "the backend must not import the frontend", test: (s) => s.startsWith("@/frontend") },
    { why: "the backend must not import the route layer", test: (s) => s.startsWith("@/app") },
    { why: "UI package in the backend", test: (s) => s === "react-dom" || s.startsWith("react-dom/") || s === "next/link" || s === "next/image" || s.startsWith("next/font") || s === "next-auth/react" },
  ],
  shared: [
    { why: "shared code must not import the frontend", test: (s) => s.startsWith("@/frontend") },
    { why: "shared code must not import the backend", test: (s) => s.startsWith("@/backend") },
    { why: "shared code must not import the route layer", test: (s) => s.startsWith("@/app") },
    { why: "shared code must stay pure (no database)", test: (s) => s.startsWith("@/generated") || s.startsWith("@prisma/") || s === "prisma" || s === "pg" },
    { why: "shared code must stay pure (no React, Next or server packages)", test: (s) => s === "react" || s.startsWith("react/") || s === "react-dom" || s === "next" || s.startsWith("next/") || s.startsWith("next-auth") || s === "zod" || s === "bcryptjs" },
  ],
};

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

const layerOf = (file: string): Layer | null => {
  const rel = path.relative(srcDir, file).split(path.sep)[0];
  return rel === "frontend" || rel === "backend" || rel === "shared" ? rel : null;
};

/** Resolve a relative import to its layer-style alias so relative paths cannot be used to dodge the rules. */
function normalise(file: string, spec: string): string {
  if (!spec.startsWith(".")) return spec;
  const abs = path.resolve(path.dirname(file), spec);
  const rel = path.relative(srcDir, abs).split(path.sep).join("/");
  return rel.startsWith("..") ? spec : "@/" + rel;
}

const problems: string[] = [];
let checked = 0;
for (const file of walk(srcDir)) {
  const layer = layerOf(file);
  if (!layer) continue;
  checked++;
  const rel = path.relative(root, file).split(path.sep).join("/");
  if (layer === "backend" && file.endsWith(".tsx")) problems.push(`${rel}: the backend must not contain .tsx (UI) files`);
  const code = fs.readFileSync(file, "utf8");
  const re = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    const spec = normalise(file, m[1]);
    for (const rule of FORBIDDEN[layer]) if (rule.test(spec)) problems.push(`${rel}: imports "${m[1]}" - ${rule.why}`);
  }
}

if (problems.length) {
  console.error(`Boundary check FAILED (${problems.length}):\n` + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}
console.log(`Boundary check passed: ${checked} files in src/frontend, src/backend and src/shared respect the rules.`);
