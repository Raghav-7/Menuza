# Technical architecture

```
Browser ── React app (static files)
              │  MenuzaApi interface (src/services/api.ts)
              ├── live: supabase-js ──> Supabase: Auth, PostgREST + RLS, Storage
              └── demo: sample data in this browser only
```

There is no custom server. PostgreSQL enforces every permission, so a modified browser gains nothing.

## Decisions

| Decision | Reason |
|---|---|
| Pages talk to one typed `MenuzaApi`, chosen once at start-up | Demo and live share the same screens. The demo is loaded as a separate chunk only when enabled. |
| Anonymous visitors have **no table access**. They call `get_public_menu` and `track_event` | Row policies cannot hide columns. A function returns exactly the public fields, in one request, and never the owner's id. |
| Owner access uses RLS on every table, keyed on `businesses.owner_id = auth.uid()` | The browser may send any business id; the database checks it. |
| Composite foreign keys `(category_id, business_id)` | A dish cannot point at another restaurant's category even if RLS had a gap. |
| One restaurant per account, by unique constraint | Several branches are out of scope. |
| Analytics are aggregated by `get_analytics` in SQL | Correct beyond the API's row limit, and days are cut in Indian time. |
| No admin role column | No admin interface exists, so there is nothing to be promoted to. |
| Themes are a fixed list of names mapped to CSS variables | Owners get choice without any HTML or CSS injection. |
| Images are resized to WebP in the browser before upload | Small files on mobile data; re-encoding also drops location metadata. |

## Database migration plan

Files in `supabase/migrations`, applied in name order:

1. `..._schema.sql`: tables, checks, indexes, timestamps, profile trigger.
2. `..._security.sql`: grants and row level security.
3. `..._functions.sql`: public menu, event intake, analytics, category deletion, reordering.
4. `..._storage.sql`: image bucket and its policies.

## Source layout

```
apps/menuza-lite/src
  auth/          session provider, route guard
  components/    shared UI
  hooks/  utils/  validation/
  layouts/       owner workspace, sign-in pages
  pages/         one file per route
  publicMenu/    customer menu, cart, book view
  services/      MenuzaApi, supabase/ and demo/ implementations
supabase/migrations
```
