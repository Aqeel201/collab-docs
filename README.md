# Collab Docs

A lightweight collaborative document editor: create, edit, format, import, and share documents with clear Owned vs Shared access.

**Live demo:** https://collab-docs-mu-six.vercel.app
**Walkthrough video:** https://www.loom.com/share/9132e44017c14373a81eaf39d17e55b0

## Demo users (mock auth)
No passwords. Use the user switcher in the header.
| User | Email |
|---|---|
| Alice | alice@demo.com |
| Bob | bob@demo.com |
| Aqeel | aqeel@demo.com |

Try it: as Alice create a doc → Share with bob@demo.com → switch to Bob → the doc appears under "Shared with me".

## Features
- Create, rename, and edit documents (bold, italic, underline, H1/H2, bullet and numbered lists) with TipTap
- Autosave (800 ms debounce), persisted in Postgres
- Import `.txt` and `.md` files as new documents
- Share by email; owner can remove access; non-owners get "Access denied"
- Owner / Shared badges on the document list
- Validation and errors: 400 (bad input), 403 (not owner), 404 (unknown user/doc), 409 (already shared)

## Tech stack
Next.js (TypeScript, App Router) · TipTap · Prisma · Neon Postgres · Tailwind CSS · Vitest · Vercel

## Run locally
```bash
git clone https://github.com/Aqeel201/collab-docs.git
cd collab-docs
npm install
# create .env with DATABASE_URL and DIRECT_URL (Postgres)
npm run db:push      # create tables
npm run db:seed      # add demo users
npm run dev
```
Open http://localhost:3000

## Environment variables
| Name | Purpose |
|---|---|
| DATABASE_URL | Pooled Postgres connection (app runtime) |
| DIRECT_URL | Direct connection (Prisma migrations) |

## Tests
```bash
npm test
```
`src/lib/access.test.ts` covers access rules: owner access, shared access, denied access, and share validation.

## Project docs
- ARCHITECTURE.md: design and data model
- AI_WORKFLOW.md: how I used AI tools
- SUBMISSION.md: what works, what's incomplete, next steps

## Known limitations
- Mock auth (no real login)
- No real-time co-editing; last save wins
- Import supports .txt and .md only (no .docx)
