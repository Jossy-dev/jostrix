# JoStrix design references

Read alongside [the product handoff](DESIGN_HANDOFF.md). The [requested post](https://x.com/Jackmudr/status/2136139188940710142) opened in the browser. Its useful constraint here was to choose a spacing system and grid appropriate to the task. No separate mood board was present in the project.

## Directions considered

| Direction | Type, image and motion | Decision |
|---|---|---|
| Editorial | Paper/ink, book serif, narrow reading column, still technical sketches with short entrances | Fits longer docs. Loses some precision in the console. |
| Utility | Soft grey/graphite, mono labels, code first, compact lists, state changes only | Good inside the workspace. Weak product introduction. |
| Hardware | Warm white/charcoal, orange edges, variable sans, wide split composition, moving isometric layers | Selected. The three layers link the favicon to the engine diagram. Motion moves to feedback inside the app. |

## Product references

Reviewed rendered homepage references through screenshot search. These links identify the products. The screenshots represent various editions of their sites.

- [Resend](https://resend.com), [Neon](https://neon.com), [Raycast](https://raycast.com) — a single material object or repeated visual unit can carry a brand. Used a drawn stack with moving traces.
- [Linear](https://linear.app), [PlanetScale](https://planetscale.com), [Railway](https://railway.com) — product detail creates density. Used working code examples and actual plan limits.
- [Vercel](https://vercel.com), [Supabase](https://supabase.com), [Clerk](https://clerk.com) — short headings and distinct secondary actions. Moved the composition off centre.
- [Stripe](https://stripe.com), [Render](https://render.com), [Fly.io](https://fly.io) — asymmetric art and clear reading order. Kept the illustration away from the heading.
- [Upstash](https://upstash.com), [Turso](https://turso.tech), [GitHub](https://github.com) — restrained navigation and one main route into a developer tool.

## Paid template previews

Visually compared marketplace previews in the [Framer gallery](https://www.framer.com/marketplace/templates/categories/saas/). No template code or assets were used.

- [Platform](https://www.framer.com/marketplace/templates/platform/), [Veyro Pro](https://www.framer.com/marketplace/templates/veyro-pro/), [second-shift](https://www.framer.com/marketplace/templates/second-shift/) — accent restraint, dark edges and scale.
- [NeurFlo](https://www.framer.com/marketplace/templates/neurflo/), [Agent Ops](https://www.framer.com/marketplace/templates/agent-ops/), [HyperConvert](https://www.framer.com/marketplace/templates/hyperconvert/) — how much UI detail survives a small preview.
- [Sola](https://www.framer.com/marketplace/templates/sola/), [ZenFlo](https://www.framer.com/marketplace/templates/zenflo/), [Vectura](https://www.framer.com/marketplace/templates/vectura/), [Pacemark](https://www.framer.com/marketplace/templates/pacemark/) — compare centred artwork with left-aligned reading columns. Photography would add little here.

## System and motion references

[Carbon](https://carbondesignsystem.com/elements/spacing/overview/) informed density and scale. [Ant](https://ant.design/docs/spec/layout) informed proportion and gutters. [Fluent](https://fluent2.microsoft.design/layout) informed control alignment. [Atlassian](https://atlassian.design/foundations/spacing/) and [Spectrum](https://spectrum.adobe.com/page/spacing/) informed spacing tokens and proximity.

Reviewed example descriptions and techniques from Motion. Interaction checks were on JoStrix itself.

- [Depth](https://motion.dev/examples/js-fx-depth-deck), [stack](https://motion.dev/examples/js-card-stack), [path drawing](https://motion.dev/examples/js-use-transform) and [particle orb](https://motion.dev/examples/react-particle-orb) informed the separated planes and animated packets.
- [Sheet](https://motion.dev/examples/js-sheet-modal), [skeleton](https://motion.dev/examples/react-animate-suspense-pop-layout) and [long press](https://motion.dev/examples/js-press-hold) informed drawer directions and timing. Destructive actions retain their explicit confirmation.
- [Text mask](https://motion.dev/examples/react-split-text-mask), [typewriter](https://motion.dev/examples/js-typewriter-change-content) and [spring follow](https://motion.dev/examples/js-multifollow-pointer-with-spring) were considered. The heading and actionable controls remain immediately readable and stationary.
