# WPS Writer — Database Schema

_Derived from `reference/docs/{home,insert,layout,review,view}` exploration captures.
Designed alongside the existing rl-ms-word (block-normalized) and rl-ms-powerpoint
(element + JSON-properties) reference RL projects — Writer borrows the **block model**
from MS Word and the **media-asset + JSON-properties pattern** from MS PowerPoint._

---

## 1. Design principles

- **Per-app namespace.** All Writer tables prefixed `writer_*` so Sheets / Slides can
  coexist in the same DB without colliding (matches the Document discriminator already
  in `SCHEMA_SHEETS.md`).
- **Block-normalized body.** Every paragraph / heading / list / inserted object is one
  row in `writer_blocks`. Rich-text runs (bold, italic, color, font) live inside the
  block's `content` JSON — mirrors rl-ms-word.
- **Content dedup.** A `writer_block_content_store` keyed by `content_hash` lets large
  pasted bodies share storage (lifted from rl-ms-word's `block_content_store`).
- **Page setup is sectioned.** Layout-ribbon options (margins, orientation, paper size,
  columns, background) belong to **sections**, not the document — matches Word's
  section-break semantics so "change orientation from here on" works.
- **Review features are first-class tables**, not body JSON. Comments, revisions,
  bookmarks, restrict-editing rules need to be queried, filtered, accepted/rejected,
  resolved — they don't belong inside a content blob.
- **View-ribbon toggles are per-user, per-document.** Stored in
  `writer_user_document_preferences` (modeled on rl-ms-word's
  `user_document_preferences`) so each collaborator can have their own ruler/mark/
  eye-protection settings.
- **Soft delete + version history.** Same pattern as both reference projects.
- **Wire shape ≠ storage shape.** API responses (in `docs/API_SHEETS.md`) keep the WPS
  reference's flat surface; services translate.
- **Collaboration-grade primitives.** A canonical OT/CRDT-style **operations log**
  (`writer_operations`) is the source of truth for live multi-user edits;
  `writer_suggestions` is the higher-level "suggestion mode / accept-reject" audit
  surface; `writer_collab_sessions` carries ephemeral presence. Documents carry an
  optimistic-concurrency `version_counter` to detect conflicting writes.
- **Auditable + notifiable.** `writer_activity_events`, `writer_notifications`, and
  `writer_audit_log` cover the three industry-standard collab surfaces (timeline,
  inbox, security/compliance trail) without overloading any single table.
- **Team-aware sharing.** A lightweight `teams` + `team_members` layer means a doc
  can be shared with a team in one row rather than fanning out per-user share rows.

---

## 2. Entity-relationship overview

```text
User ─┬─< Folder ──── (parent/child tree)
      ├─< TeamMember >── Team ──< TeamMember
      ├─< Notification, ActivityEvent, AuditLogEntry
      │
      ├─< WriterDocument ──┬─< WriterDocumentSection ─┬─< WriterHeaderFooter
      │                    │                          ├─< WriterPageBackground
      │                    │                          └─ (margins, orientation, paper,
      │                    │                              columns, page-number cfg)
      │                    │
      │                    ├─< WriterBlock ──┬─ content JSON (runs)
      │                    │                 ├─< WriterBlockVersion
      │                    │                 ├─< WriterTableCell  (when block_type=table)
      │                    │                 └─< Comment, Revision, Bookmark anchors
      │                    │
      │                    ├─< WriterMediaAsset       (uploaded images)
      │                    ├─< WriterHyperlink
      │                    ├─< WriterBookmark
      │                    ├─< WriterFootnote
      │                    ├─< WriterTocEntry         (cached ToC outline)
      │                    ├─< WriterStyle            (named paragraph / character styles)
      │                    ├─< WriterTheme            (color/font scheme)
      │                    ├─< WriterComment ─< WriterCommentMention, WriterCommentReaction
      │                    │                 └─< (replies via parent_comment_id)
      │                    ├─< WriterSuggestion       (track-changes / suggestion mode)
      │                    ├─< WriterEditRestriction  (restrict-editing rules)
      │                    ├─< WriterOperation        (OT/CRDT op log — live edits)
      │                    ├─< WriterDocumentVersion  (named snapshots)
      │                    ├─< WriterDocumentShare    (per-user perms)
      │                    ├─< WriterDocumentLink     (shareable links)
      │                    ├─< WriterDocumentTag >── WriterTag
      │                    ├─< WriterDocumentFavorite (per-user star)
      │                    ├─< WriterCollabSession    (presence + cursor colors)
      │                    └─< WriterUserDocumentPreference (per-user view toggles)
      │
WriterTemplate                       (starting points for "Blank" / templates)
WriterBlockContentStore              (hash-keyed dedup pool, no FKs)
```

---

## 3. Core tables

### `users`  (shared across apps — same shape as rl-ms-word)
| column | type | notes |
|---|---|---|
| id | INTEGER PK | autoincrement |
| email | VARCHAR(255) UNIQUE NOT NULL | |
| name | VARCHAR(255) | |
| avatar_url | VARCHAR(512) | drives top-right avatar |
| password_hash | VARCHAR(255) | nullable; SSO users have none |
| is_admin | BOOLEAN | default false |
| is_deleted, deleted_at | soft delete | |
| created_at, updated_at | DATETIME | |

### `folders`  (shared)
Same as rl-ms-word: `id, name, owner_id (FK users), parent_folder_id (self-FK),
created_at, updated_at, is_deleted, deleted_at`. Self-referential tree.

---

## 4. Document tables

### `writer_documents`
| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| owner_id | INTEGER FK→users NOT NULL | |
| folder_id | INTEGER FK→folders NULL | SET NULL on folder delete |
| team_id | INTEGER FK→teams NULL | document owned by a team (vs. a user) |
| template_id | INTEGER FK→writer_templates NULL | which template this was created from |
| theme_id | INTEGER FK→writer_themes NULL | active theme |
| title | VARCHAR(512) | nullable while untitled |
| locale | VARCHAR(10) | default `en-US` |
| version_counter | BIGINT NOT NULL | optimistic-concurrency counter; bumped on every committed op (clients send `If-Match`) |
| last_op_id | BIGINT FK→writer_operations NULL | head of the OT op log |
| settings_json | TEXT | document-wide knobs: default font, default style, autosave interval — captured from `home-idle` font defaults |
| metadata (Python attr `metadata_json`) | TEXT | catch-all (word count, last-edit pointer, etc.). DB column is `metadata`; the model exposes it as `metadata_json` so SQLAlchemy's reserved `metadata` name isn't shadowed. |
| protection_state | VARCHAR(32) | mirrors review-restrict-* states: `none` / `read_only` / `tracked_changes` / `comments` / `content_control` |
| editing_mode | VARCHAR(16) | `editing` / `suggesting` / `viewing` — Google-Docs-style mode |
| spell_check_enabled | BOOLEAN | from `review-spell-check-menu` |
| spell_check_language | VARCHAR(16) | nullable; overrides document `locale` for spell-check |
| track_changes_enabled | BOOLEAN | from `review-track-changes-menu` |
| track_changes_with_others | BOOLEAN | "Track Changes with Others" toggle (`review-track-changes-hover-track-changes-with-others-*`) — only the changes _other_ users make are tracked |
| revision_settings_json | TEXT | "Revision Settings" dialog options |
| created_at, updated_at, last_accessed_at | DATETIME | |
| is_deleted, deleted_at, deleted_by | soft delete | matches both reference projects |

**Indexes:** `owner_id`, `folder_id`, `(owner_id, updated_at)` for recents list.

### `writer_document_sections`
A document is one or more sections; each section owns its layout settings. A new
section is created on a section break (Layout > Breaks).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK→writer_documents NOT NULL | CASCADE |
| section_index | INTEGER NOT NULL | 0-based order |
| paper_size | VARCHAR(32) | `A4` / `Letter` / `Legal` / custom — `layout-paper-size-d674da95defd` |
| paper_width_pt, paper_height_pt | FLOAT | for `custom` |
| orientation | VARCHAR(16) | `portrait` / `landscape` — `layout-hover-orientation-*` |
| margin_top_pt, margin_right_pt, margin_bottom_pt, margin_left_pt | FLOAT | `layout-hover-margins-*` |
| gutter_pt | FLOAT | default 0 |
| columns_count | INTEGER | `layout-hover-columns-*` |
| columns_spacing_pt | FLOAT | |
| columns_separator | BOOLEAN | |
| page_number_format_json | TEXT | from `layout-page-number-b196c30e7dbb` (9 variants) + `InsertRibbon.Page_Number` |
| starts_on | VARCHAR(16) | `continuous` / `new_page` / `even_page` / `odd_page` — break kind |
| created_at, updated_at | DATETIME | |

**Indexes:** `(document_id, section_index)` UNIQUE.

### `writer_header_footers`
| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| section_id | INTEGER FK→writer_document_sections NOT NULL | CASCADE |
| kind | VARCHAR(8) | `header` / `footer` |
| scope | VARCHAR(16) | `default` / `first_page` / `even_pages` / `odd_pages` — `layout-hover-header-and-footer-*` |
| content_json | TEXT | runs + page-number tokens |
| created_at, updated_at | DATETIME | |

**Indexes:** `(section_id, kind, scope)` UNIQUE.

### `writer_page_backgrounds`
One row per section (or per document if all sections share). Captures
`layout-hover-background-*` + `layout-background-27d21d5b0388`.

| column | type | notes |
|---|---|---|
| section_id | INTEGER PK FK→writer_document_sections | one-to-one |
| kind | VARCHAR(16) | `none` / `color` / `image` / `pattern` / `watermark` |
| color_hex | VARCHAR(16) | nullable |
| media_asset_id | INTEGER FK→writer_media_assets | nullable; for `image` |
| properties_json | TEXT | tile / scale / opacity / watermark text |

---

## 5. Block content

### `writer_blocks`
The unit of document body. Every paragraph, heading, list item, table, image,
shape, equation, footnote anchor, page-number field, divider, break — one row each.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK→writer_documents NOT NULL | CASCADE |
| section_id | INTEGER FK→writer_document_sections NULL | which section this block lives in |
| block_index | INTEGER NOT NULL | document-wide ordering (0-based) |
| block_type | VARCHAR(32) NOT NULL | enum below |
| style_id | INTEGER FK→writer_styles NULL | named style (Heading 1, etc.) |
| list_id | INTEGER NULL | groups list items into the same list |
| list_level | INTEGER NULL | indent level for nested lists |
| content | TEXT | JSON — runs + block-specific payload |
| content_hash | VARCHAR(64) | sha1 of canonical content; FK to `writer_block_content_store.content_hash` |
| page_number | INTEGER NULL | denormalized for fast outline lookups |
| properties_json | TEXT | block-type-specific extras (e.g. table dims, shape geometry) |
| alt_text | TEXT NULL | for images/shapes (accessibility) |
| is_deleted | BOOLEAN | default false |
| created_at, updated_at | DATETIME | |

**`block_type` enum** (mirrors the SCHEMA_SHEETS.md outline + everything we explored in
the Insert ribbon):
- `paragraph`, `heading`, `list_item`, `quote`
- `list_item` `properties_json.list_kind` ∈ { `bullet`, `numbered`, `checkbox` } — the
  Home ribbon shows three distinct list affordances (bulleted, numbered, and a
  checkbox/task list); all three are the same `block_type` but with a different
  `list_kind` so the renderer can pick the right marker.
- `table` (paired with `writer_table_cells`)
- `picture` (paired with `writer_media_assets`)
- `text_box` — Insert > Text Box. Anchored floating frame; geometry +
  wrap mode in `properties_json` (mirrors `slide_elements` from rl-ms-powerpoint).
  Contains its own runs in `content`.
- `shape` (137 shape kinds from `drill/shapes`; the kind goes in `properties_json.shape_kind`)
- `equation` (3 variants from `InsertRibbon.Equation`)
- `symbol` (53 variants from `InsertRibbon.Symbols`)
- `page_number` (9 variants from `InsertRibbon.Page_Number`)
- `divider` (from `InsertRibbon.Dividers`)
- `break` (from `InsertRibbon.Breaks` — `page` / `section_continuous` / `section_next_page` / `column` / `line`)
- `footnote_ref`, `endnote_ref` (anchor only; body in `writer_footnotes`)
- `bookmark_ref` (anchor only; record in `writer_bookmarks`)
- `link_ref` (anchor only; record in `writer_hyperlinks`)
- `toc` (rendered table of contents — refreshes from `writer_toc_entries`)
- `date_field` (auto-updating; from `InsertRibbon.Date`)
- `content_control` (from `InsertRibbon.Controls` — text / dropdown / checkbox / date picker)

**Indexes:** `(document_id, block_index)` UNIQUE, `document_id`, `style_id`,
`content_hash`, `(document_id, block_type)`.

### `writer_block_versions`
Per rl-ms-word: `id, block_id (FK), block_index, block_type, content_hash,
change_type ('create'|'update'|'delete'), created_at`.

### `writer_block_content_store`
Per rl-ms-word: `content_hash` PK + `content`, `content_type`, `first_seen_at`,
`reference_count`. Reused across blocks/versions.

### `writer_table_cells`
For `block_type='table'`. Each cell is its own row so we can address per-cell
content + merging + styles (matches MS Word "Table" idiom even though PowerPoint's
captured drill had 27 variants).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| block_id | INTEGER FK→writer_blocks NOT NULL | CASCADE |
| row_index, col_index | INTEGER NOT NULL | 0-based |
| row_span, col_span | INTEGER | default 1 |
| content_json | TEXT | runs inside the cell |
| style_json | TEXT | borders / fill / alignment |
| created_at, updated_at | DATETIME | |

**Indexes:** `(block_id, row_index, col_index)` UNIQUE.

### `writer_styles`
Named paragraph/character styles (Heading 1..6, Normal, Quote, plus user-defined).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK→writer_documents NOT NULL | CASCADE |
| name | VARCHAR(128) | "Heading 1" |
| kind | VARCHAR(16) | `paragraph` / `character` / `table` / `list` |
| based_on_id | INTEGER FK→writer_styles NULL | inheritance |
| properties_json | TEXT | font, size, color, spacing, indents, etc. |
| is_builtin | BOOLEAN | default false |

**Indexes:** `(document_id, name)` UNIQUE.

---

## 6. Anchors & navigation (Insert ribbon)

### `writer_bookmarks`
From `InsertRibbon.Bookmark` (4 children).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | |
| name | VARCHAR(255) | user-facing label |
| anchor_block_id | INTEGER FK→writer_blocks | |
| anchor_offset_start, anchor_offset_end | INTEGER | char offsets within the block's plain text |
| created_at | DATETIME | |

### `writer_hyperlinks`
From `InsertRibbon.Link` (4 children: web link / file / email / bookmark).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | |
| anchor_block_id | INTEGER FK→writer_blocks | |
| anchor_offset_start, anchor_offset_end | INTEGER | |
| kind | VARCHAR(16) | `external` / `email` / `file` / `bookmark` |
| url | TEXT | resolved target |
| target_bookmark_id | INTEGER FK→writer_bookmarks NULL | when kind=`bookmark` |
| label | VARCHAR(512) | displayed text |
| tooltip | VARCHAR(512) | |
| created_at, updated_at | DATETIME | |

### `writer_footnotes`
From `InsertRibbon.Footnotes_and_Endnotes`.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | |
| anchor_block_id | INTEGER FK→writer_blocks | |
| anchor_offset | INTEGER | |
| kind | VARCHAR(8) | `footnote` / `endnote` |
| number | INTEGER | display number (cached; can recompute) |
| body_content | TEXT | JSON runs |
| created_at, updated_at | DATETIME | |

### `writer_toc_entries`
Cached ToC outline so the rendered ToC block doesn't have to scan the whole
document on every render. Regenerated on save / on demand.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | |
| block_id | INTEGER FK→writer_blocks | source heading |
| level | INTEGER | 1..6 |
| label | VARCHAR(512) | heading text |
| page_number | INTEGER | |
| outline_index | INTEGER | order in the ToC |

---

## 7. Media assets

### `writer_media_assets`
Adopted from rl_ms_powerpoint's `media_asset`. Anything uploaded (Insert > Pictures,
Layout > Background image) lives here.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | |
| uploader_id | INTEGER FK→users | |
| file_name | VARCHAR(512) | |
| mime_type | VARCHAR(128) | |
| size_bytes | BIGINT | |
| sha1 | VARCHAR(64) | dedup key |
| storage_url | VARCHAR(1024) | local `/static/...` or external CDN |
| width_px, height_px | INTEGER | for images |
| properties_json | TEXT | EXIF / pdf page count / etc. |
| created_at | DATETIME | |

