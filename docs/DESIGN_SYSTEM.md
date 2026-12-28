# JoStrix interface

The database stack appears in the mark, the landing diagram and onboarding. Use geometric line icons at 16–24 px. Keep data, warnings and forms on quiet surfaces. Avoid invented usage figures, customer quotes or performance promises.

## Tokens

Source values live in `apps/web/app/globals.css`. Tailwind resolves the semantic names. CSS follows the OS on initial load. The root script applies a saved choice before paint. Use the monitor button in the footer to resume system mode.

| Role | Light | Dark |
|---|---|---|
| Canvas and navigation | #F7F7F3 | #101113 |
| Surface and tooltip | #FEFEFA | #191B1E |
| Recessed code | #EEEFEB | #0D0E10 |
| Input | #FFFFFD | #111214 |
| Heading | #17191B | #F6F6F3 |
| Body | #44484C | #C5C7CA |
| Secondary and placeholder | #5D6266 | #A3A6AD |
| Divider | #D8D9D4 | #303236 |
| Control border | #838681 | #71767E |
| Brand artwork | #EC521B | #FF7237 |
| Accent text | #B33B0D | #FF8956 |
| Primary / label | #C13E0B / #FFFFFF | #FF773D / #190E08 |
| Hover / selected | #E9EAE5 / #E4E5E0 | #24262A / #2B2D32 |
| Focus | #A2370B | #FF9968 |
| Success | #116646 | #75DFB2 |
| Warning | #794C00 | #FFD082 |
| Danger | #AC1C34 | #FF9CA5 |
| Information | #28568E | #9DCAFF |
| Charts | #147663 | #60D4BA |

Use surface and ink for secondary controls. Status surfaces mix 8–9% of the foreground into surface. Selected navigation uses a 10% brand tint. Always include a written status. Chart tracks use 16% chart colour. Disabled controls use half opacity. Backdrop is #090A0CB3. Skeletons alternate hover and inset.

## Scale

- Local Geist variable sans for interface text. Geist Mono for code, axes and technical labels. Tabular figures for monetary, usage and count data. Both fonts come from the installed Next package. Recheck the font paths when upgrading Next.
- Display 38–88 px, page 44–72, workspace 28–36, section 32–46, panel 18–24. Reading text 16–20, controls and rows 14–16, captions 12–13. Headings use tighter tracking and 1.01–1.2 line height.
- Use 4 px increments, generally 8–12 inside a control, 16–24 between groups and 32–48 for larger divisions. Public content caps at 1248 px. Desktop sidebar starts at 1024 px. Table records reflow to labels at a container width of 680 px. Compare plans by row on narrow screens.
- Controls have 7 px corners, panels 12. Preserve focus, field errors and a touch area near 44 px. Test long names, data limits and a 320 px phone.
- Use short colour changes, 160–220 ms feedback, 260–280 ms panels, 480 ms meters and slow independent motion on the diagram. The pause checkbox stops the illustration. Reduced motion removes animation, smooth scrolling and transitions.
- Public metadata uses https://jostrix.com by default. Set NEXT_PUBLIC_SITE_URL at build time to change it. Keep canonical routes and the seven sitemap entries in sync. Dashboard and account screens stay out of search.
