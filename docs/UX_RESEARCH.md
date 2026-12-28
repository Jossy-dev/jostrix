# UX research

Read on 28 December 2026, before changing the product. Each entry says what kind of evidence it is, because much
writing about onboarding and pricing is marketing. Visual design was out of scope.

**Evidence grades:** `A` measured by the author with users or a stated sample · `B` vendor or company data, method not
fully described · `C` expert opinion · `D` anecdote.

## What we concluded

| # | Conclusion | Based on | What it changed in JoStrix |
|---|---|---|---|
| 1 | People scan. Short, plain, factual text beats promotional text. | 8, 9 | Copy removed or shortened on every page; unverifiable claims deleted |
| 2 | An empty screen must say that it is empty and link to the task that fills it. Never show it while loading. | 1 | Separate loading, error and empty states everywhere |
| 3 | Confirm only actions with serious consequences. Name the object and the effect, and put the verb on the button. | 2, 3, 26 | Confirmation for password rotation, key revocation, deletion and plan changes; none for harmless actions |
| 4 | Keep destructive actions away from everyday ones. | 3 | "Rotate password" and "Delete" moved to a settings area of the database page |
| 5 | Upfront tutorials are skipped. Help belongs where the task happens. | 6, 7 | No tour. The overview shows one next step, computed from the account's real state |
| 6 | Do not ask for what is not needed yet. | 12, 24, 13 | Project and database creation need one name each. Region and engine questions are gone while there is one option |
| 7 | Length is the only password rule worth enforcing; state it before typing and let people see the password. | 15, 16 | Kept: 10 characters, hint always visible, show/hide button |
| 8 | Pricing is understood when the unit is familiar and prices are complete. | 25, competitors | A real pricing page with limits, overage rates and what happens at a limit |
| 9 | "Activated" should mean the customer got value, not that they signed up. | 21, 22, 28 | First value is defined as the first successful command, and the overview tracks it |
| 10 | Developers judge a product by the first working call. | 27, 28 (opinion only) | A quickstart that works with copy and paste, and ready-to-run snippets on the database page |
| 11 | Speed targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile. Feedback after 1 s, progress after 10 s. | 10, 20 | Measured before and after, see `FUNCTIONAL_TEST_RESULTS.md` |

## Articles

### Nielsen Norman Group