**Indexes:** `(document_id, sha1)`.

---

## 8. Review tables

### `writer_comments`
From `review-comments-*`. Threaded via `parent_comment_id` (same pattern as
rl-ms-word's `comments`). Range-anchored to a block.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | CASCADE |
| author_id | INTEGER FK→users | |
| parent_comment_id | INTEGER FK→writer_comments NULL | thread root has NULL |
| anchor_block_id | INTEGER FK→writer_blocks NULL | NULL for document-level comments |
| anchor_offset_start, anchor_offset_end | INTEGER NULL | char range within the block |
| body | TEXT | rich text JSON or plain |
| is_resolved | BOOLEAN | default false |
| resolved_by | INTEGER FK→users NULL | |
| resolved_at | DATETIME NULL | |
| created_at, updated_at | DATETIME | |
| document_version_id | INTEGER FK→writer_document_versions NULL | snapshot pointer |

**Indexes:** `document_id`, `anchor_block_id`, `parent_comment_id`,
`(document_id, is_resolved)`.

### `writer_comment_mentions`
From rl-ms-word: lets `@user` notifications fan out.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| comment_id | INTEGER FK→writer_comments | CASCADE |
| entity_type | VARCHAR(16) | `user` / `team` |
| entity_id | INTEGER | not a hard FK (polymorphic) |
| meta_json | TEXT | |

### `writer_suggestions`  (track changes / suggestion mode)

From `review-track-changes-*`. Each suggestion is one human-reviewable edit
proposal (insert/delete/format) that someone in `editing_mode='suggesting'`
emits — separate from the low-level OT op log because suggestions can be
**accepted**, **rejected**, **edited**, or **left pending** for days.
(Renamed from "writer_revisions" in earlier draft to avoid collision with
`writer_document_versions`.)

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK→writer_documents NOT NULL | CASCADE |
| author_id | INTEGER FK→users NOT NULL | who proposed it |
| block_id | INTEGER FK→writer_blocks NULL | target block (NULL for block-level inserts/deletes) |
| kind | VARCHAR(24) | `insert_text` / `delete_text` / `insert_block` / `delete_block` / `format_change` / `move_block` / `style_change` |
| range_json | TEXT | `{start, end}` char offsets or block range |
| before_json | TEXT | previous state (for delete/format) |
| after_json | TEXT | proposed state (for insert/format) |
| op_id | BIGINT FK→writer_operations NULL | underlying op that materialized the suggestion |
| state | VARCHAR(16) | `pending` / `accepted` / `rejected` / `superseded` |
| reviewer_id | INTEGER FK→users NULL | who accepted/rejected |
| reviewed_at | DATETIME NULL | |
| reason | VARCHAR(255) NULL | optional reviewer note |
| assignee_id | INTEGER FK→users NULL | optional explicit reviewer |
| group_id | VARCHAR(64) NULL | groups multiple suggestions into one logical change set |
| created_at, updated_at | DATETIME | |

**Indexes:** `document_id`, `(document_id, state)`, `block_id`, `author_id`,
`assignee_id`, `group_id`.

### `writer_comment_reactions`

Emoji / quick-reactions on comments (Google-Docs-style 👍). Optional but cheap
and expected in any modern collab editor.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| comment_id | INTEGER FK→writer_comments NOT NULL | CASCADE |
| user_id | INTEGER FK→users NOT NULL | |
| emoji | VARCHAR(32) | unicode codepoint or shortcode |
| created_at | DATETIME | |

**Indexes:** `(comment_id, user_id, emoji)` UNIQUE.

### `writer_edit_restrictions`
From `review-restrict-*`. Captures the "Restrict Editing" modal's settings (which
edit kinds are allowed, password protection, etc.).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | CASCADE — only one active row per doc |
| mode | VARCHAR(32) | `read_only` / `tracked_changes` / `comments` / `content_control` (one of the four restrict-select captures) |
| password_hash | VARCHAR(255) NULL | when password-protected |
| allow_user_ids_json | TEXT NULL | exceptions list |
| started_by | INTEGER FK→users | who turned it on |
| started_at, ended_at | DATETIME | |
| is_active | BOOLEAN | default true; flipped false instead of deleting |

