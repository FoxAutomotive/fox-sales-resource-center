# Resources library

The Resources link opens `#/resources` with three keyboard-accessible tabs: **Training**, **Quick Guides**, and **Forms & Documents**. Training is selected by default. Only the selected category is listed; empty categories show their configured message. Search finds published titles, descriptions and keywords across all categories, with category labels on results. Clear search returns to the selected tab. Tab selection and search text are retained in the URL for direct links and browser Back/Forward. Each entry still has a direct route at `#/resources/RESOURCE_ID`; drafts and missing IDs show the existing unavailable message.

## Add or update a resource

Edit `data/resources.json`. No new page component or navigation item is needed. The three top-level `categories` define tab IDs, labels, and empty-state messages. The `groups` array defines headings within those categories; each group has an ID, name, category ID and optional description. To add a PDF, copy the approved original to an organized assets folder and add a resource record.

Each resource includes:

- `id`: unique lowercase, hyphenated identifier used in its URL.
- `title`: library title; `heading`: document title; optional `subtitle`.
- `category`: `training`, `quick-guides`, or `forms-documents`.
- Optional `group`: a group ID belonging to the same category. Ungrouped future resources use their category heading.
- Optional `keywords`: an array of relevant search terms.
- Optional `type`: `page`, `training-module`, `training-document`, `quick-guide`, or `document`. Existing training types continue to work through their preserved `moduleNumber` / `trainingDocument` properties.
- Destination: preserve `content` for existing online pages, or use `file` for an original PDF/PNG under `assets/resources/GROUP_FOLDER/`. The existing AI `trainingDocument` paths remain supported; do not specify multiple destinations.
- `description`: short library description.
- `published`: `true` to list and expose the resource, `false` to withhold it from the interface.
- Optional `revisedOn`: valid ISO date, displayed in the document header.
- `content`: the document blocks described below.

Example:

```json
{
  "id": "appointment-checklist",
  "title": "Appointment checklist",
  "heading": "Appointment checklist",
  "category": "quick-guides",
  "description": "Prepare for an agreed customer visit.",
  "published": true,
  "content": [
    {
      "type": "section",
      "title": "Before the visit",
      "blocks": [
        {
          "type": "list",
          "items": [
            "Confirm the appointment.",
            "Prepare the vehicle information."
          ]
        }
      ]
    }
  ]
}
```

## Content blocks

- `section`: `title`, child `blocks`, and optional `note: true` for training notes. Headings nest automatically beneath the document title; keep nesting at five levels or fewer.
- `paragraph`: `text`.
- `list`: nonempty `items` of text.
- `exchange`: `turns`, each with `speaker` (`Salesperson` or `Customer`) and `paragraphs`. Group a question and response together to keep the example intact in print.
- `table`: `headers` and `rows` with matching column counts. First-column cells are row headings.

Text supports `**bold**` emphasis. HTML is escaped. The same renderer and document are used for reading and printing. `resources.js` provides grouping, validation and rendering; `app.js` only loads the catalog and connects routes/actions. Loading failures are isolated from vehicle guides and offers, with retry and stale-request protection.

## Printing and validation

Print / Save as PDF calls the browser's print interface. Scoped CSS uses portrait Letter paper with 0.65-inch margins, removes website navigation/footer/buttons, retains headings and notes with Fox Automotive page footers and page numbers, and avoids page breaks inside dialogue exchanges and table rows. Model Guide print styles and landscape Letter references are preserved.

Run `npm run validate`, `npm test`, `npm run test:extractor`, `npm run test:browser`, and `npm run build`. Build validation checks the manifest before copying it into `dist/` with `resources.js`. Browser tests check desktop/mobile navigation and reading, future entries, drafts, direct links, failures, print invocation and actual PDF output. PDF checks confirm Letter dimensions, complete training text, no navigation/actions or blank pages, and intact dialogue exchanges. The retained salesperson phone content has a regression fingerprint, and all ten approved Markdown strings have SHA-256 fingerprints checked against the supplied ZIP.

The initial resource contains the full Ask → Listen → Adjust → Appoint framework, all eight inbound script steps and four discovery scenarios, and the final reminder; manager-only coaching/evaluation is excluded from the salesperson-facing document. No vehicle catalog, offers, importer or Product Guide presentation changes are required.

## Fox Automotive Sales Playbook

The `sales-playbook` group inside Training contains ten published quick guides, sorted by `moduleNumber` (1–10), followed by the unchanged Inbound Sales Calls training. Group descriptions are optional. Each guide's `content` contains one `markdown` block whose `text` is the **verbatim UTF-8 source** from the approved ZIP, including its original heading and formatting. Edit that source only when new approved copy is supplied. The same escaped renderer powers reading and printing; there is no separate print copy. The renderer supports the supplied headings, italic/bold emphasis, line breaks and numbered lists. Existing block-based resources continue to work.

Catalog actions open `#/resources/sales-playbook-NN` and `#/resources/sales-playbook-NN?print`. The latter waits for rendering and fonts before opening the browser print dialog. Quick-guide print styles use portrait Letter paper and the existing Fox branding/footer, hide navigation/actions, and keep short sections intact. Actual browser-generated PDFs are checked for complete text, Letter size, no blank pages, and a maximum of three pages on desktop/mobile.

### Full salesperson training PDFs

The ten completed salesperson PDFs supplied in `Fox_Automotive_Salesperson_Training_10_Modules.zip` are installed in `assets/training/full/`. Each file is copied byte-for-byte from its ZIP entry, with a descriptive module-number/title filename. The ten editable Word documents are not extracted into the repository or included in the site build. No PDF pages, formatting, examples, scripts, colors or tables are regenerated or edited.

