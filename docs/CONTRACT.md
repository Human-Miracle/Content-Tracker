# API contract (all routes require the session cookie; 401 otherwise)

Types + zod schemas: `src/lib/api-types.ts`. Platforms/steps: `src/lib/platforms.ts`. DB: `src/db/schema.ts`.

| Method & path | Body | Returns |
|---|---|---|
| POST /api/auth/login | `{passcode}` | `{ok}` + sets cookie (done) |
| POST /api/auth/logout | – | `{ok}` (done) |
| GET /api/folders | – | `Folder[]` ordered by position |
| POST /api/folders | createFolderSchema | `Folder` |
| PATCH /api/folders/[id] | updateFolderSchema | `Folder` |
| DELETE /api/folders/[id] | – | `{ok}` (cascades to its notes) |
| GET /api/notes | query: `folderId=<id>` OR `unfiled=1` OR neither (all); `q=<text>` search title+plainText | `NoteSummary[]` newest-updated first |
| POST /api/notes | createNoteSchema | `Note` (creates note + step rows for applicable steps, all not done) |
| GET /api/notes/[id] | – | `Note` |
| PATCH /api/notes/[id] | updateNoteSchema | `Note`. If `platforms`/`type` change, add missing step rows; keep existing done state. Bump updatedAt. Must be cheap: this is the autosave endpoint. |
| DELETE /api/notes/[id] | – | `{ok}` |
| PUT /api/notes/[id]/steps | setStepSchema | `Note` (sets done + doneAt=now/null). 400 if step doesn't apply to the note. |
| GET /api/tracker | – | `NoteSummary[]` for ALL notes (board does filtering client-side) |

Errors: `{ error: string }` with proper status. IDs: `nanoid()`. Timestamps: ISO strings in JSON.
Step semantics: `stepsFor(type, platforms)` decides which steps apply. Script = written, shot, edited, posted_<platform>…; post = written, posted_<platform>….