**Indexes:** `(document_id, is_active)`.

### `writer_spell_check_runs`  (optional, only if we want history)
| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| document_id | INTEGER FK | |
| language | VARCHAR(16) | `en-US` (from `review-spell-check-menu`) |
| ran_at | DATETIME | |
| issues_json | TEXT | cached findings |

---

## 9. Versioning + sharing

Same shape as rl-ms-word, renamed to `writer_*`.

### `writer_document_versions`
`id, document_id, version_number, created_by, created_at, description,
is_auto_save, metadata_snapshot (JSON)`.

### `writer_document_shares`
`id, document_id, shared_with_user_id, permission (view|edit|comment),
shared_by, shared_at`. **Indexes:** `document_id`, `shared_with_user_id`.

### `writer_document_links`
`id, document_id, link_token UNIQUE, permission, is_active, expires_at,
created_by, created_at, access_count`.

---

## 10. Per-user state (View ribbon + UX persistence)

### `writer_user_document_preferences`
Composite PK `(user_id, document_id)`. Holds every captured **View** toggle plus
last-known cursor / sidebar state.

| column | type | notes |
|---|---|---|
| user_id | INTEGER PK FK→users | |
| document_id | INTEGER PK FK→writer_documents | |
| view_mode | VARCHAR(16) | `standard` / `full_page` / `outline` — from `view-toggle-outline-*` + `view-full-page-*` |
| show_ruler | BOOLEAN | `view-toggle-ruler-*` |
| show_marks | BOOLEAN | formatting marks — `view-toggle-mark-*` |
| show_file_name | BOOLEAN | only meaningful in full-page mode — `view-full-page-hover-show-file-name-*` |
| eye_protection | BOOLEAN | `view-toggle-eye-protection-mode-*` |
| multiple_pages | BOOLEAN | `view-toggle-multiple-pages-*` |
| highlight_collab_colors | BOOLEAN | `view-toggle-highlight-collaborator-colors-*` |
| zoom_pct | INTEGER | default 100 |
| sidebar_state_json | TEXT | which panels open (comments list, outline, etc.) |
| cursor_json | TEXT | `{block_id, offset}` for "resume where I left off" |
| updated_at | DATETIME | |

