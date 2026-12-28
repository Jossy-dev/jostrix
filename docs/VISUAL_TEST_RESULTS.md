# Visual and interaction checks

28 December 2026 · [Route checklist](REDESIGN_PROGRESS.md) · [Design system](DESIGN_SYSTEM.md) · [Visual research](DESIGN_RESEARCH.md)

## What was rendered

Inspected the original desktop homepage and the redesign in the in-app browser on localhost. The original first screen paired a heading with static code. The revised version pairs the action with a diagram and moves the examples into a keyboard-operated client selector. Both screenshots were displayed in the work session. Browser policy blocked exporting the JPEG downloads, so the images are not embedded here.

Tested the public and account pages, 404 and the workspace components with local browser frames. Dashboard routes were rendered with a temporary isolated React Query fixture and the real components. The fixture included 12 sample databases, a long name, failed, suspended and provisioning statuses, empty onboarding, sample charts, billing and admin data. This was a presentation test. No authentication changes, customer data, messages, payments or live database mutations. Removed the fixture, review pages and test assets.

## Results

- Home and simulated database detail had no horizontal page overflow at 320, 360, 375, 390, 414, 768, 844 landscape, 1024, 1280, 1440 and 1920 CSS pixels. Public and account page sets also ran at 320 dark and 1280 light, then 375 light and 1280 dark. Workspace checks included 320 light, 375 dark, 1280 dark and 1440 light.
- Initial axe scans flagged the offscreen quickstart label during a fade. Changed the scroll reveal to translation alone. The repeat at 375 light and 1280 dark completed across all public views with no reported violations under the WCAG A/AA rules selected. Home also cleared at the original widths. The simulated workspace scans reported none. Automated coverage cannot establish complete accessibility.
- Text contrast ratios in light / dark were 16.41 / 17.45 for primary text, 5.74 / 7.75 for muted text on canvas, 5.51 / 8.06 for accent text and 5.30 / 7.18 for the main button. Field outlines measured 3.68 / 4.10. Chart strokes against surface measured 5.46 / 9.55.
- Fixed the narrow free-plan note, wrapping Run button, clipped form fields, hidden snippet tabs and mobile menu page displacement. Escape restores focus to the trigger. Outside click dismisses the menu. Copy feedback resets when switching language and the clipboard fallback checks whether the browser accepted the copy.
- Verified light/dark switching, persistence on navigation, system reset, animation pause, opening and closing mobile navigation, Docs navigation, Python selection, arrow switching to redis-cli, Copied feedback, pricing FAQ, signed-out plan redirect to sign-in with Billing preserved, registration and login errors, password visibility, recovery validation, back to login and brand navigation.
- With sample data, searched for a single matching database, opened New database, checked initial focus and Escape restoration with search retained, switched to 24 hours and bandwidth, expanded ten rows to twelve, opened the Fixed plan summary and cancelled without submitting. No live provisioning or payment.
- The initial preview had stale webpack chunks when the baseline production build shared its output directory. Restarting through the Next configuration change restored hydration. Final production builds ran in a clean temporary project copy with the same installed dependencies and a separate output directory. No persistent test routes. Console history on reused reference tabs included an external identity-provider warning. A complete clean-console sweep was not established.

## Performance and release checks

Local development preview with a browser PerformanceObserver, unthrottled. At 375 px the final observed LCP was 1.436 s, layout shift 0 through menu opening and dismissal and slowest observed event 80 ms. At 1280 px LCP was 0.516 s with no initial shift. These are small local samples. They are not field INP or equivalent to the previous throttled Lighthouse run.

| First-load JS from Next build | Handoff | Final |
|---|---:|---:|
| Home | 118 kB | 120 kB |
| Pricing | 118 kB | 118 kB |
| Quickstart | 129 kB | 120 kB |
| Overview | 145 kB | 146 kB |
| Database detail | 149 kB | 148 kB |
| Usage | 238 kB | 237 kB |

- Monorepo type checking, lint and tests passed. 162 tests passed and seven were skipped. Repeated the 48 web tests and web type check after refinements.
- Isolated web production build passed with 31 static pages. Build warnings concern the age of browser support data and Next plugin detection in the existing ESLint config.
- Checked all seven sitemap entries against generated canonicals, favicon and social metadata. Parsed WebSite/WebApplication and FAQ JSON-LD. Verified noindex on representative account and workspace output. Inspected the 1200 × 630 share image. The browser opened the ICO as a 48 × 48 image. ICO also contains 16 and 32 px versions. SVG, Apple touch, manifest and PNG icons are included.
- Unverified areas include real email links, sign-in success, authenticated mutations, live challenge submission, Stripe, physical phones, browser autofill, screen readers, full browser zoom, cross-browser and production Lighthouse checks. No deployment.
