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