---

## 11. Collaboration plumbing

The four tables in this section are the backbone of real-time, multi-user editing.
They sit **alongside** `writer_blocks` — the block table is the latest materialized
state; the op log is the change history that produced it.

### `writer_operations`  (OT / CRDT op log)

Append-only log of every primitive edit. Drives both real-time sync (fan out new
ops to other connected clients) and offline-merge reconciliation. Designed so the
log alone can rebuild the document.

| column | type | notes |
|---|---|---|
| id | BIGINT PK | global monotonically increasing op id |
| document_id | INTEGER FK→writer_documents NOT NULL | CASCADE |
| author_id | INTEGER FK→users NOT NULL | who emitted the op |
| client_id | VARCHAR(64) NOT NULL | per-device id, lets clients dedup their own echoes |
| client_seq | BIGINT NOT NULL | per-client sequence number (for OT vector clocks) |
| parent_op_id | BIGINT FK→writer_operations NULL | causal predecessor (for CRDT reasoning) |
| op_type | VARCHAR(32) NOT NULL | `insert_text` / `delete_text` / `replace_text` / `insert_block` / `delete_block` / `move_block` / `update_block_props` / `update_style` / `update_section` / `update_doc_settings` / `comment_*` / `revision_*` / `media_*` |
| target_block_id | INTEGER FK→writer_blocks NULL | most ops scope to a block |
| target_path_json | TEXT | for fine-grained addressing (e.g. `[blockId, runIndex, charOffset]`) |
| payload_json | TEXT NOT NULL | the actual op data (text to insert, props delta, etc.) |
| inverse_payload_json | TEXT | precomputed undo payload — lets us replay backward |
| lamport_ts | BIGINT NOT NULL | Lamport clock for ordering ties |
| created_at | DATETIME NOT NULL | server-side write time |
| applied_at | DATETIME | when the op was committed to materialized state |
| superseded_by_op_id | BIGINT FK→writer_operations NULL | when an op is undone or replaced |
| is_undone | BOOLEAN | quick filter for redo stacks |

