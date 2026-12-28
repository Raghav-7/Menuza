# Test plan

Status is `Pass`, `Fail`, `Blocked` or `Not run`. A case is `Pass` only when someone, or a named automated test, ran it on the commit given in the results.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-1 | An owner can sign up, set up a restaurant, add bilingual dishes with pictures, publish, and download a QR code (scenario A) |
| AC-2 | A customer who scans sees the right restaurant, can switch language, search, order, and send a correct WhatsApp request with restaurant and table (scenario B) |
| AC-3 | The owner sees real activity, and price or availability changes reach the next customer (scenario C) |
| AC-4 | Two restaurants work side by side and neither owner can read or change the other's private data (scenario D) |
| AC-5 | Build, type check and tests pass; row level security is on; no invented figures in production; no secrets committed (scenario E) |
| AC-6 | Demo and real use are clearly separate, and missing settings are explained |
| AC-7 | Every screen works on a 360 px phone and a desktop, by touch and keyboard, in both languages where offered |
| AC-8 | Failures are explained and nothing the user typed or uploaded is lost silently |

## Test cases

| ID | Criterion | Case | Expected | Automated in | Status |
|---|---|---|---|---|---|
| TC-01 | AC-1 | Sign up, set up a restaurant with logo and cover, land on the dashboard | Draft restaurant with both pictures | | Not run |
| TC-02 | AC-1 | Add a category and a dish in English and Tamil with a photo | Both appear in the preview | | Not run |
| TC-03 | AC-1 | Enter a negative, empty and non-numeric price | Refused, with a message by the field | | Not run |
| TC-04 | AC-1 | Edit, reorder, hide and delete categories; delete one that has dishes, both ways | Owner chooses move or delete; nothing happens without a choice | | Not run |
| TC-05 | AC-1 | Publish, unpublish | Customers see the menu only while published | | Not run |
| TC-06 | AC-1 | Download the restaurant and table codes as PNG and SVG, then decode them | Each decodes to this site, this slug and that table | | Not run |
| TC-07 | AC-1 | Print the A4 sheet | Three across, labelled, no blank page | | Not run |
| TC-08 | AC-2 | Open `/m/SLUG?table=T01` directly, with no account | Right restaurant, table shown | | Not run |
| TC-09 | AC-2 | Switch to Tamil, reload | Stays Tamil; dishes without Tamil show English | | Not run |
| TC-10 | AC-2 | Search in both languages, veg only, jump to a category | Only matching dishes; headings not hidden behind bars | | Not run |
| TC-11 | AC-2 | Try to add a sold-out dish | Visible, marked, cannot be added | | Not run |
| TC-12 | AC-2 | Add, increase, decrease, remove; add a note; check the subtotal | Correct figures | | Not run |
| TC-13 | AC-2 | Read the WhatsApp link with `&`, `#`, Tamil and a line break in the note | Right number; decoded text matches the agreed message | | Not run |
| TC-14 | AC-2 | Change a price and sell out a dish while the customer's order is open | Customer is told before sending; totals update | | Not run |
| TC-15 | AC-2 | Open the menu book, by swipe, button and keyboard, and with reduced motion | Same dishes and cart; no animation when reduced | | Not run |
| TC-16 | AC-3 | Visit as a customer, then open analytics as the owner | Counts match exactly what was done | | Not run |
| TC-17 | AC-3 | Change a price and mark a dish sold out from the list | Next customer sees both | | Not run |
| TC-18 | AC-3 | Analytics with no events | Empty state, no invented figures | | Not run |
| TC-19 | AC-4 | Second owner signs up and creates a different restaurant | Separate menus, codes and figures | | Not run |
| TC-20 | AC-4 | Owner B calls the API directly with owner A's ids | Nothing returned, nothing changed | | Not run |
| TC-21 | AC-4 | Visitor opens every dashboard address | Sign-in page | | Not run |
| TC-22 | AC-5 | Type check, build, full test run | All pass | | Not run |
| TC-23 | AC-5 | Search the repository and the live build for secrets and fixed figures; watch what a live site downloads | None, and the demo file is never loaded | | Not run |
| TC-24 | AC-6 | Production build with no settings | Clear explanation, no demo | | Not run |
| TC-25 | AC-6 | Demo build | Labelled on every page | | Not run |
| TC-26 | AC-7 | Every page at 360 and 1280 px | No sideways scroll, nothing cut off or covered | | Not run |
| TC-27 | AC-7 | Main journeys with the keyboard only | Everything reachable, focus visible | | Not run |
| TC-28 | AC-8 | Database unreachable: public menu, sign-in, saving a dish | Clear message and retry; the form keeps its content | | Not run |
| TC-29 | AC-8 | Picture upload fails; wrong file type; file too large | Explained; the rest of the form is kept | | Not run |
| TC-30 | AC-8 | Taken web address; changing an address already in use | Refused; warned about printed codes | | Not run |
| TC-31 | AC-1 | Real hosted Supabase: email confirmation, password reset, storage, policies | Works as in `SUPABASE_SETUP.md` step 5 | Needs a project | Blocked |