1. [Designing Empty States in Complex Applications](https://www.nngroup.com/articles/empty-state-interface-design/) `C`: a blank panel does not say whether it is loading, broken or empty.
2. [Confirmation Dialogs Can Prevent User Errors](https://www.nngroup.com/articles/confirmation-dialog/) `C`: overuse teaches people to click through them.
3. [Consequential Options Close to Benign Options](https://www.nngroup.com/articles/proximity-consequential-options/) `C`: row actions and overflow menus are common places for slips.
4. [Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/) `C`: near the source, plain, with a way to fix it, and without losing input.
5. [10 Design Guidelines for Reporting Errors in Forms](https://www.nngroup.com/articles/errors-forms-design-guidelines/) `C`: beside the field, not before the person has finished typing.
6. [Onboarding Tutorials vs. Contextual Help](https://www.nngroup.com/articles/onboarding-tutorials/) `C`: tutorials pushed at people are skipped and forgotten.
7. [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) `C`: two levels at most.
8. [How Users Read on the Web](https://www.nngroup.com/articles/how-users-read-on-the-web/) `A` (1997, sample not on the page): 79% of test users scanned new pages.
9. [Concise, Scannable, and Objective](https://www.nngroup.com/articles/concise-scannable-and-objective-how-to-write-for-the-web/) `A`: 51 people in the measured study; text that was all three scored 124% better on usability than the promotional version. One travel site, lab tasks.
10. [Response Times: The 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/) `C`: 0.1 s, 1 s and 10 s.
11. [Website Forms Usability](https://www.nngroup.com/articles/web-form-design/) `C`, citing one CHI 2014 study: short, one column, optional fields marked.
12. [4 Principles to Reduce Cognitive Load in Forms](https://www.nngroup.com/articles/4-principles-reduce-cognitive-load/) `C`
13. [Menu-Design Checklist](https://www.nngroup.com/articles/menu-design/) `C`: visible navigation on desktop, current location marked.
14. [Tooltip Guidelines](https://www.nngroup.com/articles/tooltip-guidelines/) `C`: nothing needed for the task may live only in a tooltip.
15. [Password Creation](https://www.nngroup.com/articles/password-creation/) `C`

### Baymard Institute (online shops, so only partly transferable)

16. [Unnecessarily Complex Password Requirements](https://baymard.com/blog/password-requirements-and-password-reset) `A`: strict rules mostly cause failed sign-ins later.
17. [Usability Testing of Inline Form Validation](https://baymard.com/blog/inline-form-validation) `A`: validate on leaving the field and clear the error as soon as it is fixed.
18. [Mark Both Required and Optional Fields](https://baymard.com/blog/required-optional-form-fields) `A`

### Speed (Google)

19. [Why Core Web Vitals matter](https://web.dev/case-studies/vitals-business-impact) `B`: company-reported results. Vodafone Italy reports 31% better LCP and 8% more sales in a server-side test. Other cases changed several things at once.
20. [Web Vitals](https://web.dev/articles/vitals) `C`: the targets above. Lighthouse cannot measure INP; that needs real visitors.

### Activation, retention and pricing

21. [What is a good activation rate](https://www.lennysnewsletter.com/p/what-is-a-good-activation-rate) `B`: survey of 500+ self-selected readers. SaaS average 36%, median 30%. Setting the milestone at sign-up is the most common mistake.
22. [Time to value](https://amplitude.com/blog/time-to-value-drives-user-retention) `B`: 2,600+ companies; 69% of products strong at 7-day activation were also strong at 3-month retention. A correlation.
23. [Onboarding metrics](https://userpilot.com/blog/saas-onboarding-benchmarks/) `B`: 37.5% average activation over 62 companies. The vendor sells onboarding software.
24. [ProductLed onboarding framework](https://productled.com/blog/user-onboarding-framework) and [Appcues onboarding practices](https://www.appcues.com/blog/user-onboarding-best-practices) `C`: cut or delay every step that is not critical. Several numbers in both have no source and were ignored.
25. [30 Hours of Pricing Page Testing](https://www.process.st/saas-pricing-page-design/) `A` (2016): 30 pages, 90 sessions. The clearest page used a familiar unit per plan; the weakest used an unfamiliar one.
26. [How To Manage Dangerous Actions](https://www.smashingmagazine.com/2024/09/how-manage-dangerous-actions-user-interfaces) `C`

### Developer experience

27. [Why Developers Drop Off Before Their First API Call](https://dev.to/builtfordevs/why-developers-drop-off-before-their-first-api-call-and-how-to-fix-it-h8a) `C`: show output before asking for setup. No data.
28. [7 Developer Experience Metrics](https://nordicapis.com/7-developer-experience-metrics-to-track/) `C`: measure the first real success, not only the first call.

**Could not be read:** three CXL articles (the site refuses automated reading) and one Mixpanel article (removed).
Growth.Design was reachable only as an index of case studies. No published experiment on usage-price transparency was found.

## Comparable products

As stated on each vendor's own page on 28 December 2026. Prices change; check before quoting them.

| Product | Free plan | Paid entry | Worth noting |
|---|---|---|---|
| [Upstash](https://upstash.com/pricing/redis) | 250 MB, 500K commands a month | $0.20 per 100K commands, or fixed from $10 | Budget cap, emails at 70% and 90%. States what happens at each limit |
| [Redis Cloud](https://redis.io/pricing/) | 30 MB | from $5 a month | [Quickstart](https://redis.io/docs/latest/operate/rc/rc-quickstart/) suggests a database name |
| [Aiven for Valkey](https://aiven.io/docs/products/valkey/get-started) | Yes, limited, region not selectable | not shown on the page read | Asks less on the free plan |
| [DigitalOcean](https://www.digitalocean.com/pricing/managed-databases) | None for Valkey | $15 a month | One price per size |
| [Render Key Value](https://render.com/docs/key-value) | No persistence | by size | Customer picks the eviction policy; the docs say which one suits a cache or a queue |
| [Railway](https://docs.railway.com/guides/redis) | None stated | by usage | One-click template; private by default |
| [Heroku Key-Value Store](https://devcenter.heroku.com/articles/heroku-redis) | None | $3 a month, 25 MB, no persistence | States connection limits per plan |
| [Dragonfly Cloud](https://www.dragonflydb.io/pricing) | Trial | $36 a month | Price calculator |
| [AWS ElastiCache](https://aws.amazon.com/elasticache/pricing/) | Credits for new accounts | by GB-hour and request unit | Unfamiliar unit, hard to estimate |
| [Google Memorystore](https://cloud.google.com/memorystore/valkey/pricing) | None | by node-hour | Billed whether used or not |

Momento's pricing page now covers a different product and was left out.

## Complaints about products like this

- **Idle workers use up command allowances.** Three public pull requests describe job queues (BullMQ) that poll while idle: a [$24.61 monthly bill](https://github.com/Gougey/askapeer/pull/226), [a free allowance used up in six days and the database suspended](https://github.com/AaraikAI/ComplyEasyAI/pull/669), and [about 120K commands a day from seven idle workers](https://github.com/rich3524-cyber/LYRA/pull/119). `D`. JoStrix counts commands too, so the docs now say this openly.
- **Free data that disappears.** Redis Cloud [deletes free databases after 14 days without traffic](https://support.redislabs.com/hc/en-us/articles/33138489404818-Free-Redis-Cloud-Database-Deleted-Due-to-Inactivity) and cannot restore them; Render's free instance loses data on restart. Customers look for this in the docs, so JoStrix states what it does.
- **Cancelling.** The one detailed negative [Trustpilot review of Upstash](https://www.trustpilot.com/review/upstash.com) (three reviews in total) is about repeated charges after a downgrade with no visible way to cancel. `D`

The search found no large, independent body of reviews. G2 refuses automated reading.