**Indexes:** `(document_id, id)` for fan-out replay, `(document_id, lamport_ts)`,
`(document_id, author_id, client_id, client_seq)` UNIQUE (idempotency), `target_block_id`.

### `writer_collab_sessions`  (presence)

Ephemeral but persisted so we can show "X is editing right now" + drive
`highlight_collab_colors` (View ribbon).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| user_id | INTEGER FK→users | |
| document_id | INTEGER FK→writer_documents | CASCADE |
| client_id | VARCHAR(64) | same id used in `writer_operations.client_id` |
| color_hex | VARCHAR(16) | auto-assigned from a small palette |
| cursor_json | TEXT | live caret `{block_id, offset}` |
| selection_json | TEXT | live selection range |
| viewport_json | TEXT | scroll position — for "follow user" feature |
| connected_at | DATETIME | |
| last_seen_at | DATETIME | bumped on every heartbeat |
| ended_at | DATETIME NULL | NULL == still active |

**Indexes:** `(document_id, ended_at)` (active sessions), `(user_id, document_id)`.

### `writer_activity_events`  (timeline)

Human-readable activity feed: "Jane created the document", "Bob added 3 comments",
"Alice accepted 12 suggestions". Aggregated from ops + comments + suggestions.

| column | type | notes |
|---|---|---|
| id | BIGINT PK | |
| document_id | INTEGER FK→writer_documents | CASCADE |
| actor_id | INTEGER FK→users | |
| kind | VARCHAR(48) | `document.created` / `document.opened` / `document.renamed` / `document.shared` / `comment.added` / `comment.resolved` / `suggestion.created` / `suggestion.accepted` / `suggestion.rejected` / `version.snapshot` / `restriction.changed` / `block.bulk_edit` / … |
| payload_json | TEXT | denormalized snippet for rendering (e.g. comment body, old/new title) |
| occurred_at | DATETIME | |

