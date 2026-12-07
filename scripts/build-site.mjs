#!/usr/bin/env node
// Builds the static browsing site into _site/.
// Copies site/ plus the Markdown notes, and writes _site/data/index.json
// with each paper's front matter so the page can list and filter them.
// No dependencies: run with `node scripts/build-site.mjs`.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "_site");

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "data"), { recursive: true });
cpSync(join(root, "site"), out, { recursive: true });
for (const p of ["papers", "synthesis", "templates", "questions.md", "reading-log.md", "references.bib"]) {
  if (existsSync(join(root, p))) cpSync(join(root, p), join(out, p), { recursive: true });
}
writeFileSync(join(out, ".nojekyll"), "");

function stripComment(v) {
  // Remove a trailing " # comment" that is not inside quotes.
  let q = null;
  for (let i = 0; i < v.length; i++) {
    const c = v[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === "#" && (i === 0 || /\s/.test(v[i - 1]))) return v.slice(0, i).trim();
  }
  return v.trim();
}

function unquote(v) {
  if (/^".*"$/.test(v)) return v.slice(1, -1).replace(/\\(["\\])/g, "$1");
  if (/^'.*'$/.test(v)) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

export function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  let listKey = null;
  for (const raw of m[1].split(/\r?\n/)) {
    const item = raw.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { meta[listKey].push(unquote(stripComment(item[1]))); continue; }
    const kv = raw.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const [, key, rest] = kv;
    const v = stripComment(rest);
    listKey = null;
    if (v === "") { meta[key] = []; listKey = key; continue; }
    if (v.startsWith("[") && v.endsWith("]")) {
      meta[key] = v.slice(1, -1).split(",").map(s => unquote(s.trim())).filter(Boolean);
    } else meta[key] = unquote(v);
  }
  // Empty keys that never got list items are plain empty strings.
  for (const [k, v] of Object.entries(meta)) if (Array.isArray(v) && v.length === 0 && k !== "tags") meta[k] = "";
  return { meta, body: text.slice(m[0].length) };
}

function oneLine(body) {
  const s = body.match(/\*\*One-line summary:\*\*\s*(.+)/);
  if (!s) return "";
  const t = s[1].trim();
  return /^_.*_$/.test(t) ? "" : t; // template placeholder is in italics
}

function lastChanged(file) {
  try {
    return execSync(`git log -1 --format=%cs -- "${file}"`, { cwd: root, stdio: ["ignore", "pipe", "ignore"] })
      .toString().trim();
  } catch { return ""; }
}

const papersDir = join(root, "papers");
const papers = existsSync(papersDir)
  ? readdirSync(papersDir).filter(f => f.endsWith(".md") && !f.startsWith("_")).sort().map(f => {
      const text = readFileSync(join(papersDir, f), "utf8");
      const { meta, body } = parseFrontMatter(text);
      const key = f.replace(/\.md$/, "");
      const tags = Array.isArray(meta.tags) ? meta.tags : (meta.tags ? String(meta.tags).split(/[,\s]+/).filter(Boolean) : []);
      return {
        key,
        file: `papers/${f}`,
        title: meta.title || key,
        authors: Array.isArray(meta.authors) ? meta.authors.join(", ") : (meta.authors || ""),
        year: meta.year || "",
        venue: meta.venue || "",
        doi: meta.doi || "",
        url: meta.url || "",
        pdf: meta.pdf || "",
        status: (meta.status || "to-read").toLowerCase(),
        rating: Number(meta.rating) || 0,
        date_read: meta.date_read || "",
        tags: tags.map(t => String(t).replace(/^#/, "").toLowerCase()),
        summary: oneLine(body),
        updated: lastChanged(`papers/${f}`),
      };
    })
  : [];

const repo = process.env.GITHUB_REPOSITORY || "";
const branch = process.env.GITHUB_REF_NAME || "main";
writeFileSync(join(out, "data", "index.json"),
  JSON.stringify({ repo, branch, built: new Date().toISOString(), papers }, null, 2));
console.log(`Built _site/ with ${papers.length} paper(s).`);
