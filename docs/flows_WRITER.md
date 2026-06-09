# User Flows — WPS Docs Insert tab

Each flow describes one Insert ribbon action: how the user reaches it,
what UI states surface, and where the data lands. Hash references point
to captured states under `reference/wps-docs-insert/states/<hash>/`.

## Entry point

- User opens a doc at `https://ap.wps.com/l/<docId>` → editor loads.
- Click the **Insert** ribbon tab → state `26c9a97fe5a4` (depth 0).

## Flow: Insert Bookmark

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Bookmark** → state `6b933df40158` (popup or direct action).
3. Popup opens with 4 sub-option(s):
   - **Cancel** → `c58270215a54`
   - **Location** → `73ec8eb38a79`
   - **Name** → `f49fc98849e4`
   - **OK** → `7df823fcd7f7`
4. User selects one sub-option → state mutates document (block inserted).
5. Autosave debounce (~500ms) → `PATCH /api/v1/documents/:id`.

## Flow: Insert Breaks

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Breaks** → state `e8c707630a34` (popup or direct action).
3. _Note: Direct ribbon button; replay couldn't re-find it on reload, so depth-2 wasn't captured._

## Flow: Insert Controls

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Controls** → state `623f0ad591da` (popup or direct action).
3. _Note: Likely opens a control-insert dialog. d2 not captured._

## Flow: Insert Date

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Date** → state `6dde126f1164` (popup or direct action).
3. _Note: Likely inserts current date at cursor; no popup._

## Flow: Insert Dividers

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Dividers** → state `4fcc2be2e234` (popup or direct action).
3. _Note: Submenu present but d2 capture failed._

## Flow: Insert Equation

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Equation** → state `0a8d068683b7` (popup or direct action).
3. Popup opens with 3 sub-option(s):
   - **Common Equations** → `5951e9f3123c`
   - **Common Symbols** → `3d5ae5e3340c`
   - **Equation Common SymbolsCommon Equations Common Symbols Greek Letters Fractions a** → `7d5000b6db73`
4. User selects one sub-option → state mutates document (block inserted).
5. Autosave debounce (~500ms) → `PATCH /api/v1/documents/:id`.

## Flow: Insert Footnotes and Endnotes

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Footnotes and Endnotes** → state `d9a9a21f4c02` (popup or direct action).
3. _Note: Likely opens a footnote dialog._

## Flow: Insert Link

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Link** → state `623f7f6528db` (popup or direct action).
3. Popup opens with 4 sub-option(s):
   - **Bookmark** → `2ff523cbc681`
   - **Cancel** → `fb772082a437`
   - **Link** → `c8a1e9e9b385`
   - **Top of the Document/Headings** → `41271bd6e618`
4. User selects one sub-option → state mutates document (block inserted).
5. Autosave debounce (~500ms) → `PATCH /api/v1/documents/:id`.

## Flow: Insert Page Number

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Page Number** → state `dc968ec3df2e` (popup or direct action).
3. Popup opens with 9 sub-option(s):
   - **Left of Footer** → `428b70b0362e`
   - **Left of Header** → `86d7570b1d21`
   - **Middle of Footer** → `8e67fbf1a375`
   - **Middle of Header** → `267aad67d231`
   - **More Settings** → `3a2f54c02d0e`
   - **No Page Number** → `15ca67800179`
   - **No Page Number Preset Styles Left of Header Middle of Header Right of Header Lef** → `9aac043aaf5a`
   - **Right of Footer** → `69ea429147b4`
   - **Right of Header** → `3e03523c4a66`
4. User selects one sub-option → state mutates document (block inserted).
5. Autosave debounce (~500ms) → `PATCH /api/v1/documents/:id`.

## Flow: Insert Pictures

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Pictures** → state `a9a35eef8e75` (popup or direct action).
3. _Note: Opens OS-native file picker — invisible to Playwright. The clone provides a custom upload affordance instead._

## Flow: Insert Shapes

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Shapes** → state `56f0a53d733d` (popup or direct action).
3. Popup opens with 1 sub-option(s):
   - **Lines Rectangles Basic Shapes Block Arrows Equation Shapes Flowchart Stars and B** → `3d162d091f6f`
4. User selects one sub-option → state mutates document (block inserted).
5. Autosave debounce (~500ms) → `PATCH /api/v1/documents/:id`.

## Flow: Insert Symbols

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Symbols** → state `ca8d9e4fa357` (popup or direct action).
3. Popup opens with 53 sub-option(s):
   - **Common Symbols ≠¥①②③№√×↓→↑←‰¾¼½ Symbols ＋－×÷㎏㎜㎝m²ɑɡαβθ℃〖｛©®＠＆＊＃％‰＄￥§¦※◎≈…≤≥≦≧** → `0cb029d95d47`
   - **m²** → `5a84ef2e17ac`
   - **¥** → `448ffd482d53`
   - **¦** → `8b0f6542c232`
   - **§** → `90ebd4a77a75`
   - **©** → `3f4da7ec0371`
   - **®** → `c17e5ded81c3`
   - **¼** → `d6cea29eecec`
   - **½** → `d6f6264deadf`
   - **¾** → `da4846e23054`
   - **×** → `f30202241ce8`
   - **×** → `f7dc5275f5d0`
   - … 41 more
4. User selects one sub-option → state mutates document (block inserted).
5. Autosave debounce (~500ms) → `PATCH /api/v1/documents/:id`.

## Flow: Insert Table

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Table** → state `179234a670a6` (popup or direct action).
3. _Note: Opens 10×10 grid picker (see drill captures); replay failed at d2._

## Flow: Insert Table of Contents

1. From editor, click **Insert** tab → state `26c9a97fe5a4`.
2. Click **Table of Contents** → state `11a81f4bfc9f` (popup or direct action).
3. _Note: Likely inserts a ToC block; no popup captured._

## Cross-cutting flows

### Autosave
Any Insert action that adds/edits a Block triggers the debouncer in `lib/hooks/useDocument`. After ~500ms of inactivity, a diff PATCH lands on the backend. Failure shows a toast; the doc stays dirty until next success.

### Undo / Redo
Cmd/Ctrl+Z reverses the last block insertion at the client level; the next autosave reflects the new (smaller) state to the server.

### Popup dismissal
ESC, outside click, or clicking the same ribbon button again closes the popup. Captured behavior used ESC.