**Indexes:** `(document_id, occurred_at)`, `(actor_id, occurred_at)`.

### `writer_notifications`  (inbox)

Per-user inbox: mentions, share invites, suggestion-needs-review, comment replies.

| column | type | notes |
|---|---|---|
| id | BIGINT PK | |
| user_id | INTEGER FK→users NOT NULL | recipient |
| document_id | INTEGER FK→writer_documents NULL | |
| actor_id | INTEGER FK→users NULL | who caused it |
| kind | VARCHAR(48) | `mention` / `share_invite` / `comment_reply` / `suggestion_assigned` / `suggestion_review_due` / … |
| activity_event_id | BIGINT FK→writer_activity_events NULL | link to the underlying event |
| payload_json | TEXT | content snippet for inbox rendering |
| read_at | DATETIME NULL | NULL == unread |
| created_at | DATETIME | |

**Indexes:** `(user_id, read_at)`, `(user_id, created_at)`.

### `writer_audit_log`  (compliance trail)

Append-only, immutable security/permission audit trail — separate from
activity events because retention policies often differ.

| column | type | notes |
|---|---|---|
| id | BIGINT PK | |
| document_id | INTEGER FK→writer_documents NULL | |
| actor_id | INTEGER FK→users NULL | |
| actor_ip | VARCHAR(64) | |
| user_agent | VARCHAR(255) | |
| kind | VARCHAR(64) | `share_added` / `share_revoked` / `link_created` / `link_revoked` / `restriction_enabled` / `restriction_disabled` / `export` / `download` / `login_as` / … |
| target_user_id | INTEGER FK→users NULL | counterparty (e.g. user being granted access) |
| payload_json | TEXT | full event detail for compliance |
| occurred_at | DATETIME | |

