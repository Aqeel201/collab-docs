# AI Workflow Note

## Tools used
- Google Antigravity (Gemini-based coding agent) for scaffolding, API routes, editor and fixes
- A chat assistant for planning the timebox, scope cuts and step-by-step prompts

## How I worked
I split the build into small steps and asked the agent to stop after each step so I could run and verify it myself before moving on. I committed after each verified step.

## Step 1: Scaffold
- AI generated the Next.js + Prisma + Tailwind + Vitest setup, the schema (User, Document, DocumentShare), the seed script and a cookie-based user switcher.
- AI changed `db:seed` to `prisma db seed` so `.env` loads before seeding.
- Problem: the first `db:push` failed with P1001 because `.env` still had placeholder host values. I spotted it from the host name in the error, fixed `.env`, and the push worked.
- Verified: db push OK, 3 users seeded, user switch persists after refresh.
- Decision: mock auth with seeded users instead of real login, to keep time for the editor, upload and sharing.

## Step 2: Editor and import
- AI built the document API, TipTap editor with toolbar, 800 ms debounced autosave and .txt/.md import (marked + TipTap generateJSON).
- I asked for access logic as pure functions (`canAccess`, `isOwner`) in `access.ts` so it can be unit tested.
- Install and build were blocked because my running dev server locked Prisma files. I stopped dev, rebuilt and verified.
- Verified: create, rename, formatting persists after refresh, .md import, Bob gets Access denied on Alice's doc.

## Bug I caught while testing
- Applying H1 then Bullet list removed the heading and the bold, because TipTap's listItem only allows paragraphs by default.
- I asked the AI to fix it: it allowed headings inside list items and kept marks on toolbar clicks.
- I re-tested: a bulleted bold H1 plus a normal list and italic text all persist after refresh.

## Step 3: Sharing and tests
- AI built owner-only sharing API (GET/POST shares, DELETE share) with 400/403/404/409 handling, a Share panel, and Owner / "Shared with you by" badges.
- I asked for 5 Vitest tests on the pure access functions (owner, shared user, non-shared user, missing user/doc, isOwner). All pass with `npm test`.
- I asked the AI to scan for hardcoded localhost URLs and extra env vars before deploying; none found.
- Build failed once with EPERM because the dev server locked the Prisma engine on Windows; stopping dev fixed it (same issue as Step 2).
- Verified by hand: Alice shares with Bob, Bob sees and edits it, Alice removes Bob, Bob gets Access denied.

## Deploy
- Pushed to GitHub and deployed on Vercel; added DATABASE_URL and DIRECT_URL as Vercel environment variables (kept `.env` out of git).
- First deploy built fine but returned errors at runtime until the env vars were added and it was redeployed.

## What I would do differently
- Set up Vercel environment variables and write the access tests earlier; both came late and caused small surprises.
- Keep the dev server stopped before building on Windows to avoid Prisma file locks.

## How I verified correctness
- Ran each step locally and tested the main flow by hand after every change
- `npm run typecheck` and `npm run build` before each commit
- 5 Vitest tests for access control (`npm test`)
- Checked the live Vercel URL with all three demo users after deploy
