# CV Repo

Single-page CV rendered from `data.json`. Two layouts are available and can be
switched live from the toolbar:

- **Sidebar (current)** — the original two-column CV.
- **ATS Single Column** — a Jake's-Resume-style layout tuned for backend, cloud
  and DevOps roles (single column, real text, no tables or icon glyphs).

## Run

```bash
make serve        # Vite on http://localhost:8083
make open         # open the ATS view in the browser
```

The toolbar at the top of the page switches:

| Select | Values | Notes |
| --- | --- | --- |
| Layout | Sidebar / ATS Single Column | ATS flows into as many sheets as needed; aim for one |
| Style | Classic Serif / Modern Sans / Compact | Typography and density of the ATS layout (disabled in Sidebar) |
| Page | A4 / US Letter | ATS layout only; sidebar stays A4 |

The selection is kept in `localStorage` and mirrored into the URL, for example:

```
http://localhost:8083/?layout=jakes&style=modern&page=a4
```

Profile tabs still control the content and are stored in the URL hash
(`#backend-cloud`).

## Export to PDF

1. Open the ATS view (`make open`).
2. Press **Print / Save PDF** (or `Ctrl+P`).
3. Destination: **Save as PDF**, margins **None** (page margins come from CSS),
   background graphics **on**.
4. Confirm the preview matches the sheets shown on screen.

The ATS view flows content into physical-looking sheets: entries and bullets are
never cut in half, and a section that continues on the next sheet repeats its
heading. The badge in the bottom-right corner reports
`1 page · 78% used`, `2 pages · 41% used on page 2`, or
`Overflow: Npx past one page` in red if a single block cannot fit a sheet.
Shrink content or pick the **Compact** style to get back to one page.

## Content

All content lives in `data.json`:

- `summary` — two-line profile summary (per profile under `profiles`).
- `education[].coursework` — full list of course names for that education entry.
- `profiles.<key>.coursework` — per-profile selection, keyed by education index.
  For example `"coursework": { "0": [1, 2, 5] }` shows the 2nd, 3rd and 6th
  courses of the first education entry. Omit a key to show the full list.
- `projects` — shared project list; each profile picks indexes via `projects`.
  The current entries are placeholder projects, so `settings.show_projects` is
  `false` and the ATS section is hidden. Set it to `true` after filling in real
  projects.
- `programming` + `tech_skills` — compact skill list used by the ATS layout under
  the summary (`name` + `years`, rendered as `Java 13y · Linux 13y`).
- `contacts` — the ATS contact bar uses `email`, `linkedin`, `github` and
  `location`; phone entries whose value contains "shared" are skipped.
- `footer` — optional legal/privacy disclaimer shown across both layouts (defaults
  to the European Parliament GDPR 679/2016 authorization statement). Can also be
  overridden per profile.

The ATS layout maps the existing fields automatically: `experiences[].position`
becomes the role, `points` become bullets, and `skills` becomes a technology
line. Certifications are not shown there, keeping the CV to the requested five
sections (aim for one page; the preview paginates cleanly when it does not fit).

Placeholders to review before sending the CV:

- the GitHub handle in `contacts` (`github.com/kevin-arfelli`),
- project bullets, especially any claims without a concrete metric.

## Checks

```bash
make check        # JSON validity + JS syntax
make clean        # remove exported PDFs
```

`style2/` contains the standalone Jake-style prototype used as the visual
reference. The app does not load files from it at runtime.


## Reference
- [Jakes ATS compatible layout](https://github.com/jakegut)
