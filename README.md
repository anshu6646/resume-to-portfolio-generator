# Resume to Portfolio

A full-stack web app that turns an uploaded **PDF resume** into a **professional, responsive portfolio website**, with no manual data entry.

Upload a PDF → the backend extracts and organises your details → a portfolio site is generated instantly, and you can download it as a single static HTML file.

![Generated portfolio](screenshots/03-portfolio-hero.png)

---

## Features

- **PDF upload**: drag and drop or file picker, checked in the browser *and* on the server.
- **Resume parsing**: two parsers behind one interface:
  - **AI parser (Google Gemini or Anthropic Claude)**: the model reads the PDF itself (layout, columns, even scanned pages) and returns JSON that must match a strict schema. You choose the provider with one setting.
  - **Rule-based parser**: works with **no API key**. It finds section headings, then uses regex and layout rules for each section.
- **Structured profile data**: name, headline, about, education, experience and internships, skills (grouped), projects, certifications, achievements, contact links.
- **Review before generating**: a review screen shows everything that was extracted, as an editable form. Fields the server could not find in the PDF text (an invented company, a skill that isn't in the resume, a reworded bullet) and missing key details (name, email, job title…) are highlighted with the reason. Fix them, confirm them with "It's correct", or remove whole entries. Reviewing is optional, and "Edit details" on the portfolio comes back here.
- **Improve wording with AI** (when an AI key is set): one click suggests clearer, more professional wording for the about text, experience bullets, project descriptions and achievements. Each suggestion appears under its field (unchanged lines faded), and nothing changes until you choose "Use this" (or "Use all"). Facts are protected: the AI is told to change wording only, and the server drops any suggestion that adds or removes a number, name or technology, or turns past tense into present ("Developed" → "Develop"). Text that is already well written is left alone.
- **Portfolio generation**: modern single-page portfolio with a sticky navbar, hero, timeline, project cards, skill groups and a contact section.
- **Responsive**: mobile-first layout, plus a built-in **mobile preview** in a phone frame.
- **Customize the look**: switch between **light and dark** themes and pick one of 7 **accent colours**. The choice is remembered in the browser and kept in the downloaded HTML.
- **Download as HTML**: a self-contained static file (inline CSS, no JavaScript) ready for GitHub Pages or Netlify.
- **Links hidden behind words**: most resumes show "GitHub", "LinkedIn" or "Live" as clickable words without printing the URL. The app reads the PDF's link annotations and puts each URL where it belongs: LinkedIn/GitHub profiles in contact, and each project's **live link** and **code repository** (projects have both). Each project's links are matched by the line they appear on.
- **About text when the resume has none**: the review screen offers a 1–2 sentence summary written only from facts in the resume (by the AI, or from a template without one). It is fact-checked like the wording suggestions and only used if you accept it.
- **Nothing empty, nothing invented**: sections without data are not shown (in the page or the navbar), and the parsers are built never to make up details.
- **Error handling**: wrong file type, renamed non-PDFs, oversized, empty, damaged, password-protected or scanned PDFs, non-resume PDFs, AI service failures, and a backend that is down. Each gets a clear message.
- **Sample resumes**: try the app in one click with three synthetic resumes (an experienced developer, a fresher, and a student whose links are hidden behind words).

## Screenshots

| Upload page | Invalid file error | Processing |
|---|---|---|
| ![Upload](screenshots/01-upload-page.png) | ![Error](screenshots/02-error-invalid-file.png) | ![Processing](screenshots/08-processing.png) |

| Full portfolio (desktop) | Mobile | Fresher resume (fewer sections) |
|---|---|---|
| ![Full](screenshots/04-portfolio-full.png) | ![Mobile](screenshots/05-portfolio-mobile.png) | ![Fresher](screenshots/06-portfolio-fresher.png) |

| Review screen | A flagged field | Review screen (mobile) |
|---|---|---|
| ![Review](screenshots/11-review-screen.png) | ![Flagged field](screenshots/12-review-flagged-field.png) | ![Review mobile](screenshots/13-review-mobile.png) |

| Improve wording with AI | AI suggestions (Gemini) | Suggestion for bullet points |
|---|---|---|
| ![AI card](screenshots/14-ai-wording-card.png) | ![AI suggestions](screenshots/15-ai-suggestions.png) | ![Bullet suggestion](screenshots/16-ai-bullet-suggestion.png) |

| Suggested About text | Project links found behind "Live"/"GitHub" | Live + Code links on the portfolio |
|---|---|---|
| ![Suggested summary](screenshots/19-suggested-summary.png) | ![Project links](screenshots/17-review-project-links.png) | ![Portfolio links](screenshots/18-portfolio-project-links.png) |

| Customize panel (dark theme) | Light theme, emerald accent | In-app mobile preview |
|---|---|---|
| ![Customize](screenshots/09-customize-panel.png) | ![Light emerald](screenshots/10-light-theme-emerald.png) | ![Mobile preview mode](screenshots/07-mobile-preview-mode.png) |

---

## Tech stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | **React 19**, **Vite**, **Tailwind CSS v4**, lucide-react icons | Fast dev setup; utility CSS makes responsive design quick and consistent |
| Backend | **Node.js 22**, **Express 5** | Same language as the frontend; Express 5 forwards async errors to the error handler automatically |
| File upload | **multer** (in-memory) | Files are never written to disk |
| PDF text | **pdf-parse** v2 | Pure JS, no native dependencies |
| AI parsing | **Google Gemini** (`@google/genai`, default `gemini-2.5-flash`, free tier) or **Claude** (`@anthropic-ai/sdk`, `claude-opus-5-5`), both with schema-constrained JSON output | Handles any resume layout; the response must match the schema. Only one folder (`server/src/services/llm/`) knows which provider is used |
| Validation | **zod** | One schema used to instruct the AI *and* to check every parser's output |
| Tests | Node's built-in test runner (`node --test`) | No extra dependencies |

No database is used: the app is stateless (the brief says one isn't needed).

---

## Getting started

### Prerequisites
- **Node.js 20.19+ or 22.12+** (`node -v`)
- Optional: an AI key for AI parsing: a **free Gemini key** ([aistudio.google.com/apikey](https://aistudio.google.com/apikey)) or a Claude key. Without one, the rule-based parser is used automatically.

### 1. Install
```bash
git clone https://github.com/anshu6646/resume-to-portfolio-generator.git
cd resume-to-portfolio-generator
npm run install:all        # installs root, server and client dependencies
```

### 2. Configure (optional, for AI parsing)
```bash
cp server/.env.example server/.env
```
Then set `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`) in `server/.env`. See [API configuration](#api-configuration).

### 3. Run (development)
```bash
npm run dev
```
- Frontend: http://localhost:5173 (open this)
- Backend API: http://localhost:5000

Open the frontend, then upload a PDF or click a sample resume.

### Run as one production server
```bash
npm run build     # builds the React app into client/dist
npm start         # Express serves the API and the built app on http://localhost:5000
```

### Other scripts
| Command | What it does |
|---|---|
| `npm test` | Runs the backend tests (parsers, normaliser, validation, end to end) |
| `npm run samples` | Regenerates the synthetic sample resumes in `sample-resumes/` |

---

## API configuration

All settings live in `server/.env` (copy from [`server/.env.example`](server/.env.example)). **`.env` is git-ignored; never commit keys.**

| Variable | Default | Description |
|---|---|---|
| `GEMINI_API_KEY` | *(empty)* | Google Gemini key, free from [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model used to read resumes |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash-lite` | Backup model tried when the main one is overloaded (empty = none) |
| `ANTHROPIC_API_KEY` | *(empty)* | Claude key from [platform.claude.com](https://platform.claude.com/) → API Keys |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | Claude model used to read resumes |
| `LLM_PROVIDER` | *(empty)* | `gemini` or `claude`. Empty = use whichever key is set (Gemini first) |
| `PARSER_MODE` | `auto` | `auto` = AI when a key is set, otherwise rules. `heuristic` = always use rules |
| `PORT` | `5000` | API port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the dev frontend |
| `MAX_FILE_SIZE_MB` | `5` | Largest accepted upload |

If no AI key is set, the rule-based parser is used. If the AI service fails (for example, it is overloaded), the server retries, then tries the backup Gemini model, and then falls back to the rule-based parser, showing a warning instead of an error. The upload page shows which parser is active (green dot = AI with the provider name, amber = rule-based).

---

## API reference

### `POST /api/resume/parse`
`multipart/form-data` with one PDF in the field **`resume`**.

**200 OK**
```json
{
  "resume": {
    "name": "Alex Sharma",
    "headline": "Full Stack Developer",
    "about": "Full stack developer with 3 years of experience…",
    "contact": { "email": "…", "phone": "…", "location": "…", "linkedin": "https://…", "github": "https://…", "website": null },
    "education":      [{ "institution": "…", "degree": "B.Tech", "field": "…", "startDate": "2019", "endDate": "2023", "grade": "CGPA: 8.6/10" }],
    "experience":     [{ "company": "…", "role": "…", "type": "Internship", "location": null, "startDate": "…", "endDate": "Present", "highlights": ["…"] }],
    "skills":         [{ "category": "Languages", "items": ["JavaScript", "Python"] }],
    "projects":       [{ "name": "…", "description": "…", "techStack": ["React"], "link": "https://…", "repo": "https://github.com/…" }],
    "certifications": [{ "name": "…", "issuer": "…", "date": "2024" }],
    "achievements":   ["…"]
  },
  "meta": {
    "parser": "llm | heuristic", "pages": 1, "warnings": [],
    "review": {
      "verified": true,
      "flags": [{ "path": "experience.0.company", "reason": "Not found in your resume text. Please check it is correct." }]
    }
  }
}
```
Missing information is always `null` or `[]`. `meta.review` lists the fields the user should check (see key decision 6); `verified` is `false` when the PDF had no text layer to check against.

**Errors** always look like `{ "error": { "code": "…", "message": "…" } }`:

| Status | Code | When |
|---|---|---|
| 400 | `NO_FILE`, `EMPTY_FILE`, `UPLOAD_ERROR` | No file, empty file, wrong form field or several files |
| 413 | `FILE_TOO_LARGE` | Over `MAX_FILE_SIZE_MB` |
| 415 | `NOT_A_PDF` | Wrong extension/MIME type, **or** the bytes aren't a PDF (e.g. a renamed .docx) |
| 422 | `PDF_UNREADABLE`, `PDF_ENCRYPTED` | Damaged or password-protected PDF |
| 422 | `NO_TEXT` | Scanned/image-only PDF and no AI parser available |
| 422 | `NOT_A_RESUME` | The PDF has no recognisable resume content |
| 429 / 502 / 503 | `LLM_RATE_LIMIT`, `LLM_ERROR`, `LLM_BUSY`, … | AI service problems (the server falls back to the rule-based parser when it can) |
| 500 | `INTERNAL_ERROR` | Unexpected; details are logged on the server, not sent to the user |

### `POST /api/resume/enhance`
Suggests better wording for resume text. Needs an AI provider.

Request (JSON, 1 to 80 items, ids are chosen by the client):
```json
{ "items": [{ "id": "experience.0.highlights#1", "text": "made REST APIs in Node.js and response time went down 35%" }] }
```
**200 OK**: only the items whose wording changed and passed the fact check:
```json
{ "suggestions": [{ "id": "experience.0.highlights#1", "text": "Built REST APIs in Node.js, reducing response time by 35%." }], "dropped": 0 }
```
`dropped` counts suggestions removed because they added details. Errors: `503 AI_UNAVAILABLE` (no AI key), `400 INVALID_REQUEST` / `INVALID_JSON`, and the same AI errors as above.

### `POST /api/resume/summary`
Writes an About text for a resume that has none. Works with or without an AI key.

Request: `{ "resume": { … } }` (the same shape `/parse` returns). **200 OK**: `{ "about": "MERN Stack Developer who builds …", "source": "ai" | "template" }`. `about` is `null` if the resume has too little to go on.

### `GET /api/health`
`{ "status": "ok", "parser": "llm" | "heuristic", "provider": "gemini" | "claude" | null }`

---

## How it works (implementation approach)

```
 Browser (React)                              Server (Express)
 ───────────────                              ────────────────
 Upload page ── validate type/size ──► POST /api/resume/parse
                                          │ multer: one file, ≤5 MB, in memory
                                          │ 1. Check magic bytes "%PDF-"   (not just the name)
                                          │ 2. Extract text + clickable links (pdf-parse)
                                          │ 3. Parse
                                          │      ├─ AI key set → Gemini/Claude reads the PDF,
                                          │      │   returns JSON matching the zod schema
                                          │      │   (retry, backup model, then rules)
                                          │      └─ no key → rule-based parser
                                          │ 4. Normalise + validate (zod)
                                          │ 5. Reject if no resume content
                                          │ 6. Check every value against the PDF text
 Review page ◄──── { resume, meta } ──────┘     → meta.review.flags
   └─ editable form, flagged fields highlighted
   └─ fix / confirm / remove, then "Generate portfolio"
   └─ optional "Improve wording with AI" ──► POST /api/resume/enhance
        ◄── suggestions that passed the fact check ── (AI rewrites, server checks)
      each one: "Use this" or "Keep mine"
 Portfolio page (built from the reviewed data)
   └─ sections rendered only if data exists
   └─ "Download HTML" → page markup + inline CSS → .html file
```

### Key decisions

1. **One schema for everything** ([`server/src/schema/resumeSchema.js`](server/src/schema/resumeSchema.js)). The zod schema is sent to the AI as the required output format (structured outputs) and also checks the result of *any* parser. The frontend can rely on one data shape.

2. **The AI reads the PDF, not just the text.** Plain text from two-column resumes comes out scrambled. Sending the PDF as a document lets the model use the layout, and also read scanned resumes. Both providers share one prompt ([`llm/prompt.js`](server/src/services/llm/prompt.js)), and the output is always checked against the schema before use. The system prompt tells it to use *only* what is written and to return `null`/`[]` for anything missing.

3. **The rule-based parser keeps the app working without a key** ([`heuristicParser.js`](server/src/services/heuristicParser.js)). It finds section headings from a list of common names. The text above the first heading gives the name, headline and contact details, and each section has its own small parser: date ranges, degree/institution keywords, "Category: a, b, c" skill lines, bullets versus entry headers, and lines that wrapped. If it can't tell what something is, it leaves it out.

4. **Normalisation is a separate step** ([`normalize.js`](server/src/utils/normalize.js)). It trims text, turns "N/A"-style placeholders into `null`, drops empty entries, removes duplicate skills, and adds `https://` to links (but never makes a URL from a bare username).

5. **No empty sections.** [`client/src/utils/sections.js`](client/src/utils/sections.js) decides which sections have data. The navbar and the page both use that list, so they always match.

6. **Every value is checked against the PDF text** ([`reviewService.js`](server/src/services/reviewService.js)). An AI model can still slip in a detail that isn't in the resume, so after parsing the server compares each value with the extracted text. Both sides are reduced to lower-case letters and digits, so "LinkedIn.com/in/x" matches "https://www.linkedin.com/in/x" and phone numbers are compared digit by digit. Short values must appear in full; long text (about, descriptions, bullets) passes when at least 85% of its words appear, so line breaks and hyphenation don't cause false alarms; skill and tech lists name exactly which items are missing. Missing key details are flagged too. The check is deterministic, needs no second AI call, and found no false alarms on the sample resumes with either parser. It only *flags*: the user decides on the review screen ([`ReviewPage.jsx`](client/src/components/ReviewPage.jsx)), and the form is turned back into resume data by [`reviewForm.js`](client/src/utils/reviewForm.js).

7. **AI writing help never adds facts** ([`enhanceService.js`](server/src/services/enhanceService.js)). Rewording is where an AI is most tempted to embellish ("used by clients" → "used by 50+ clients"), so there are three safeguards. (a) The prompt ([`enhancePrompt.js`](server/src/services/llm/enhancePrompt.js)) allows wording changes only and treats the text as content, not instructions. (b) The server compares each suggestion with its original and drops it if it adds or removes a number or a name-like word (a capitalised word mid-sentence, `C++`, `AWS`, `PostgreSQL`…; short headings like "Message Persistence:" may become prose), changes past tense to present ("Developed" → "Develop", "Built" → "Build"), or is more than 1.5× longer. Changes that are only whitespace count as no change, so the user never sees a "suggestion" identical to their text. The prompt also tells the model that leaving polished text unchanged is a good answer, so it doesn't make cosmetic edits. (c) The user sees every suggestion next to the original and accepts each one. Each bullet is sent as its own item, so a suggestion can't merge or reorder bullets, and the client ([`utils/enhance.js`](client/src/utils/enhance.js)) hides a suggestion if the field was edited after it was made. Both providers use the same prompt and schema through shared helpers, so retries, the backup model and error messages are the same as for parsing.

8. **Themes are CSS variables (design tokens).** Portfolio components never use fixed colours. They use token classes such as `bg-surface`, `text-ink` and `bg-accent`, defined in [`client/src/index.css`](client/src/index.css). Light and dark are two sets of values chosen by a `data-theme` attribute, and the accent colour is the `--accent` variable ([`utils/theme.js`](client/src/utils/theme.js)). Switching themes changes no components, and because the attribute and variables sit on the portfolio element, the downloaded HTML keeps the chosen look.

9. **The portfolio is pure markup.** Portfolio components have no state or event handlers, and the mobile navbar scrolls sideways instead of needing a JS menu. That is why "Download HTML" can save the rendered DOM with the CSS inlined and get a working static site.

10. **Hidden links are read from the PDF itself** ([`linkService.js`](server/src/services/linkService.js)). The PDF's link annotations still hold the URLs. Each one is put back on the line where its visible text appears, searching forward in reading order. That way two "GitHub" links on different project lines each land on their own line, and icon glyphs inside links (common in LaTeX resumes: "ð LinkedIn", "GitHub 2") are ignored. The AI receives the lines that contain links, so it can match them by layout. A rule-based step then fills any link field that is still empty. It classifies each URL (LinkedIn, GitHub profile, repository, other website) and matches it to a project by the line it sits on (or by repository name). It never overwrites a value, and it never builds a URL from a username. Link words like "Live" or "GitHub" are removed from the text the rule-based parser sees, so they aren't mistaken for technologies.

11. **No summary in the resume means none is invented, but one is offered** ([`summaryService.js`](server/src/services/summaryService.js)). The parser keeps `about` empty when the resume has no summary. The review screen then asks for a 1–2 sentence About text built from the resume's own facts. The AI result must pass the same "no new numbers or names" check as wording suggestions; otherwise (or without AI) a template made from the headline, skills, latest role and project names is used. It appears as a suggestion, labelled with where it came from, and is only used if accepted.

12. **Errors are safe to show.** Expected failures throw an `AppError(status, code, message)`. A single error-handling middleware turns everything into the same JSON shape, and unexpected errors are logged but never shown to users.

### Adding a new section (e.g. "Languages")
1. Add `languages: z.array(z.string())` to `ResumeSchema` (and `languages: []` to `emptyResume`).
2. Clean it in `normalizeResume` (`languages: cleanList(r.languages)`).
3. Create `client/src/components/portfolio/Languages.jsx`.
4. Add one line to `getSections()` and one `case` in `Portfolio.jsx`.

---

## Project structure

```
├── client/                         React frontend (Vite + Tailwind)
│   ├── public/samples/             Sample resumes for the "Try a sample" buttons
│   └── src/
│       ├── api/resumeApi.js        Upload + client-side validation + friendly errors
│       ├── components/
│       │   ├── UploadPage.jsx      Drag & drop, progress steps, error messages
│       │   ├── ReviewPage.jsx      Editable review form with highlighted fields
│       │   ├── PortfolioView.jsx   Floating toolbar: back, edit details, customize (theme + accent), preview, download
│       │   └── portfolio/          The generated site: one component per section
│       └── utils/
│           ├── sections.js         Which sections to show + small formatters
│           ├── reviewForm.js       Resume ⇄ form values, removed entries
│           ├── enhance.js          Picks text for AI rewording, maps suggestions to fields
│           ├── theme.js            Accent presets, light/dark, remembered choice
│           └── exportHtml.js       Builds the standalone HTML file
├── server/                         Express backend
│   ├── src/
│   │   ├── index.js / app.js       Server start-up and Express app
│   │   ├── config.js               Environment variables
│   │   ├── routes/resumeRoutes.js  /api/health, /api/resume/parse
│   │   ├── middleware/             upload (multer), errorHandler
│   │   ├── services/
│   │   │   ├── resumeService.js    The pipeline: validate → extract → parse → normalise
│   │   │   ├── pdfService.js       PDF checks and text extraction
│   │   │   ├── reviewService.js    Flags values not found in the PDF text
│   │   │   ├── enhanceService.js   AI rewording + fact check on each suggestion
│   │   │   ├── linkService.js      Links hidden behind words → contact/project fields
│   │   │   ├── summaryService.js   About text for resumes without one
│   │   │   ├── llm/
│   │   │   │   ├── index.js        Picks the provider from .env
│   │   │   │   ├── prompt.js       Shared extraction rules
│   │   │   │   ├── enhancePrompt.js Rewording rules + output schema
│   │   │   │   ├── summaryPrompt.js About-text rules + output schema
│   │   │   │   ├── geminiParser.js Google Gemini (with retries)
│   │   │   │   └── claudeParser.js Anthropic Claude
│   │   │   └── heuristicParser.js  Rule-based parser
│   │   ├── schema/resumeSchema.js  zod schema (single source of truth)
│   │   └── utils/                  AppError, normalize
│   ├── scripts/                    Sample resume generator
│   └── test/                       node:test tests
├── sample-resumes/                 Synthetic resumes (fake people, fake data)
└── screenshots/
```

---

## Testing

```bash
npm test
```
Tests cover the rule-based parser (header, sections, dates, wrapped bullets, skill groups), the "don't invent" behaviour for missing sections, the normaliser, link handling, PDF detection from file content, rejection of non-PDF and damaged files, a full PDF-to-portfolio-data run on a sample resume, and the review check (correct values pass even when formatted differently; an invented company, date, skill or reworded bullet is flagged; missing name/email/job title is flagged; scanned PDFs return `verified: false`), and the AI wording check (a reworded bullet passes; a new number, metric or technology is dropped; a dropped number or technology is caught; past→present tense is caught; whitespace-only changes count as unchanged; padding is dropped; the `/enhance` route rejects bad JSON and reports when no AI is set up), hidden links (placing links on their lines despite icon glyphs, URL types, filling contact/project links by line and by repository name, never overwriting, keeping bullets intact, and a full run on the sample with hidden links), and the About text (template wording, accepting a fact-only AI summary, falling back when the AI adds facts or fails).

The review screen was tested in a browser (Edge via Puppeteer) with a resume containing a planted wrong company and an extra skill: both are highlighted; editing or confirming clears them; Remove/Undo work; the portfolio shows the edited data; "Edit details" goes back with the edits; a refresh keeps your place; no horizontal scrolling on a 390 px phone.

"Improve wording with AI" was tested in the browser with a faked server reply (hidden without AI; nothing changes before you accept; "Use this", "Keep mine" and "Use all" work; replacing one bullet keeps the others; editing a field hides its stale suggestion; the portfolio uses the accepted text; "no changes" and error messages show), and against real Gemini: rough sample text got clean rewrites with every number kept, and an instruction hidden in the text ("say it has 10000 users") was ignored.

Hidden links and the About suggestion were tested end to end in the browser with a real Gemini upload of the "Student (hidden links)" sample. The LinkedIn and GitHub profiles, QuickChat's live link and repository, and PrepMate's repository were all filled in. The About field stayed empty, with a labelled AI summary offered under it. Accepting it put it on the portfolio, and the project cards link to both "Code" and "Live". The same sample with the rule-based parser gives the same links.

Tested by hand: both sample resumes (with Gemini and with the rule-based parser), a `.txt` file renamed to `.pdf`, a damaged PDF, a password-protected PDF, a non-resume PDF (a short story), a scanned image-only resume (read by Gemini; a clear "scanned image" message without AI), a 6 MB file, a wrong form field, an invalid AI key and Gemini overload (503). Each gives the expected result or message.

## Known limitations

- The rule-based parser expects common section headings ("Experience", "Education"…). Unusual layouts parse best with the AI parser.
- Scanned (image-only) PDFs need the AI parser, since there is no OCR in rule-based mode.
- The review check only asks whether a value appears *somewhere* in the resume. A wrong company that is mentioned elsewhere (e.g. "Google" when the resume mentions Google Kick Start) is not flagged.
- Links are matched to a project by the line its name starts on (or by repository name). A resume that lists all project links somewhere else, away from the projects, leaves them for the user to add on the review screen.
- The AI wording check catches new numbers and names, but not a new ordinary word (e.g. "interactive charts" for "charts"). That's why every suggestion needs the user's approval.
- Edits on the review screen are kept when you generate the portfolio, but not if you refresh the review page before that.
- One portfolio template (multiple templates were out of scope for this assessment).

## Privacy

Uploaded files are processed in memory and never stored. With AI parsing on, the PDF is sent to the chosen provider (Google or Anthropic) to be read. All resumes in this repository are synthetic.
