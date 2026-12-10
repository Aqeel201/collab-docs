# Architecture

## Overview
Collab Docs is a single Next.js (App Router, TypeScript) app. The UI and the REST API live in the same project and deploy together to Vercel. Data is stored in Neon Postgres through Prisma.

```
Browser (React + TipTap)
   │  fetch JSON / multipart
   ▼
Next.js route handlers (src/app/api/*)
   │  access checks (src/lib/access.ts)
   ▼
Prisma Client ──► Neon Postgres
```

## Folder structure
```
prisma/
  schema.prisma        data model
  seed.ts              3 demo users
src/app/
  page.tsx             dashboard (Owned / Shared lists)
  docs/[id]/page.tsx   editor page
  api/                 route handlers
src/components/
  DocumentEditor.tsx   TipTap editor, toolbar, autosave
  SharePanel.tsx       share / remove access UI
  UserSwitcher.tsx     mock-auth user switcher in header
src/lib/
  access.ts            isOwner / canAccess (pure, unit tested)
  auth.ts              current user from cookie
  documents.ts         title, content and import-file validation
  import-converter.ts  .md / .txt → TipTap JSON
  tiptap-extensions.ts shared editor schema (client + server)
```

## Data model
| Model | Key fields | Notes |
|---|---|---|
| User | id, email (unique), name | Seeded: alice, bob, aqeel @demo.com |
| Document | id, title, content (JSON), ownerId | content is TipTap JSON; index on ownerId |
| DocumentShare | documentId, userId | unique (documentId, userId); cascade delete |

## API
| Method & route | Purpose | Errors |
|---|---|---|
| GET /api/documents | Owned and shared docs for current user | 401, 500 |
| POST /api/documents | Create doc | 400 bad JSON/title/content |
| GET /api/documents/:id | Load doc | 403 no access, 404 |
| PATCH /api/documents/:id | Rename / save content | 400, 403, 404 |
| POST /api/documents/import | Upload .txt / .md (max 1 MB) | 400 wrong type/size |
| GET /api/documents/:id/shares | List shares (owner only) | 403, 404 |
| POST /api/documents/:id/shares | Share by email (owner only) | 400 bad email, 403, 404 unknown user, 409 already shared |
| DELETE /api/documents/:id/shares/:userId | Remove access (owner only) | 403, 404 |
| GET/POST /api/session | Read / switch mock user | 400, 404 |
| GET /api/users | List demo users | 500 |

## Access control
- `isOwner(userId, doc)` and `canAccess(userId, doc, shares)` are pure functions in `access.ts`, so they can be tested without a database.
- Every document route loads the doc with its shares and checks `canAccess` before reading or writing.
- Only the owner can view, add or remove shares. Shared users can open and edit the document.

## Editor and autosave
- TipTap with StarterKit + Underline: bold, italic, underline, H1/H2, bullet and numbered lists. List items allow headings.
- Content is saved as TipTap JSON with an 800 ms debounce after the last change (PATCH).
- The same extension list is used on the server, so imported files produce the same schema as the editor.

## File import
- `.md` → `marked` → HTML → TipTap `generateJSON`.
- `.txt` → escaped paragraphs → TipTap JSON.
- Validation: extension, MIME type blocklist, 1 MB limit. Title comes from the file name.

## Auth
Mock auth: the header switcher sets an httpOnly cookie with the user id. No passwords. This kept time for the editor, import and sharing.

## Why these choices
- **Next.js on Vercel:** one codebase for UI and API, simple deploy.
- **Neon Postgres:** works with Vercel serverless (SQLite would not persist there). Pooled URL at runtime, direct URL for Prisma schema push.
- **TipTap:** rich text with a JSON format that is easy to store and validate.
- **Vitest:** fast unit tests for the access rules.

## Known limitations
- No real authentication
- No real-time co-editing; last save wins
- No viewer-only role; shared users can edit
- No document delete
- Import supports .txt and .md only
