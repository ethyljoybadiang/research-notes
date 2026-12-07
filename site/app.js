"use strict";
(() => {
  const app = document.getElementById("app");
  const STATUSES = ["to-read", "reading", "read", "cited"];
  const STATUS_LABEL = { "to-read": "To read", reading: "Reading", read: "Read", cited: "Cited" };
  const DOCS = ["synthesis/literature-review.md", "questions.md", "reading-log.md"];

  let data = { repo: "", branch: "main", papers: [] };
  const state = { q: "", status: "all", tags: new Set(), sort: "recent" };

  // ---------- helpers ----------
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // External links must be http(s); a relative path (e.g. a PDF kept in the repo) opens on GitHub.
  const safeUrl = u => {
    u = String(u || "").trim();
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z][\w+.-]*:/i.test(u)) return "#";
    return gh("blob", u.replace(/^\.?\//, "")) || u;
  };

  function repoInfo() {
    if (data.repo) return { repo: data.repo, branch: data.branch || "main" };
    // Fall back to the GitHub Pages address: <user>.github.io/<repo>/
    const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
    const seg = location.pathname.split("/").filter(Boolean)[0];
    if (m && seg) return { repo: `${m[1]}/${seg}`, branch: "main" };
    return null;
  }
  const gh = (kind, file) => {
    const r = repoInfo();
    return r ? `https://github.com/${r.repo}/${kind}/${r.branch}/${file}` : null;
  };

  function stripFrontMatter(text) {
    return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  }

  function resolvePath(base, rel) {
    const parts = base.split("/").slice(0, -1);
    for (const p of rel.split("/")) {
      if (p === "..") parts.pop();
      else if (p && p !== ".") parts.push(p);
    }
    return parts.join("/");
  }

  function renderMarkdown(text, file) {
    const html = marked.parse(text, { gfm: true });
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const root = tpl.content;
    root.querySelectorAll("script, iframe, object, embed").forEach(n => n.remove());
    root.querySelectorAll("*").forEach(el => {
      for (const a of [...el.attributes]) if (/^on/i.test(a.name)) el.removeAttribute(a.name);
    });
    root.querySelectorAll("table").forEach(t => {
      const w = document.createElement("div"); w.className = "table-wrap";
      t.replaceWith(w); w.appendChild(t);
    });
    root.querySelectorAll("a[href]").forEach(a => {
      const href = a.getAttribute("href");
      if (/^[a-z][\w+.-]*:/i.test(href) || href.startsWith("#")) {
        if (/^javascript:/i.test(href)) a.setAttribute("href", "#");
        else if (!href.startsWith("#")) { a.target = "_blank"; a.rel = "noopener"; }
        return;
      }
      const [pathPart, anchor] = href.split("#");
      const target = resolvePath(file, pathPart);
      const paper = target.match(/^papers\/([^/]+)\.md$/);
      if (paper) a.setAttribute("href", `#/paper/${encodeURIComponent(paper[1])}`);
      else if (DOCS.includes(target)) a.setAttribute("href", `#/doc/${target}`);
      else {
        const url = gh("blob", target);
        a.setAttribute("href", url ? url + (anchor ? `#${anchor}` : "") : target);
        a.target = "_blank"; a.rel = "noopener";
      }
    });
    return root;
  }

  async function fetchText(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.text();
  }

  const ratingDots = n => n
    ? `<span class="rating" title="Relevance ${n} of 5" aria-label="Relevance ${n} of 5">${[1,2,3,4,5].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`
    : "";
  const statusPill = s => `<span class="status ${esc(s)}">${esc(STATUS_LABEL[s] || s)}</span>`;
  const byline = p => {
    const venue = p.venue && p.year && String(p.venue).includes(String(p.year)) ? p.venue : [p.venue, p.year].filter(Boolean).join(" ");
    return [p.authors, venue].filter(Boolean).map(esc).join(" · ");
  };

  function setNav(id) {
    document.querySelectorAll("[data-nav]").forEach(a => {
      if (a.dataset.nav === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  // ---------- library ----------
  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = data.papers.filter(p => {
      if (state.status !== "all" && p.status !== state.status) return false;
      for (const t of state.tags) if (!p.tags.includes(t)) return false;
      if (!q) return true;
      return [p.title, p.authors, p.venue, p.year, p.key, p.summary, p.tags.join(" ")].join(" ").toLowerCase().includes(q);
    });
    const by = {
      recent: (a, b) => (b.date_read || b.updated || "").localeCompare(a.date_read || a.updated || ""),
      year: (a, b) => String(b.year).localeCompare(String(a.year)),
      rating: (a, b) => b.rating - a.rating,
      title: (a, b) => a.title.localeCompare(b.title),
    }[state.sort];
    return list.sort((a, b) => by(a, b) || a.title.localeCompare(b.title));
  }

  function renderLibrary() {
    setNav("library");
    document.title = "Research Notes";
    const counts = Object.fromEntries(STATUSES.map(s => [s, data.papers.filter(p => p.status === s).length]));
    const tagCounts = {};
    data.papers.forEach(p => p.tags.forEach(t => (tagCounts[t] = (tagCounts[t] || 0) + 1)));
    const tags = Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a] || a.localeCompare(b));
    const canAdd = !!repoInfo();

    app.innerHTML = `
      <div class="lib-head">
        <div>
          <h1>Library</h1>
          <p class="stats"><b>${data.papers.length}</b> paper${data.papers.length === 1 ? "" : "s"}${
            STATUSES.filter(s => counts[s]).map(s => ` · <b>${counts[s]}</b> ${STATUS_LABEL[s].toLowerCase()}`).join("")}</p>
        </div>
        ${canAdd ? `<button class="btn primary" id="add-btn" type="button">+ Add paper</button>` : ""}
      </div>
      <div class="controls">
        <div class="search-row">
          <input class="search" id="q" type="search" placeholder="Search titles, authors, tags, summaries…" aria-label="Search papers" value="${esc(state.q)}">
          <select id="sort" aria-label="Sort by">
            <option value="recent">Recently read</option>
            <option value="year">Newest year</option>
            <option value="rating">Highest rated</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <div class="seg" role="group" aria-label="Filter by status">
          <button class="chip" data-status="all" aria-pressed="${state.status === "all"}">All<span class="n">${data.papers.length}</span></button>
          ${STATUSES.map(s => `<button class="chip" data-status="${s}" aria-pressed="${state.status === s}">${STATUS_LABEL[s]}<span class="n">${counts[s]}</span></button>`).join("")}
        </div>
        ${tags.length ? `<div class="tags-row" role="group" aria-label="Filter by tag">
          <span class="label">Tags</span>
          ${tags.map(t => `<button class="chip" data-tag="${esc(t)}" aria-pressed="${state.tags.has(t)}">#${esc(t)}<span class="n">${tagCounts[t]}</span></button>`).join("")}
          <button class="clear" id="clear" ${state.tags.size || state.status !== "all" || state.q ? "" : "hidden"}>Clear filters</button>
        </div>` : ""}
      </div>
      <ul class="list" id="list"></ul>`;

    app.querySelector("#sort").value = state.sort;
    const draw = () => {
      const list = filtered();
      app.querySelector("#list").innerHTML = list.length ? list.map(p => `
        <li class="item"><a class="card" href="#/paper/${encodeURIComponent(p.key)}">
          <h2 class="title">${esc(p.title)}</h2>
          <div class="byline">${byline(p) || `<span class="muted">${esc(p.key)}</span>`}</div>
          ${p.summary ? `<p class="summary">${esc(p.summary)}</p>` : ""}
          ${p.tags.length ? `<div class="tags">${p.tags.map(t => `<span class="tag">#${esc(t)}</span>`).join("")}</div>` : ""}
          <div class="side">${statusPill(p.status)}${ratingDots(p.rating)}</div>
        </a></li>`).join("")
        : `<li class="empty">${data.papers.length ? "No papers match these filters." : "No papers yet. Add your first one with “+ Add paper”."}</li>`;
      const clear = app.querySelector("#clear");
      if (clear) clear.hidden = !(state.tags.size || state.status !== "all" || state.q);
    };
    draw();

    app.querySelector("#q").addEventListener("input", e => { state.q = e.target.value; draw(); });
    app.querySelector("#sort").addEventListener("change", e => { state.sort = e.target.value; draw(); });
    app.querySelectorAll("[data-status]").forEach(b => b.addEventListener("click", () => {
      state.status = b.dataset.status;
      app.querySelectorAll("[data-status]").forEach(x => x.setAttribute("aria-pressed", x === b));
      draw();
    }));
    app.querySelectorAll("[data-tag]").forEach(b => b.addEventListener("click", () => {
      const t = b.dataset.tag;
      state.tags.has(t) ? state.tags.delete(t) : state.tags.add(t);
      b.setAttribute("aria-pressed", state.tags.has(t));
      draw();
    }));
    app.querySelector("#clear")?.addEventListener("click", () => {
      state.q = ""; state.status = "all"; state.tags.clear(); renderLibrary();
    });
    app.querySelector("#add-btn")?.addEventListener("click", openAddDialog);
  }

  // ---------- paper ----------
  async function renderPaper(key) {
    setNav("");
    const p = data.papers.find(x => x.key === key);
    if (!p) { app.innerHTML = `<a class="back" href="#/">← Library</a><p>No note called <code>${esc(key)}</code>.</p>`; return; }
    document.title = `${p.title} · Research Notes`;
    app.innerHTML = `<a class="back" href="#/">← Library</a><p class="muted">Loading note…</p>`;
    let body;
    try { body = stripFrontMatter(await fetchText(p.file)); }
    catch { app.innerHTML = `<a class="back" href="#/">← Library</a><p>Couldn't load <code>${esc(p.file)}</code>.</p>`; return; }
    // The note's own "# Title" heading duplicates the page header.
    body = body.replace(/^\s*#\s+.+\r?\n/, "");

    const doi = p.doi ? (/^https?:/i.test(p.doi) ? p.doi : `https://doi.org/${p.doi}`) : "";
    const edit = gh("edit", p.file);
    app.innerHTML = `
      <a class="back" href="#/">← Library</a>
      <article>
        <header class="paper-head">
          <h1>${esc(p.title)}</h1>
          ${byline(p) ? `<p class="byline">${byline(p)}</p>` : ""}
          <div class="meta">
            ${statusPill(p.status)}
            ${p.rating ? `<span><span class="k">Relevance</span>${ratingDots(p.rating)}</span>` : ""}
            ${p.date_read ? `<span><span class="k">Read</span>${esc(p.date_read)}</span>` : ""}
            <span><span class="k">Key</span><code>${esc(p.key)}</code></span>
            ${p.tags.map(t => `<a class="tag btnlike" href="#/tag/${encodeURIComponent(t)}">#${esc(t)}</a>`).join("")}
          </div>
          <div class="links">
            ${edit ? `<a class="btn primary" href="${esc(edit)}" target="_blank" rel="noopener">Edit on GitHub</a>` : ""}
            ${p.url ? `<a class="btn" href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">Paper ↗</a>` : ""}
            ${doi ? `<a class="btn" href="${esc(safeUrl(doi))}" target="_blank" rel="noopener">DOI ↗</a>` : ""}
            ${p.pdf ? `<a class="btn" href="${esc(safeUrl(p.pdf))}" target="_blank" rel="noopener">PDF ↗</a>` : ""}
          </div>
        </header>
        <div class="md" id="body"></div>
      </article>`;
    app.querySelector("#body").appendChild(renderMarkdown(body, p.file));
    window.scrollTo(0, 0);
  }

  // ---------- docs ----------
  async function renderDoc(file) {
    setNav(file);
    if (!DOCS.includes(file)) { app.innerHTML = `<p>Unknown page.</p>`; return; }
    app.innerHTML = `<p class="muted">Loading…</p>`;
    let text;
    try { text = await fetchText(file); }
    catch { app.innerHTML = `<p>Couldn't load <code>${esc(file)}</code>.</p>`; return; }
    const edit = gh("edit", file);
    app.innerHTML = `${edit ? `<div class="doc-tools"><a class="btn" href="${esc(edit)}" target="_blank" rel="noopener">Edit on GitHub</a></div>` : ""}<div class="md" id="body"></div>`;
    app.querySelector("#body").appendChild(renderMarkdown(stripFrontMatter(text), file));
    const h1 = app.querySelector(".md h1");
    document.title = `${h1 ? h1.textContent : file} · Research Notes`;
    window.scrollTo(0, 0);
  }

  // ---------- add paper ----------
  const dialog = document.getElementById("new-dialog");
  const form = document.getElementById("new-form");
  const keyHint = document.getElementById("key-hint");
  let keyTouched = false;
  const STOP = new Set(["a", "an", "the", "on", "of", "for", "in", "to", "and", "with", "via", "towards", "toward", "is", "are"]);

  function suggestKey() {
    const author = (form.author.value || "").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
    const year = (form.year.value || "").replace(/\D/g, "");
    const word = (form.title.value || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/).find(w => w && !STOP.has(w)) || "";
    return author + year + word;
  }
  function checkKey() {
    const k = form.key.value.trim();
    const taken = data.papers.some(p => p.key === k);
    form.key.setCustomValidity(taken ? "A note with this key already exists." : "");
    keyHint.textContent = taken ? "A note with this key already exists." : (k ? `Creates papers/${k}.md` : "");
  }
  form.addEventListener("input", e => {
    if (e.target.name === "key") keyTouched = true;
    else if (!keyTouched) form.key.value = suggestKey();
    checkKey();
  });
  document.getElementById("new-cancel").addEventListener("click", () => dialog.close());

  function openAddDialog() {
    form.reset(); keyTouched = false; keyHint.textContent = "";
    dialog.showModal();
    form.title.focus();
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const key = form.key.value.trim();
    const title = form.title.value.trim();
    const year = form.year.value.trim();
    let tpl;
    try { tpl = await fetchText("templates/paper-note.md"); }
    catch { tpl = `---\nkey: {{KEY}}\ntitle: "{{TITLE}}"\nyear:\nstatus: reading\ndate_read: {{DATE}}\ntags: []\n---\n\n# {{TITLE}}\n`; }
    const today = new Date().toISOString().slice(0, 10);
    let note = tpl
      .replace('title: "{{TITLE}}"', `title: "${title.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)
      .replaceAll("{{KEY}}", key).replaceAll("{{TITLE}}", title).replaceAll("{{DATE}}", today);
    if (year) note = note.replace(/^year:.*$/m, `year: ${year}`);
    const author = form.author.value.trim();
    if (author) note = note.replace(/^authors:.*$/m, `authors: ${author}`);
    const r = repoInfo();
    const url = `https://github.com/${r.repo}/new/${r.branch}/papers?filename=${encodeURIComponent(key + ".md")}&value=${encodeURIComponent(note)}`;
    dialog.close();
    window.open(url, "_blank", "noopener");
  });

  // ---------- routing ----------
  function route() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    if (h.startsWith("paper/")) return renderPaper(h.slice(6));
    if (h.startsWith("doc/")) return renderDoc(h.slice(4));
    if (h.startsWith("tag/")) {
      state.tags = new Set([h.slice(4)]); state.status = "all"; state.q = "";
      history.replaceState(null, "", "#/");
    }
    renderLibrary();
  }

  async function init() {
    try {
      const res = await fetch("data/index.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch {
      app.innerHTML = `<p>Couldn't load <code>data/index.json</code>. Run <code>node scripts/build-site.mjs</code> and serve the <code>_site/</code> folder.</p>`;
      return;
    }
    const r = repoInfo();
    if (r) { const l = document.getElementById("repo-link"); l.href = `https://github.com/${r.repo}`; l.hidden = false; }
    window.addEventListener("hashchange", route);
    route();
  }
  init();
})();
