# Rememo

> Capture fleeting thoughts straight into your daily notes. Every memo is a card block in your own note files — no private database.

**English** | [中文](README.zh.md)

Rememo is a memo plugin for [Obsidian](https://obsidian.md): a heavily rewritten fork of [Obsidian-Memos](https://github.com/Quorafind/Obsidian-Memos). All memos live inside **your daily notes** — plain Markdown, readable and editable at any time, yours to keep.

See [CHANGELOG.md](CHANGELOG.md) for release notes and a note from the developer.

## Screenshots

<img src="assets/screenshots/00-overview.png" alt="Rememo at a glance: the card feed, task mode, tag filtering, the recycle bin and references">

|  |  |
|---|---|
| <img src="assets/screenshots/02-editor.png" alt="Editor in task mode"><br><sub>**Task mode** — the two-segment slider next to the send button turns what you type into a task card</sub> | <img src="assets/screenshots/03-tags.png" alt="Feed filtered by a tag"><br><sub>**Tag filter** — click any tag to filter the feed</sub> |
| <img src="assets/screenshots/04-recycle.png" alt="Recycle bin"><br><sub>**Recycle bin** — deleted cards stay in your note and can be restored</sub> | <img src="assets/screenshots/05-references.png" alt="A memo and the memos referencing it"><br><sub>**References** — replies are reference cards, gathered under the memo they answer</sub> |

<img src="assets/screenshots/06-rich-text.png" width="745" alt="The rest of the feed: a quote card, a card of inline formatting, a finished task, tags, wikilinks and a list">
<sub>**The rest of the feed** — quote blocks, inline formatting (`**bold**`, `*italic*`, code), wikilinks, tag chips, finished tasks and plain lists all render from your own Markdown.</sub>

## Features

- **Native-feeling editor** — built on Obsidian's own editor kernel: typing, IME, undo, live rendering of `==highlights==`, `#tag` and `[[wikilink]]` autocomplete. Press `Enter` or `Ctrl/Cmd+Enter` to send. Sending resets the undo history; pasting is its own undo step.
- **Card feed** — memos from your daily notes rendered as a paginated card list; filter by text, tag, date or saved filter; heat map and tag tree in the sidebar.
- **Filters & random access** — build filters from text, tags, dates and more; save them to `filters.json`, use the quick-filter panel, and open a filter in **random access** mode (shuffle or true random) to draw cards from that range.
- **Task cards** — start a line with `- [ ]` to create a task; tick the checkbox on the card to complete it. A two-segment slider next to the send button switches between plain memos and tasks — and follows the card's type when you edit it.
- **Tags** — tag chips gathered at the bottom of the card, or kept inline where they appear (a setting); click any tag to filter.
- **Memo details & delete protection** — open a memo's detail sheet with links and comments in separate sections, full Markdown rendering and clickable wiki links. Deleting a memo that has comments warns you first and lets you handle the linked comments; the delete button unlocks after a short countdown.
- **Recycle bin** — deleting is a *soft* delete: the card stays in your note with a `deletedAt` marker, and can be restored or permanently removed from the recycle bin; optional auto-clean purges entries older than the retention period.
- **Sounds** — send, dice draw, task tick and list/task switch sounds, with independent toggles and volume.
- **Responsive sidebar** — switches between a fixed sidebar and a drawer based on width; the drawer closes on outside click or `Esc`.
- **Share as image** — export a single card or a whole day as an image (configurable footer and background).
- **Images** — loading skeleton and a friendly failure state instead of the browser's broken-image icon.
- **Data health check** — a built-in audit that repairs anomalies and migrates the old single-line format into card blocks, with automatic backups.
- **Mobile support** — works on phones and tablets; accepts text and files via “Insert as memo”.
- **AI tag suggestions (optional)** — a local embedding model suggests tags from your existing memos and notes while you type; a manual button lets a local chat model apply your own natural-language tag rules. Runs entirely on your machine.

## Installation

**From the community plugin directory** — search for “Rememo” in Settings → Community plugins → Browse.

**Manually** — copy `main.js`, `styles.css` and `manifest.json` into `<your vault>/.obsidian/plugins/rememo/`, then enable **Rememo** in Settings → Community plugins.

Requires Obsidian **1.7.2** or newer.

## Coming from the Memos plugin? Read this first

**Your memos are safe.** Rememo reads the memos that are already inside your daily notes — it never moves, rewrites or deletes anything on its own.

One thing to know: memos written by the old Memos plugin use an **older line format**, and Rememo only renders the new card-block format. So right after you install, your existing memos won't appear in the feed yet — they are still sitting in your files, untouched.

**To bring them back, run the built-in migration:**

1. When legacy memos are detected, a banner appears at the top of the feed — click **Open data health check** on it. (You can also open it from Rememo's settings → **Data tools** → **Audit data**.)
2. The audit scans your daily notes and lists every file containing old-format lines.
3. Use the migrate button next to a file — or the migrate-all button to convert them in one go.
4. Before writing anything, a copy of each file is saved to `.rememo-backup/`, so you can always restore by hand.

What the migration does — and only inside the section under your memo heading:

- Old single-line memos become card blocks (a heading line + an indented body).
- Old indented comment threads become **reference cards**, matching Rememo's comment ≡ reference model.
- The rest of the note is left alone.

Your existing settings keep working: the **Memo heading** defaults to `## Memo`, the same heading the old plugin wrote to.

## Quick start

1. Enable the core **Daily notes** plugin — Rememo reads and writes your daily notes.
2. Open Rememo's settings and confirm **“Memo heading”** matches your daily-note template (`## Memo` by default). New memos are written under this heading; if the file doesn't have it yet, Rememo creates it.
3. Click the Rememo icon in the ribbon (or run the **Open Memos** command from the command palette).
4. Type a thought and send it — open today's daily note and you'll find it as a card block.

## What your notes look like

```markdown
## Memo

- 14:32:15 ^a1b2c3
    Plain text with **bold**, `code`, #tag, [[wikilink]] or ![[image]] —
    blank lines start new paragraphs, full Markdown works

- [x] 14:40:00 ^d4e5f6
    A task card — ticking the box writes back to the heading line

- 14:45:00 deletedAt: 2026-09-05 14:45:00 ^g7h8i9
    A deleted card — still in place, restorable from the recycle bin
```

A card block is a heading line `- [ ]? HH:mm:ss [deletedAt: …] ^id` with the body indented by 4 spaces below it; the `^id` is maintained by Obsidian itself. The old single-line format (body on the heading line) is no longer rendered — use **Data health check → migrate whole file** to convert it (backups are made automatically).

## AI tag suggestions (optional)

Rememo can suggest tags as you write, using a **local** embedding model — nothing is sent to a cloud service.

1. Install [Ollama](https://ollama.com) and pull the embedding model: `ollama pull qwen3-embedding:0.6b`.
2. In Settings → Rememo → AI tag suggestions, enable it. Defaults: `http://127.0.0.1:11434/v1` and `qwen3-embedding:0.6b`. Use **Test connection** to verify.
3. Type a memo and pause; tags suggested from similar existing memos appear under the editor. Click one to insert it. The first run builds an index in the background.

Optional extras:

- **Copilot index (experimental)** — import the local semantic index already built by the Copilot plugin to include your regular notes' tags. The embedding model must match; Rememo only reads Copilot's files.
- **Chat rules** — set a local chat model (e.g. `qwen3.5:9b`) and write natural-language rules in Settings; the system prompt itself is editable too. Click the sparkle button in the editor toolbar to run it. New tag candidates are allowed by default (shown in a separate group and inserted only when clicked); turn them off in Settings if you only want existing tags.

All requests go to the local address you configure. No telemetry.

## Settings highlights

- **Memo heading** — one setting for both reading and writing: Rememo only reads below this heading, and writes new memos at the end of that section (creating the heading if it's missing). Default: `## Memo`.
- **Send memo by Enter key** — off (default): `Enter` inserts a newline, `Ctrl/Cmd+Enter` sends. On: reversed.
- **Tag position** — tags gathered at the card bottom (default) or kept inline in the text.
- **Tag view** — flat list or collapsible tree in the sidebar.
- **Content font size** — Rememo-only text size (14–20px or follow Obsidian); does not change your notes.
- **Sounds** — send sound source, dice draw, task tick and list/task switch sounds, each with volume.
- **Sidebar** — show or hide the left sidebar; narrow windows turn it into a drawer.
- **Recycle bin** — enable/disable soft delete; auto-clean retention (never / 7 / 30 / 90 / 180 days).
- **Heat map** — show or hide, week start day.
- **Time display format** — display only; files always store `HH:mm:ss`.
- **AI tag suggestions** — local embedding endpoint and model, optional Copilot index import, and chat rules (see above).

## Building

```bash
pnpm install
pnpm build   # produces main.js + styles.css
```

Copy the artifacts into your vault's plugin folder and reload the plugin in Obsidian (do a full restart if changes don't show up).

## Credits

Built on top of [Obsidian-Memos](https://github.com/Quorafind/Obsidian-Memos) by [Boninall (Quorafind)](https://github.com/Quorafind/), with design inspiration from [memos](https://github.com/justmemos/memos) and [flomo](https://flomoapp.com/).

## License

[MIT](LICENSE)
