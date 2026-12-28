# Security design

The browser is treated as hostile. Hiding a page is convenience; PostgreSQL decides what is allowed.

## Who can do what

| | Visitor | Owner, own restaurant | Owner, other restaurant |
|---|---|---|---|
| Read a published menu | Through `get_public_menu` | Yes | Same as a visitor |
| Read a draft | No | Yes | No |
| Tables (business, categories, dishes, tables) | No access | Read and change | Nothing is visible |
| Record a menu event | Through `track_event` | Own visits are ignored | Same as a visitor |
| Read events | No | Read only | No |
| Pictures | Read by exact address | Add, list, delete in own folder | Read by exact address |

## How it is enforced

- Row level security is on for every table. Default grants are revoked first and only what is needed is given back.
- Policies compare `owner_id` with the signed-in user. A business id sent by the browser is never trusted.
- Composite foreign keys stop a dish from pointing at another restaurant's category.
- The two public functions run with raised rights, a fixed empty `search_path`, and return or accept a fixed set of fields. `get_public_menu` never returns the owner's id.
- There is no administrator role, so nobody can be promoted to one.
- Sign-up details written by the user are used for the display name only.
- Prices, text lengths, web addresses, phone numbers, hours, themes and image paths are checked in the database as well as in the form.
- The bucket accepts only WebP, JPEG and PNG up to 3 MB. Pictures are redrawn in the browser first, which removes location data.
- React escapes all text. The app does not insert HTML from data anywhere, and owners cannot upload HTML.
- `_headers` and `vercel.json` set a content security policy that blocks foreign scripts and framing.

## Analytics and privacy

An event is: restaurant, type, time, language, dish, and table if the owner created that table. No name, phone number, IP address, device or visitor id is stored. The notice for customers is at `/privacy`.

## What the tests prove

`tests/db/security.test.ts` applies the real migrations to PostgreSQL (PGlite) with Supabase's default grants, then acts as a visitor and as two rival owners. `tests/db/service-contract.test.ts` repeats the main cases through `supabase-js`.

They do not run against a hosted Supabase project, whose Auth, Storage and API gateway are its own software. Do step 5 of [SUPABASE_SETUP.md](SUPABASE_SETUP.md) once on the real project.

## Accepted risks

| Risk | Why it is accepted | What limits it |
|---|---|---|
| Someone scripts fake menu opens | A public menu must count anonymous visits | 300 events a minute per restaurant; figures are described as opens, not customers |
| A customer edits a WhatsApp message | It is their message | The restaurant confirms the final amount |
| A picture's address works for anyone who has it, even for a draft | Menu pictures are public by nature | Addresses contain a random id and cannot be listed |
| No limit on dishes or pictures per restaurant | Accounts need a confirmed email | Watch usage in Supabase |
