# User journeys

First value is **the first successful command on a database of your own**.

| Journey | Before | Now |
|---|---|---|
| First visit | Animated landing page, claims without evidence | What it is, the code to use it, prices, and four limits to know before choosing |
| Compare prices | Pricing repeated the home page; overage hidden | Every limit side by side and what happens when it is reached |
| Sign up | Four fields | Name, email, password. The password rule is visible before typing |
| Confirm email | No clear next step, and the header still offered "Sign in" | "Create your first database" button |
| First database | Create a project, then a three-step form | One name. The project is created with it |
| First command | Several connection strings; password lost on refresh | One block with code for five tools, filled in, plus a command box on the same page |
| Come back | Told to start a project again | Overview shows problems first, then the next useful step, then the allowance |
| Lost password of a database | One click broke running apps | "Lost it? Get a new one", explained and confirmed |
| Allowance used up | Database stopped without a clear reason | Banner with the date it returns and a link to the plans |
| Change plan | Unclear prices, no fit check | Price and extra costs before confirming; refused with a reason if the databases do not fit |
| Cancel | Not possible in the app | Subscribers open Stripe's customer portal from Billing. Untested against real Stripe |
| Forgot account password | Worked | Same flow, shorter text. A used link offers a new one |
| Leave | No information | Settings points to the contact form |
| Something fails | Technical message | Plain message, "Try again", and the text you typed is kept |

## Critical path

`/` → `/signup` → email link → `/verify-email` → `/app` (name) → `/app/databases/:id` (copy, run a command)

In the test environment the scripted journey reaches a working command in two forms and one email. The database was ready within about ten seconds of being requested on the test machine; production was not measured.

## What adapts to the person

- Overview: create form when there is nothing, "Connect to …" while a database is unused, nothing extra once it is in use.
- Databases that are paused or failing are listed first.
- Buttons someone's role cannot use are not shown, and the page says who can.
- The contact form is filled in with the name and email of signed-in people.
- The header shows "Dashboard" when signed in. Links from before signing in are remembered.