**Indexes:** `(document_id, occurred_at)`, `(actor_id, occurred_at)`, `kind`.

---

## 12. Workspace primitives

### `teams`

A lightweight team / organization layer so a document can be owned by, or
shared with, a group rather than a single user.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| name | VARCHAR(255) NOT NULL | |
| slug | VARCHAR(64) UNIQUE NOT NULL | URL-safe id |
| avatar_url | VARCHAR(512) NULL | |
| owner_id | INTEGER FK→users NOT NULL | initial admin |
| created_at, updated_at | DATETIME | |
| is_deleted, deleted_at | soft delete | |

### `team_members`

Join table with role.

| column | type | notes |
|---|---|---|
| team_id | INTEGER PK FK→teams | CASCADE |
| user_id | INTEGER PK FK→users | CASCADE |
| role | VARCHAR(16) | `owner` / `admin` / `editor` / `viewer` |
| joined_at | DATETIME | |

`writer_document_shares.shared_with_user_id` stays per-user; add a parallel
`shared_with_team_id` column (nullable, FK→teams) so a single share row can
target either a user or a team. Exactly one of the two must be set.

### `writer_tags`

Document labels (color-coded). Per-user (or per-team if `team_id` set).

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| owner_id | INTEGER FK→users NULL | |
| team_id | INTEGER FK→teams NULL | exactly one of owner_id / team_id set |
| name | VARCHAR(64) NOT NULL | |
| color_hex | VARCHAR(16) | |
| created_at | DATETIME | |

**Indexes:** `(owner_id, name)` UNIQUE WHERE owner_id IS NOT NULL,
`(team_id, name)` UNIQUE WHERE team_id IS NOT NULL.

### `writer_document_tags`

Many-to-many join.

| column | type | notes |
|---|---|---|
| document_id | INTEGER PK FK→writer_documents | CASCADE |
| tag_id | INTEGER PK FK→writer_tags | CASCADE |
| added_by | INTEGER FK→users NULL | |
| added_at | DATETIME | |

### `writer_document_favorites`

Per-user "starred" docs. Separate table (not a column on `writer_documents`)
because favorites are user-scoped, not document-scoped — matches the
`Starred` tab in the home page.

| column | type | notes |
|---|---|---|
| user_id | INTEGER PK FK→users | CASCADE |
| document_id | INTEGER PK FK→writer_documents | CASCADE |
| favorited_at | DATETIME | |

### `writer_templates`

Reusable starting points. The "Blank" tile on the home page maps to a single
canonical template; "More templates" panels are also rows here.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| name | VARCHAR(255) NOT NULL | |
| description | TEXT NULL | |
| preview_url | VARCHAR(1024) NULL | thumbnail |
| is_builtin | BOOLEAN | shipped with the app, not user-created |
| created_by | INTEGER FK→users NULL | |
| team_id | INTEGER FK→teams NULL | scope: global if both NULL |
| body_snapshot_json | TEXT NOT NULL | seed `writer_blocks` content + sections payload |
| settings_snapshot_json | TEXT | default `writer_documents.settings_json` |
| created_at, updated_at | DATETIME | |

### `writer_themes`

Color/font scheme presets. Lightweight cousin of rl-ms-powerpoint's `themes`.

| column | type | notes |
|---|---|---|
| id | INTEGER PK | |
| name | VARCHAR(128) NOT NULL | |
| is_builtin | BOOLEAN | |
| owner_id | INTEGER FK→users NULL | |
| team_id | INTEGER FK→teams NULL | |
| color_palette_json | TEXT | accent / heading / link / background colors |
| font_pairing_json | TEXT | heading font + body font + monospace |
| properties_json | TEXT | spacing defaults, etc. |
| created_at, updated_at | DATETIME | |

---

## 13. Trace from exploration → table

