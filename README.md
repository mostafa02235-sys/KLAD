<p align="center"><img src="docs/icon.png" width="128" alt="KLAD app icon"></p>

<h1 align="center">KLAD</h1>
<p align="center"><b>A creative digital notebook for Android</b><br>notes · handwriting · journals · sketchbooks · real books</p>

<p align="center">
  <a href="https://github.com/mostafa02235-sys/KLAD/raw/claude/klad-notebook-app-9kmzxz/downloads/KLAD-1.1.0.apk"><b>⬇️ Download KLAD for Android (APK, 9 MB)</b></a><br>
  <a href="https://github.com/mostafa02235-sys/KLAD/raw/claude/klad-notebook-app-9kmzxz/downloads/KLAD-1.1.0.apk"><b>⬇️ تحميل تطبيق KLAD لأندرويد</b></a>
</p>

---

## Download / التحميل

**[KLAD-1.1.0.apk](https://github.com/mostafa02235-sys/KLAD/raw/claude/klad-notebook-app-9kmzxz/downloads/KLAD-1.1.0.apk)**: Android 7.0+, works offline.

1. Open the file on your Android phone. / افتح الملف على هاتف أندرويد.
2. If asked, allow installing from this source ("unknown apps"). / إذا ظهرت رسالة «مصادر غير معروفة» اسمح بالتثبيت.
3. Tap **Install**. / اضغط **تثبيت**.

SHA-256: `7bc3e3198dbb5fcbbebbbb7821b359eaada679f1295691169a2ec2475e23807a`

The APK is signed with a development key: it installs normally but is not published on Google Play. / التطبيق موقّع بمفتاح تطوير: يُثبَّت بشكل عادي لكنه غير منشور على Google Play.

---

## What's new in 1.1

- **Normal Notes**: a clean, document-style editor, separate from the paper notebooks. It has rich text, checklists, images, stickers, tags, favorites, pinning, search and autosave, plus its own Home section and library.
- **Create New chooser**: pick a *Normal Note* or a *Notebook*. Books and stickers are one tap away.
- **Book design system**:
  - 11 categories (Classic Literature, Modern Fiction, Fantasy, Mystery, Adventure, Romance, Minimalist, Vintage, Academic, Personal Journal, Children's Books) with 22 cover templates.
  - A cover designer covering title, subtitle, author, fonts, 7 layouts, alignment, gradients, background image, cover picture, 13 illustrations, ornaments, borders, patterns, stickers, back-cover text, and spine style and color.
  - A rotatable 3D front/spine/back preview.
- **Guided book creation**, also used to edit a book later: category → template → cover → title & author → interior design → create.
- **Book interiors**: 11 themes with designed chapter openings, left/right running heads, outer page numbers and paper texture. The reader adds front/back/3D cover views and a moving page-turn highlight, and closing at the end shows the back cover.
- **KLAD Studio sticker maker**:
  - Make stickers from photos (crop to square, rounded, circle, heart or star; on-device background removal with an erase/restore brush), drawings, text, labels, emoji, shapes or KLAD art.
  - Add outline, shadow, glossy/sparkle/retro/holographic effects, captions and rotation.
  - Save them to a personal library with packs.
- **Stickers everywhere**: add them to notebooks, books, journals, sketchbooks and notes. On pages they can be moved, resized, rotated (with angle snapping) and layered (bring to front, send to back).

---

KLAD combines two experiences:

- **Notebook mode**: type with a rich-text editor or draw with your finger or a stylus on customizable digital paper.
- **Book mode**: design a cover, write chapters, then read your book with a realistic opening animation, page flipping and two-page spreads.

Everything is stored **on the device** and works **fully offline**. No account is required.

## Features

| Area | What you get |
| --- | --- |
| Onboarding | Animated splash, welcome screen, 4-step feature intro with the mascot *Pip*, profile setup (name, colour, favourite paper). Optional local account. |
| Home | Greeting, search, a "continue writing" card, quick-create tiles, recently opened notebooks, recently edited pages, categories, My Notebooks, My Books and Favorites. |
| Library | Grid and list views, sorting (edited, opened, created, title), filters (template, theme, tags, favorites, archived), nested folders, move, tags, duplicate, archive, trash with 30-day auto-purge. |
| Creation | 8 templates (Blank, Lined, Grid, Dotted, Journal, Sketchbook, Story Book, Custom Book) with live cover and page previews. Title, cover colours, patterns, stickers, cover image, title font, paper, background, writing font, page size and starting page count. All of it can be changed later from **Customize**. |
| Text editor | Bold, italic, underline, strikethrough, title/heading/subheading, alignment, bullet and numbered lists, indentation, text colour, highlight colours, 12 bundled fonts, font size, line spacing, quotes, dividers, undo/redo. When a page fills up, text continues on the next page. |
| Drawing | Ballpoint, fountain, marker, pencil and brush pens with pressure support, highlighter, stroke eraser, line, arrow, rectangle, ellipse and triangle (angle snapping, optional fill), lasso select / move / duplicate / delete, image insert / move / resize, undo/redo, two-finger pan and pinch-zoom, stylus-only mode. |
| Paper | 15 paper types (Plain, Cream, Lined, Wide-Ruled, College-Ruled, Grid, Small Grid, Dotted, Bullet Journal, Music Sheet, Cornell, Vintage, Aesthetic, Minimal, Dark). 46 backgrounds in 8 categories, custom colours and uploaded images, applied per page or to the whole notebook. |
| Pages | Add, delete, duplicate, drag-to-reorder, move to another notebook, bookmark, thumbnail overview (lazy-rendered), find in notebook. |
| Books | 7 themes (Classic Novel, Modern, Fantasy, Minimal, Vintage, Personal Journal, Children's Storybook) with matched typography, drop caps, running heads and page numbers. Chapters can be added, renamed, deleted and reassigned. |
| Reader | Animated cover opening, drag-to-flip pages with 3D leaf and shading, two-page spreads on wide screens, tap zones, keyboard arrows, page slider, go-to-page, chapter navigation. |
| Export | PDF of a notebook, book (optionally with the cover) or selected pages, in three quality levels. A single page as PNG. Sharing uses the Android share sheet; printing is available in browsers. |
| Settings | Light, dark or system theme. English or Arabic (with RTL layout). Default paper, font and page size. Haptics. Export quality. Storage usage. Backup and restore. Cleanup of unused images. App Lock. Erase all data. About. |

## Architecture

```
src/
  brand/        mascot + app-icon vector art (shared by UI and icon generator)
  design/       design data: papers, backgrounds, covers, fonts, templates, book themes
  db/           Dexie (IndexedDB) schema, repository, autosave engine, backup, live-query hooks
  editor/       TipTap extensions, rich-text page, ink engine (perfect-freehand), toolbars
  components/   design-system UI: sheets, dialogs, cover art, paper, page renderer, cards…
  screens/      onboarding, auth, home, library, create/customize, editor, pages, reader, …
  lib/          export (html-to-image + jsPDF), native bridges (Capacitor), assets, crypto
  store/        Zustand app store (settings, profile, toasts)
  styles/       design tokens (light/dark), components, page, editor and reader CSS
android/        Capacitor Android project (package id app.klad.notebook)
```

- **UI:** React 19, TypeScript and Vite. The design system is defined in `src/styles/tokens.css`: cream surfaces, coral, orange, lime and blue accents, Fredoka and Nunito type, 4 px spacing, and soft shadows.
- **Native shell:** Capacitor 9, with plugins for app/back button, haptics, filesystem, share, splash screen, status bar and keyboard.
- **One page renderer** (`PageView`) is used for thumbnails, the reader and PDF export, so exports match what you see.

### Data safety ("never lose work")

1. Every edit is written **synchronously** to a localStorage write-ahead log.
2. After a 500 ms debounce, the edit is committed to IndexedDB in a single **atomic transaction**. The log entry is cleared only after the commit succeeds, and a failed commit is retried.
3. Pending edits are flushed whenever the app is backgrounded or paused (`visibilitychange`, `pagehide`, Capacitor `pause`/`appStateChange`) and before switching pages.
4. On launch, any write-ahead log entry that is newer than the stored page is **replayed**, so edits survive a force-close.
5. The app requests persistent storage so Android won't evict it. Full JSON backup and restore is available in Settings.

## Development

```bash
npm install
npm run dev          # web dev server
npm run typecheck
npm test             # unit tests (Vitest + fake-indexeddb)
npm run build && npm run test:e2e   # end-to-end tests (Playwright, Pixel 7 viewport)
npm run icons        # regenerate launcher icons / splash from the vector mascot
```

### Building the Android APK locally

Requirements: JDK 21 and the Android SDK (platform 36).

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

## CI: GitHub Actions

`.github/workflows/android-build.yml` runs on pushes to `main` (and `claude/**` branches), on pull requests to `main`, and manually via **Run workflow**. It:

1. Installs dependencies and runs the typecheck, unit tests and end-to-end tests.
2. Sets up JDK 21 and the Android SDK, builds the web app and syncs it into Android.
3. Builds the **release APK**, runs the Android unit tests, and verifies the signature and package with `apksigner` and `aapt2`.
4. Uploads the APK as the **`KLAD-android-apk`** artifact (open the workflow run, then **Artifacts**).

### Signing

Without secrets, the release APK is signed with the CI runner's **debug key**. It installs fine on any device but:

- it can't be published to Google Play;
- each CI run may use a different debug key, so installing a newer build over an older one can fail with "package conflicts". Uninstall first (export a backup before you do).

For stable signing, add these repository secrets. The workflow will pick them up automatically:

| Secret | Value |
| --- | --- |
| `KLAD_KEYSTORE_BASE64` | `base64 -w0 klad-release.jks` |
| `KLAD_KEYSTORE_PASSWORD` | keystore password |
| `KLAD_KEY_ALIAS` | key alias |
| `KLAD_KEY_PASSWORD` | key password |

Create a keystore with:
`keytool -genkeypair -v -keystore klad-release.jks -alias klad -keyalg RSA -keysize 2048 -validity 10000`

## Known limitations

- Accounts are **local only**: the password is hashed with PBKDF2 and stored on the device. There is no cloud sync yet.
- Android WebView has no print dialog. On the device, export a PDF and print it from the share sheet or a PDF viewer.
- The eraser removes whole strokes; there is no pixel eraser.
- Text flow moves whole paragraphs. A single paragraph taller than a page is not split; the app tells you to add a page.
