# Submission: Collab Docs

**Candidate:** Aqeel Ahmed (AqeelAh633@gmail.com)

## Links
- Live app: https://collab-docs-mu-six.vercel.app
- Source code: https://github.com/Aqeel201/collab-docs
- Walkthrough video: https://www.loom.com/share/9132e44017c14373a81eaf39d17e55b0

## Demo users
No password needed. Pick a user from the switcher in the header.
- alice@demo.com
- bob@demo.com
- aqeel@demo.com

Quick test: as Alice create a document → Share with bob@demo.com → switch to Bob → it appears with a "Shared" badge → switch back to Alice → Remove → Bob gets "Access denied".

## What works
- Create, rename and edit documents
- Formatting: bold, italic, underline, H1/H2, bullet and numbered lists
- Autosave (800 ms) with Postgres persistence; content stays after refresh
- Import .txt and .md files as new documents (max 1 MB)
- Share by email, remove access, Owner vs Shared badges
- Shared users can open and edit; others get "Access denied"
- Validation and clear errors (bad title, bad file, unknown user, already shared, not owner)
- 5 automated tests for access control (`npm test`)
- Deployed on Vercel with Neon Postgres

## Incomplete / not built
- Real authentication (mock users only)
- Real-time co-editing (last save wins)
- Viewer-only / commenter roles
- Deleting documents
- .docx import

## Next steps with more time
1. Real auth (e.g. NextAuth with email or Google)
2. Roles on shares (viewer / editor) and document delete
3. Real-time collaboration with Yjs + TipTap collaboration extension
4. API route tests and an end-to-end test for the share flow

## Project docs
- README.md: setup and features
- ARCHITECTURE.md: design, data model, API
- AI_WORKFLOW.md: how AI tools were used and verified