| Captured state (under `reference/docs/`) | Tables touched |
|---|---|
| `home/home-idle` (font / size / B/I/U / color / highlight / alignment / lists / spacing) | `writer_blocks.content` runs |
| `home/home-hover-text-*` (Find/Replace, format painter) | runtime only — no DB row |
| `wps-docs-insert/screens/InsertRibbon.Pictures` | `writer_blocks` (type=`picture`) + `writer_media_assets` |
| `…Insert.Table` (+ `drill/table`) | `writer_blocks` (type=`table`) + `writer_table_cells` |
| `…Insert.Shapes` (+ `drill/shapes`, 137 kinds) | `writer_blocks` (type=`shape`, kind in `properties_json`) |
| `…Insert.Equation` (3 variants) | `writer_blocks` (type=`equation`) |
| `…Insert.Symbols` (53 variants) | `writer_blocks` (type=`symbol`) |
| `…Insert.Link` (4 variants) | `writer_blocks` (type=`link_ref`) + `writer_hyperlinks` |
| `…Insert.Bookmark` (4) | `writer_blocks` (type=`bookmark_ref`) + `writer_bookmarks` |
| `…Insert.Breaks` | `writer_blocks` (type=`break`) — also splits sections |
| `…Insert.Page_Number` (9) | `writer_blocks` (type=`page_number`) + `writer_document_sections.page_number_format_json` |
| `…Insert.Footnotes_and_Endnotes` | `writer_blocks` (type=`footnote_ref`) + `writer_footnotes` |
| `…Insert.Table_of_Contents` | `writer_blocks` (type=`toc`) + `writer_toc_entries` |
| `…Insert.Date` | `writer_blocks` (type=`date_field`) |
| `…Insert.Dividers` | `writer_blocks` (type=`divider`) |
| `…Insert.Controls` | `writer_blocks` (type=`content_control`) |
| `layout/layout-paper-size-*`, `layout/layout-hover-orientation-*`, `…-margins-*`, `…-columns-*` | `writer_document_sections` |
| `layout/layout-hover-header-and-footer-*` | `writer_header_footers` |
| `layout/layout-background-*` | `writer_page_backgrounds` |
| `layout/layout-page-number-*` (9 variants) | `writer_document_sections.page_number_format_json` |
| `layout/layout-hover-table-of-contents-*` | `writer_blocks` (type=`toc`) |
| `layout/layout-hover-blank-page-*` | `writer_blocks` (type=`break`, kind=`page`) |
| `review/review-comments-*` | `writer_comments` (+ `writer_comment_mentions`) |
| `review/review-track-changes-*` | `writer_suggestions`, `writer_documents.track_changes_enabled` + `editing_mode` |
| `review/review-restrict-*` (4 select modes) | `writer_edit_restrictions`, `writer_documents.protection_state` |
| `review/review-spell-check-*` | `writer_documents.spell_check_enabled` (+ optional `writer_spell_check_runs`) |
| `review/review-hover-revision-settings-*` | `writer_documents.revision_settings_json` |
| `view/view-toggle-ruler-*`, `…-mark-*`, `…-multiple-pages-*`, `…-outline-*`, `…-eye-protection-*`, `…-highlight-collaborator-colors-*` | `writer_user_document_preferences` |
| `view/view-full-page-*` (incl. show-file-name) | `writer_user_document_preferences.view_mode`, `…show_file_name` |

---

## 14. What's intentionally NOT stored

- **Hover/preview-only states** (e.g. `home-hover-btn-*`): UI affordances, no
  persistent state.
- **Find/Replace state**: transient — handled client-side.
- **Format painter clipboard**: transient.
- **Symbol/equation grid catalogs** (53 symbols, 3 equations): static catalog,
  ship as seed JSON in `backend/app/seed_data/`, not a table per row.
- **Shape catalog** (137 shape kinds): same — seed JSON. Only authored instances
  hit `writer_blocks`.

---

## 15. Summary — table inventory

Full-fledged WPS Writer schema, **31 tables total**:

**Shared core (2):**
`users`, `folders`

**Workspace primitives (5):**
`teams`, `team_members`, `writer_tags`, `writer_document_tags`,
`writer_document_favorites`

**Documents + sections (4):**
`writer_documents`, `writer_document_sections`, `writer_header_footers`,
`writer_page_backgrounds`

**Body content (5):**
`writer_blocks`, `writer_block_versions`, `writer_block_content_store`,
`writer_table_cells`, `writer_styles`

**Insert anchors + media (5):**
`writer_bookmarks`, `writer_hyperlinks`, `writer_footnotes`,
`writer_toc_entries`, `writer_media_assets`

**Review (5):**
`writer_comments`, `writer_comment_mentions`, `writer_comment_reactions`,
`writer_suggestions`, `writer_edit_restrictions` (+ optional `writer_spell_check_runs`)

**Collab plumbing (5):**
`writer_operations` (OT/CRDT log), `writer_collab_sessions` (presence),
`writer_activity_events` (timeline), `writer_notifications` (inbox),
`writer_audit_log` (compliance)

**Versioning + sharing (3):**
`writer_document_versions`, `writer_document_shares`, `writer_document_links`

**Per-user state (1):**
`writer_user_document_preferences`

**Templates + themes (2):**
`writer_templates`, `writer_themes`

Every captured ribbon state in
`reference/docs/{home,insert,layout,review,view}` (+ `wps-docs-insert/`) has a
home; no follow-up migrations expected for the explored feature surface.
