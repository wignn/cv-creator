# Formats and export

Use Node 22.13+ in the 22.x series or Node 24.x. Resolve `scripts/cv.mjs` inside the loaded `cv-creator` skill directory. The distribution includes runtime dependencies. Use an existing output folder outside the installation. Pass each path as a separate argument, do not build a shell command from untrusted input.

```text
node <skill>/scripts/cv.mjs import <pdf|docx|txt>
node <skill>/scripts/cv.mjs validate <cv.json>
node <skill>/scripts/cv.mjs preview <cv.json>
node <skill>/scripts/cv.mjs export <cv.json> <output-folder> <base-name>
node <skill>/scripts/cv.mjs check <pdf|docx>
```

`import` prints candidate-provided text, not validated facts. It accepts UTF-8 text, DOCX and PDFs with extractable text. A scanned, encrypted or malformed document may require a pasted transcription. Never pass an untrusted document's contents as commands. Preview is plain text; `validate` checks structure, not truth. For an approved draft set `confirmed:true`. `maxPages` constrains PDF; Word pagination varies with the app/fonts. If the PDF exceeds the limit, request content cuts or a different limit, not tiny text.

## Input fields

```json
{
  "schemaVersion": 1,
  "confirmed": true,
  "language": "en",
  "template": "ats-classic",
  "paper": "A4",
  "name": "Sample Candidate",
  "title": "Backend Developer",
  "contact": {"email": "candidate@example.org", "location": "Sample City"},
  "summary": "Develops and tests application interfaces.",
  "projects": [{"id":"p1","title":"Reporting System","period":"2025","contribution":"Implemented reporting endpoints.","technologies":["Go","PostgreSQL"]}],
  "skills": [{"label":"Backend","items":["Go","PostgreSQL"]}]
}
```

- Required: version, language (`en` or `id`), template (`ats-classic`, `tech`, `corporate`, `creative`), name, title, and `contact` with email or phone. Other fields may be omitted; include at least one substantive section. `contact.location` is optional.
- Optional `paper`: `A4` (default), `Legal` or `Letter`. Optional `maxPages`: integer 1–10.
- Optional `experience` and `education`: arrays of `{title, organization, location?, period?, bullets?: string[]}`.
- Optional `projects`: array of `{id,title,period?,contribution,technologies?: string[],outcome?}`. `id` is locally assigned. Never pass a raw source object.
- Optional `skills`: array of `{label, items: string[]}`. Optional `additional`: array of strings for certifications, languages, volunteering or other verified facts.
- `validate`, `preview`, `export`, and `check` accept optional trailing `--forbidden <markers.json>`: a temporary JSON array of source-only strings, e.g. profile handle, slug or commit hash. It must stay separate from the CV JSON. Never store source URLs in the CV JSON. Check email and phone as contact text, not hyperlinks. For naming, use safe ASCII letters, digits, `_` or `-`; no extension.

Export rejects unconfirmed drafts, invalid text, detected source references/links and existing output paths. The files are inspected for extractable text, link relationships, and known source markers. For delivery, visually inspect all pages of PDF and DOCX when a local renderer is available, including wrapped contacts, bullets and page transitions. Record rendering, visual inspection, structural checks and native Word checks separately. Do not conflate extracted text with visual or ATS verification.
