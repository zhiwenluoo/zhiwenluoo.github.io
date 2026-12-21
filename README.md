# zhiwenluoo.github.io

Personal academic website of Zhiwen Luo (罗智文), Assistant Professor, Department of Computer Science,
Beijing Normal-Hong Kong Baptist University (BNBU). Live at <https://zhiwenluoo.github.io>.

GitHub Pages builds the site automatically with Jekyll on every push to the default branch.
There is no build step of your own: edit a file, commit, push, and the site updates within a minute or two.

## How the site is organised

| Page | URL | Made from |
|---|---|---|
| Home | `/` | `_layouts/home.html` (the page file `_pages/about.md` only sets the layout) |
| Publications | `/publications/` | `_pages/publications.html` |
| Group (and how to join) | `/group/` | `_pages/group.html` |
| Teaching | `/teaching/` | `_pages/teaching.html` |
| Bio | `/bio/` | `_pages/bio.html` |

Almost all text lives in plain data files in `_data/`. You normally only edit these:

| File | What it holds |
|---|---|
| `_data/profile.yml` | name, title, affiliation, email, profile links, home-page bio, third-person bio, openings |
| `_data/publications.yml` | all papers, newest first |
| `_data/news.yml` | news items, newest first |
| `_data/topics.yml` | the four research themes on the home page |
| `_data/group.yml` | one-line group intro, "Join us" text (English and Chinese), members (hidden while empty) |
| `_data/teaching.yml` | courses |
| `_data/cv.yml` | appointments, education, awards, service and industry roles shown on the Bio page |
| `_data/image_sizes.yml` | pixel size of each image, so pages do not jump while images load |
| `_data/navigation.yml` | the top menu |

Fields ending in `_md` accept Markdown (`**bold**`, `[link](https://…)`, lists). Other fields are plain text.
The look is in `assets/css/site.css`; small interactive features are in `assets/js/site.js`.
Paper figures are in `images/papers/`.

## Common updates

### Add a paper

Add an entry at the top of `_data/publications.yml`:

```yaml
- id: iclr27-example                  # any unique short name
  title: "Paper Title"
  authors: ["Zhiwen Luo", "A. Author†", "B. Author"]   # † = equal contribution
  year: 2027
  venue_short: "ICLR 2027"            # the badge
  venue: "International Conference on Learning Representations (ICLR)"
  type: conference                    # conference or journal
  note: "Acceptance rate: 30%"        # optional
  award: ""                           # optional, e.g. "Best Paper Award"
  featured: false
  links: { paper: "https://doi.org/…", code: "https://github.com/…", arxiv: "", project: "" }
```

Empty links are not shown. Your own name is bolded automatically when it contains "Zhiwen Luo".

To show the paper on the home page, set `featured: true` and add:

```yaml
  image: "/images/papers/iclr27.webp"
  image_alt: "One sentence describing the model diagram."
  summary: "One short line (about 10 words)."
```

Put the figure in `images/papers/` (WebP, about 1400 px wide). Optionally also save an 800 px wide copy
as `iclr27-800.webp`: phones will use it. The Publications page itself shows no figures. Add the full-size image's pixel size to
`_data/image_sizes.yml`:

```yaml
"/images/papers/iclr27.webp": {w: 1400, h: 600}
```

The newest featured paper is shown large; the rest appear as a two-column grid.

### Add a news item

Add at the top of `_data/news.yml`:

```yaml
- { date: "2027-01", kind: paper, text_md: "One paper accepted at **ICLR 2027**." }
```

Keep each item to one short line.

Items from the last 90 days get a small "New" label automatically. Add `pinned: true` to one item to keep
it above the news list.

### Open or close recruiting

In `_data/profile.yml` under `openings`:

```yaml
openings:
  status: open           # open or closed
  updated: ""            # optional, e.g. "2027-03" shows "Updated Mar 2027"
  pill: "Recruiting PhD students & RAs for 2028"                        # short label in the home page header
  headline: "I am recruiting PhD students and research assistants (RAs) for 2028."
  text_md: |
    Email me your CV and transcripts.
```

Also update the two sentences under `join` in `_data/group.yml` (English and Chinese).

The Group page also shows the BNBU PhD programme facts (requirements, study length, links) from
`phd_programme` in `_data/group.yml`. These come from the Graduate School website and can change each
admission cycle, so check the programme page linked there once a year.

