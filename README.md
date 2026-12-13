# Frontend repair lab

[View Bari Khan’s portfolio](https://bari-khan-portfolio.pages.dev/) · [Try the interactive before and after](https://2024cs37-bari.github.io/frontend-repair-lab/)

Switch between two versions of the same interface to see how a mobile layout, keyboard navigation and form validation change. For a larger project, explore [Clarity Career’s bilingual site and editing dashboard](https://bari-khan-portfolio.pages.dev/work/ops-dashboard/).

## Open

Open `index.html` directly in a browser, or run a free local static server from the repository directory:

```sh
python3 -m http.server 4187 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:4187/`.

All assets are local. There are no packages, external fonts, analytics, API calls, storage, or form deliveries. Form values remain in the page's inputs until reset or closed. Browser autofill, if enabled, is controlled by your browser.

## What to try

1. At a 390px or 320px viewport, select **Before**. The fictional product has a fixed minimum width and causes horizontal page overflow. Select **After**; the cards stack and the page fits the viewport.
2. In **Before**, Explore is a pointer-only label absent from the Tab order. In **After**, Tab to Explore and use Enter or Space to open it. Tab to Plans or Contact. Escape closes the panel and returns focus to Explore. Moving focus outside the panel closes it.
3. In **Before**, submit an empty name and `not-an-email`; the demo reports that the unchecked values were accepted locally. In **After**, submit the same input: field-specific messages appear, invalid fields are marked, and focus moves to the first error. Valid input produces a local-check result, explicitly stating that nothing was sent or saved.

## Verification

`verify.cjs` checks observable behavior in Chromium and records screenshots and a JSON report in `evidence/`. It uses Playwright if it is already installed; it does not install or download anything.

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.js node verify.cjs
```

The script starts and closes a temporary loopback-only static server itself. If the installed Playwright version has no matching browser binary, set `CHROMIUM_EXECUTABLE` to an existing Chromium executable.

Verified on 2026-12-12 in Chromium 156.0.8078.4: all 15 checks passed, including 320px, 390px, 768px, and 1440px layouts. Screenshots and exact results are in `evidence/`. Firefox, Safari, screen readers, and a full WCAG audit were not run.

The public GitHub Pages version was also checked in Chromium on 2026-12-12. The page, stylesheet, and script returned HTTP 200; mobile layout, keyboard interactions, and local validation worked. See `evidence/live-verification.json` for the tested URL and results.
