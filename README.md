# Research Notes

A plain-Markdown system for reading, annotating and synthesizing academic papers.
Everything renders on GitHub, works offline in any editor, and stays searchable with `grep`.

## Layout

| Path | What goes there |
|------|-----------------|
| [`reading-log.md`](reading-log.md) | One row per paper: status, date, rating, link to its note |
| [`papers/`](papers/) | One note per paper, made from the template |
| [`templates/paper-note.md`](templates/paper-note.md) | The per-paper note template |
| [`synthesis/literature-review.md`](synthesis/literature-review.md) | Themes, comparison matrix and gaps across papers |
| [`questions.md`](questions.md) | Open questions, ideas and possible experiments |
| [`references.bib`](references.bib) | BibTeX entries for every paper you cite |
| [`scripts/new-paper.sh`](scripts/new-paper.sh) | Creates a note and adds it to the reading log |
| [`site/`](site/), [`scripts/build-site.mjs`](scripts/build-site.mjs) | The browsable website and its build script |

## Website

Your notes are published as a browsable site at **https://ethyljoybadiang.github.io/research-notes/**:
a searchable library you can filter by status and tag, a page per paper, and the literature
review and questions pages. Every page has an **Edit on GitHub** button, and **+ Add paper**
opens GitHub's editor with a new note already filled in from the template.

The site is static and rebuilds by itself (about a minute) whenever you push to `main`, via
[`.github/workflows/pages.yml`](.github/workflows/pages.yml). The site's code lives in [`site/`](site/).

**One-time setup:** repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Preview locally:
```bash
node scripts/build-site.mjs && python3 -m http.server -d _site 8000
```
then open http://localhost:8000.

## Workflow

1. **Queue it.** Open an issue with the *Paper to read* template, or add a row to `reading-log.md` with status `to-read`.
2. **Create the note.**
   ```bash
   ./scripts/new-paper.sh vaswani2017attention "Attention Is All You Need"
   ```
   This makes `papers/vaswani2017attention.md` and appends a row to the reading log.
3. **Read and fill it in.** Start with the summary and key findings; add quotes with page numbers.
4. **Cite it.** Paste the BibTeX into `references.bib` under the same key.
5. **Synthesize.** Every few papers, update the matrix and themes in `synthesis/literature-review.md`.

## Conventions

- **Note filename = citation key**: `firstauthorYEARfirstword` (e.g. `he2016deep`).
- **Status**: `to-read` → `reading` → `read` → `cited`.
- **Rating**: 1–5 for relevance to *your* research, not quality.
- **Tags**: lowercase, hyphenated (`#object-detection`, `#dataset`). Find all notes on a tag:
  ```bash
  grep -l "#object-detection" papers/*.md
  ```
- **Link between notes** with relative links: `[He et al. 2016](he2016deep.md)`.
- Mark your own thinking with **💡** so it stands apart from what the paper says.