With `status: closed` the home page and the Group page say "Not recruiting at the moment" instead.
You can change that wording with `closed_headline:` and `closed_text_md:`.
The text on the Group page (`join.text_md`) and its Chinese version (`join_zh_md`) are in `_data/group.yml`.

### Add a student

In `_data/group.yml` under `members` → `current` (replace `current: []` with a list). The Members section appears on the Group page as soon as the list has someone in it:

```yaml
    - { name: "Student Name", degree: "PhD student", institution: "BNBU", period: "2027–present", role: "", photo: "" }
```

`photo` is optional (for example `"/images/people/name.jpg"`, a square image); without it the initials are shown.
When a student graduates, move the entry to `alumni` and add `now: "Company or university"`.

### Add a course

In `_data/teaching.yml` under `current`:

```yaml
  - { code: "DS4023", title: "Machine Learning", term: "Spring 2027", institution: "BNBU", url: "" }
```

Courses are grouped by term, newest term first. `url` is optional (a course page or syllabus).

### Visitor map (optional)

The home page footer can show a small world map of visitor locations from MapMyVisitors.

1. Go to <https://mapmyvisitors.com>, choose "Create Widget", enter `https://zhiwenluoo.github.io`,
   and pick the flat **Map** style.
2. From the embed code, copy the value after `d=` into `_config.yml`:

   ```yaml
   visitor_map:
     provider: mapmyvisitors
     id: "the-d-value"
     color: "ffffff"
     image_url: ""
     link: ""            # optional: your public stats page
   ```
3. Push, then check from a mainland network (without a VPN) that the map appears after a few seconds.
   If it never loads, set `id: ""` again to turn it off. The page works the same either way.

## Google Scholar statistics

The home page and the Publications page show citations, h-index and i10-index from Google Scholar.
The numbers come from `_data/scholar.json`, so visitors never contact Google (this matters in mainland China).

- `.github/workflows/google_scholar_crawler.yaml` runs every Monday. It calls `google_scholar_crawler/main.py`,
  which asks Google Scholar only for the profile summary and commits `_data/scholar.json` when a number changed.
- To run it now: GitHub repository, **Actions** tab, **Google Scholar stats**, **Run workflow**.
  The file was filled in by hand on 2026-12-20 (135 citations, h-index 7, i10-index 6); later runs keep it current.
  You can also edit the numbers in `_data/scholar.json` by hand at any time.
- If Google Scholar blocks the run, the workflow keeps the old numbers and finishes with a warning, not an error.
- The Scholar ID (`dD_Yxd4AAAAJ`) is set in the workflow file. A repository secret named `GOOGLE_SCHOLAR_ID`
  overrides it.
- If Actions cannot push (for example in a repository created with read-only workflow permissions), go to
  Settings, Actions, General, Workflow permissions, and choose "Read and write permissions".

## Preview on your own computer

You need Ruby and Bundler (<https://jekyllrb.com/docs/installation/>). Then, in this folder:

```bash
bundle install
bundle exec jekyll serve
```

and open <http://127.0.0.1:4000>. Changes to `_config.yml` need a restart of `jekyll serve`.
If `bundle install` fails on the `hawkins` gem, remove that line from `Gemfile`; it is not needed.

## Old files you can delete

The site was rebuilt in December 2026. These files belong to the previous theme and are no longer used
(they are excluded from the build, so leaving them does no harm):

- `_includes/analytics.html`, `author-profile.html`, `fetch_google_scholar_stats.html`, `head.html`,
  `head/custom.html`, `masthead.html`, `scripts.html`, `seo.html`, `sidebar.html`
- `_sass/` (the whole folder), `assets/css/main.scss`, `assets/css/collapse.css`
- `assets/css/academicons.css`, `assets/css/academicons.min.css`, `assets/fonts/` (the whole folder)
- `assets/js/_main.js`, `assets/js/collapse.js`, `assets/js/main.min.js`, `assets/js/plugins/`, `assets/js/vendor/`
- `_pages/includes/` (the old page sections; their content is now in `_data/`)
- `docs/` (screenshots and docs of the old AcadHomepage theme)
- `images/avatar.png` (replaced by `images/avatar.webp` and `images/avatar.jpg`), `images/500x300.png`
- `run_server.sh`

## Credits

Built with [Jekyll](https://jekyllrb.com) on [GitHub Pages](https://pages.github.com). No external fonts,
scripts or trackers are loaded, so the site works the same from mainland China.