All ten `fullTraining` fields point to the corresponding PDF. The existing **View Full Training** action appears beside Read Quick Guide and Print Quick Guide in the catalog and on each Quick Guide page. It opens a new tab (`target="_blank"`, `rel="noopener"`), leaving printing/downloading to the browser's PDF viewer. PDFs are not embedded in Quick Guides.

Validation accepts PDF paths directly under `assets/training/` or under `assets/training/full/`, rejects unsafe paths, and checks that referenced files exist and have a PDF header. The build copies the assets unchanged; the development server serves them as `application/pdf`.

See [the installed-file report](full-salesperson-training.md) and [source hashes/page counts](full-salesperson-training-files.json). All 68 supplied pages were checked against the previously supplied combined salesperson edition for identical extracted text and rendered pixels. These are the salesperson editions, not substitute trainer/classroom files. A manifest preservation hash checks that every resource property other than `fullTraining`, including Quick Guide wording, titles, numbering and formatting, remains unchanged.

Module 8 has a source-title discrepancy: the supplied Markdown says “Deal Structure & Objection Control”; the request names it “Deal Structure, Trade Control & Objection Isolation.” The catalog/document header uses the requested title and the source Markdown heading remains unchanged in the body.

No deployment or merge is part of this change. The completed training installation is delivered as a review pull request.

## Fox Team AI Training

The `fox-team-ai-training` group appears after the Sales Playbook group within
the Training category. It uses the existing category headings, white resource cards and button
styles. No navigation or other Hub sections change.

Original training documents are file-based resource records. Set
`trainingDocument` to a PDF or PNG directly under `assets/training/ai/`, omit
`content` and `moduleNumber`, and provide the usual title, heading, description,
category and publication flag. The title and **View Training** button open the
original file in a new tab with `rel="noopener"`; native browser viewing supports
printing and saving. The existing resource detail URL also provides the document
link, without embedding or rewriting the material. Published paths must be safe,
local and backed by files with the expected PDF/PNG signature. The build copies
the original assets unchanged.

Add future modules by copying the approved original into that folder and adding
another manifest record. Keep records in training-number order. Existing Sales
Playbook records, Markdown and full-training PDF links remain unchanged.

### Installed training documents

- **Training 02 — Stop Typing. Start Talking.** uses the supplied two-page
  `FOX_AI_Training_2.pdf`, copied byte-for-byte as
  `assets/training/ai/FOX_AI_Training_02_Stop_Typing_Start_Talking.pdf`.
  Original: 773,663 bytes; SHA-256
  `e74aa789c7ee2ac617afa924f33d14d8a268ced8af1b048d035ba28dd48e924f`.
  Both pages render and printing is permitted. The source includes its second-page
  facilitator guide; both supplied pages are retained without edits.
- **Training 01 — Your AI Assistant** uses the subsequently supplied
  one-page `Fox_Team_AI_Management_Cheat_Sheet.pdf`, copied byte-for-byte as
  `assets/training/ai/FOX_AI_Training_01_Your_AI_Management_Assistant.pdf`.
  Original: 345,258 bytes; SHA-256
  `b9d2eeb9c0a052c5e84a17dd3e043997387594c794172579c8038602a2cec196`.
  The PDF renders the original management cheat sheet and permits printing.
  Its existing resource record is now published; no content is reconstructed.

Checks cover safe PDF/PNG paths, unchanged Playbook content, category ordering,
new-tab viewing and byte-identical PDF downloads on desktop/mobile, plus future
image documents through a synthetic test-only fixture. The PNG fixture is not a
substitute for Training 01 and is not included in the site build.

## Standalone Quick Guides and Forms & Documents

Quick Guides starts with the **Phone System** group and **SmartComm UC Mobile —
Quick Start Guide**. The supplied `poly phone quick guide.pdf` is preserved
byte-for-byte as
`assets/resources/quick-guides/SmartComm_UC_Mobile_Quick_Start_Guide.pdf`:
1,169,438 bytes, two printable pages, SHA-256
`4bb7379f4e51cf8941094f43a4485cceb1bc6fd778f754174d2be488b168ae25`.
The **View Quick Guide** action opens the original in a new browser tab using the
native PDF viewer, with browser printing/downloading. No HTML recreation or PDF
embedding is used. Phone search keywords include SmartComm, Poly, calls,
transfers, voicemail and settings.

The Sales Playbook's ten Quick Guides stay with their Training modules; they are
not duplicated into standalone Quick Guides. The AI resources are labeled for
employees across all departments, while both original PDFs remain unchanged.

Forms & Documents currently has no resources and displays exactly **Forms and
documents will be added soon.** No future-document placeholders are published.
To add a future department group, add a group with `category: "forms-documents"`
and point new records at its ID. The same grouping/rendering works for future
phone, CRM, IT, Tekion, body-shop or other employee resources.

### Search and accessibility

Resource search is local and dependency-free. It matches title/description/keyword
terms without searching or modifying the approved document bodies. Short terms
such as AI match complete words, avoiding unrelated matches inside "training".
Drafts never appear. Search results identify their parent category and retain the
existing direct page/document destinations. Empty results offer a clear reset.
Choosing a tab clears the global search. Category tabs support Left/Right, Home,
End, normal Tab navigation, selected states, visible focus and associated tab
panels. Category/search changes do not refetch the manifest or create new pages.

The historical approved-content fingerprint is still checked by restoring only
legacy category metadata during comparison. Its fixture records the old category
labels; the ten approved Markdown digests, all original PDF byte hashes, and
protected training content/descriptions remain independently checked. Tests also
cover cross-category search, future department groups from data, safe document
paths, original phone PDF downloads, empty Forms & Documents, and desktop/mobile
accessibility. Other Hub sections, vehicle data and existing training documents
are outside this reorganization.
