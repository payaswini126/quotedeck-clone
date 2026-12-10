# Coverly: every plan, one link, signed

> **Educational clone.** Coverly is a portfolio project inspired by **[QuoteDeck](https://quotedeck.app/)**, a quoting, CRM and enrollment platform for independent health and life insurance agents. I found it on **[TrustMRR](https://trustmrr.com/)** (listing: **https://trustmrr.com/startup/quotedeck-llc-1**). It is not affiliated with or endorsed by QuoteDeck. All code, copy, the name "Coverly", the logo and the artwork are my own. I did not copy any logos, images, trademarks or text from the original.

## What the original does

QuoteDeck lets an independent agent quote health, Medicare, dental, vision and life cover for a client, keep the client in a CRM pipeline and send them one branded quote link instead of a pile of PDFs and screenshots. This clone rebuilds that loop end to end: intake, rating, subsidy, quote link, client choice and e-signature, then the follow-up tasks.

## Why it matters

**24.3 million people** selected an ACA Marketplace plan during the 2025 Open Enrollment Period ([CMS, Health Insurance Exchanges 2025 Open Enrollment Report](https://www.cms.gov/files/document/health-insurance-exchanges-2025-open-enrollment-report.pdf): 24,319,713 plan selections). The price a family actually pays depends on every member's age, the ZIP code, tobacco use and household income against the federal poverty line, so agents spend a lot of time redoing the same maths and pasting results into emails.

## Live demo

**https://quotedeck-clone.vercel.app** (the expected URL once the repo is imported on Vercel)

You don't need to sign up. Each browser gets its own agency workspace (agent "Rosa Delgado") with six SYNTHETIC households spread across the pipeline.

## Features

- **Live subsidy calculator** on the landing page, using the same rating engine as the app.
- **Household rating.** Premiums use the **CMS federal default age curve** (age 21 = 1.000, 64 = 3.000, children 0–14 = 0.765), a synthetic area factor by ZIP region and a 1.2 tobacco load. As the ACA rating rules require, only the **three oldest children under 21** are charged.
- **Premium tax credit.** Household income is compared with the **2025 HHS poverty guidelines** ($15,650 plus $5,500 per extra person), and the expected contribution comes from the **2026 applicable percentage table in IRS Rev. Proc. 2025-25** (2.10% to 9.96% of income, only between 100% and 400% FPL). The credit is the **second-lowest-cost silver plan** minus that contribution, capped at each plan's premium.
- **Quote builder.** Tabs per line of cover (health, Medicare Supplement / Advantage, dental, vision, term life), a metal filter, sorting by monthly price, deductible or out-of-pocket max, a side-by-side compare table and a personal message.
- **One branded quote link** (`/q/<token>`, an unguessable 72-bit token) with the agent's name, agency, phone and NPN. The client picks one plan per line (or skips a line), sees the monthly total after credits, types their name to e-sign and gives consent. The first open is recorded as "viewed".
- **Pipeline CRM.** A kanban board (New lead → Quoted → Enrolling → Enrolled / Lost) with drag-and-drop and an accessible stage menu, client intake with a household editor, notes, tasks and an activity timeline.
- **Automation.** A new client gets an intro-call task. Sending a quote moves a lead to Quoted and adds a follow-up. A signature moves the client to Enrolling and creates one "Submit application" task per carrier. Enrolled clients close those tasks.
- **Book of business.** Premium in force, open pipeline, an estimated monthly commission (illustrative rates), open deals, tasks due and win rate.

### Design and motion

The look is a bright, tactile "deck of cards" (Refero families: *Neo-brutalist*, *Playful & colorful*, *SaaS dashboard*). It uses an off-white dotted background, plum ink outlines with offset shadows, and lime, teal, pink, periwinkle and yellow blocks, with Unbounded headlines, an Instrument Serif italic word, DM Sans body text and Martian Mono HUD labels.

- An interactive canvas hero, **deal the quote**. A deck of plan cards fans toward the cursor. Drag the top card and throw it (or tap, or press Enter) to deal the next plan, and the HUD shows the top card and its price. Scrolling spreads the hand out like a comparison table.
- Mono HUD labels, an edition tag, directions, a "Scroll to continue" cue, rise/blur reveals, clip-path wipes, a tilted marquee, a frosted nav that shrinks on scroll, View Transitions on pipeline changes, tilt cards, magnetic buttons and popping numbers.
- WCAG AA contrast, a skip link, labelled controls, keyboard-friendly stage menus as an alternative to drag-and-drop, a responsive layout and full `prefers-reduced-motion` support.

The motion helpers are my own small implementations of patterns from the open-source [motion-primitives](https://motion-primitives.com/) library and components seen on [21st.dev](https://21st.dev/). I didn't copy any third-party component code. Smooth scroll is [Lenis](https://lenis.darkroom.engineering/) and animation uses [Motion](https://motion.dev/).

## Tech stack

| Layer | Tech |
| --- | --- |
| Client | React 18, TypeScript, Vite, React Router, Motion, Lenis, HTML Canvas, plain CSS |
| Server | Node 24, Express 4, Zod validation |
| Storage | SQLite via Node's built-in `node:sqlite`, at `/tmp/coverly.db`, seeded per workspace on first use |
| Logic | Age-curve rating, FPL and premium tax credit, quote tokens, e-sign and pipeline automation (`server/src/rating.ts`, `catalog.ts`, `core.ts`) |
| Tests | Vitest + Supertest (age curve, child cap, applicable percentage, subsidy, quote → sign flow, validation, workspace isolation) |
| Hosting | Vercel: static client plus one Express serverless function at `/api` |

## Run locally

```bash
npm install
npm run dev        # API on :4313, web on :4393 (proxies /api)
npm test           # server tests
npm run lint       # type-check client + server
npm run build      # builds the client to client/dist
```

You don't need any environment variables. `.env.example` lists the optional `PORT` and `SQLITE_FILE`.

### API

`GET /api/health` · `GET /api/plans` · `POST /api/price` · `GET /api/pipeline` · `POST /api/clients` · `GET /api/clients/:id` · `PATCH /api/clients/:id` · `POST /api/clients/:id/stage` · `POST /api/clients/:id/tasks` · `PATCH /api/tasks/:id` · `POST /api/quotes` · `GET /api/q/:token` · `POST /api/q/:token/accept` (agent routes use the `x-workspace` header; the `/api/q/*` routes only need the token)

## Deploy on Vercel

Import the repo with **Framework Preset: Other**, **Root Directory** left empty (`./`) and no build, output or install overrides. `vercel.json` sets everything (`npm run build` → `client/dist`, `/api/*` → the Express function). No env vars are needed. SQLite lives in the function's `/tmp`, so a fresh instance starts again from the seed data.

## Screenshots

| Landing (desktop) | Landing (mobile) |
| --- | --- |
| ![Landing desktop](docs/screenshots/landing-desktop.png) | ![Landing mobile](docs/screenshots/landing-mobile.png) |

| Subsidy calculator | Pipeline |
| --- | --- |
| ![Calculator](docs/screenshots/calculator.png) | ![Pipeline](docs/screenshots/pipeline.png) |

| Quote builder | Client's quote link | After signing |
| --- | --- | --- |
| ![Builder](docs/screenshots/quote-builder.png) | ![Quote link](docs/screenshots/quote-link.png) | ![Client after](docs/screenshots/client-after.png) |

## Data

**All carriers, plans and base rates are SYNTHETIC.** Juniper Health, Northstar Mutual, Bluebird Care, Harbor Life, Smile Co-op Dental and ClearView Vision are made-up names, and the clients are fictional. The rating *rules* follow public sources: the CMS federal default age curve, the 2025 HHS poverty guidelines and the 2026 applicable percentage table in IRS Rev. Proc. 2025-25 (the original ACA schedule, without the temporary enhanced credits of 2021–2025). Commission rates are illustrative. This is a demo, not insurance advice, and nothing is sent to a real insurer.

---

Built by **Payaswini N** ([GitHub](https://github.com/payaswini126) · [Portfolio](https://payaswini-portfolio-seven.vercel.app/)) as an educational clone. Credit for the original product goes to [QuoteDeck](https://quotedeck.app/).
