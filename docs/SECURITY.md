# Security design

The browser is treated as hostile. Hiding a page is convenience; PostgreSQL decides what is allowed.

## Who can do what

| | Visitor | Owner, own restaurant | Owner, other restaurant | Menuza administrator |
|---|---|---|---|---|
| Read a published menu | Through `get_public_menu` | Yes | Same as a visitor | Same as a visitor |
| Read a draft or paused menu | No | Yes | No | No |
| Tables (business, categories, dishes, combos, tables) | No access | Read and change | Nothing is visible | Nothing is visible |
| Record a menu event | Through `track_event` | Own visits are ignored | Same as a visitor | Same as a visitor |
| Read events | No | Read only | No | Totals only |
| List restaurants with the owner's name, email and phone | No | No | No | Yes |
| Pause a menu and switch it on again | No | No | No | Yes |
| Pictures | Read by exact address | Add, list, delete in own folder | Read by exact address | Read by exact address |

## How it is enforced

- Row level security is on for every table. Default grants are revoked first and only what is needed is given back.
- Policies compare `owner_id` with the signed-in user. A business id sent by the browser is never trusted.
- Composite foreign keys stop a dish from pointing at another restaurant's category.
- The two public functions run with raised rights, a fixed empty `search_path`, and return or accept a fixed set of fields. `get_public_menu` never returns the owner's id.
- Administrators are the rows of `platform_admins`. The app has no right to read or write that table: a row can only be added in the Supabase SQL editor. The two administrator functions check it themselves, and refuse everyone else.
- An owner can change only the listed columns of their restaurant. `suspended_at` is not one of them, so a pause cannot be lifted from the browser.
- A combo holds dish ids. `get_public_menu` matches them with the restaurant's own visible dishes and leaves out a combo with any other id.
- An address a restaurant gives up stays reserved for it, so nobody can take over its printed codes. At most ten are kept, which stops one account from reserving many. When a restaurant is deleted, its addresses stay taken and open nothing; the Menuza team can free one in the Supabase SQL editor by deleting its row in `business_old_slugs`.
- Only this site may show its own pages in a frame (`frame-ancestors 'self'`), which the owner's phone preview needs. Other sites cannot.
- The review link must be one of Google's review or map addresses. Google addresses known to forward to any site (`share.google`, `maps.google.com/url`, and paths with `/..`) are refused.
- Sign-up details written by the user are used for the display name only.
- Prices, text lengths, web addresses, phone numbers, hours, themes, colours and image paths are checked in the database as well as in the form.
- The bucket accepts only WebP, JPEG and PNG up to 3 MB. Pictures are redrawn in the browser first, which removes location data.
- React escapes all text. The app does not insert HTML from data anywhere, and owners cannot upload HTML.
- `_headers` and `vercel.json` set a content security policy that blocks foreign scripts and framing by other sites.

## Analytics and privacy

An event is: restaurant, type, time, language, dish, and table if the owner created that table. No name, phone number, IP address, device or visitor id is stored. The notice for customers is at `/privacy`.

## What the tests prove

`tests/db/security.test.ts` applies the real migrations to PostgreSQL (PGlite) with Supabase's default grants, then acts as a visitor and as two rival owners. `tests/db/service-contract.test.ts` repeats the main cases through `supabase-js`.

They do not run against a hosted Supabase project, whose Auth, Storage and API gateway are its own software. Do step 6 of [SUPABASE_SETUP.md](SUPABASE_SETUP.md) once on the real project.

## Accepted risks

| Risk | Why it is accepted | What limits it |
|---|---|---|
| Someone scripts fake menu opens | A public menu must count anonymous visits | 300 events a minute per restaurant; figures are described as opens, not customers |
| A customer edits a WhatsApp message | It is their message | The restaurant confirms the final amount |
| A picture's address works for anyone who has it, even for a draft | Menu pictures are public by nature | Addresses contain a random id and cannot be listed |
| An administrator's account opens every owner's name, email and phone | The team needs them to help restaurants | Give it to as few people as possible, with a long password used nowhere else; remove the row when someone leaves. The app has no two-step sign-in yet |
| No limit on dishes or pictures per restaurant | Accounts need a confirmed email | Watch usage in Supabase |
