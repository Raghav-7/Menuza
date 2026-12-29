# Known limitations and roadmap

## Known limitations

- **One restaurant per account**, and one person per restaurant. There are no staff logins.
- **The owner dashboard is in English.** The customer menu is in English and Tamil.
- **Administrators can see and pause restaurants, not edit or delete them.** Use the Supabase dashboard for that. An administrator who also owns a restaurant opens `/admin` by typing the address.
- **One combo price, no choices.** A combo cannot offer "any juice". It is hidden while one of its dishes is deleted or in a hidden category.
- **Owners cannot download their menu.** Backups depend on the Supabase plan.
- **Owners cannot delete their account in the app.** Deleting the user in Supabase removes the restaurant, menu and events. Its pictures must be deleted from the bucket separately.
- **Changing a restaurant's web address breaks printed QR codes.** The app warns first.
- **Menu opens are not people.** A refresh counts again, by design: no visitor id is kept.
- **A WhatsApp tap is not an order.** Menuza cannot see whether the message was sent.
- **Prices are re-checked before sending, but not after.** The restaurant confirms the final amount.
- **Demo pictures disappear on reload.** The demo keeps them in memory only.
- **Events are kept indefinitely.** Plan a clean-up once volumes grow.

## Next, in order of likely value

1. A copy of the menu that owners can download, as their own backup.
2. Old web addresses keep working after a change, so printed codes survive.
3. Tamil owner dashboard.
4. Staff logins that can only mark dishes sold out.
5. Dish variants (half/full, small/large) and add-ons.
6. Menus by time of day, such as breakfast until 11.
7. Copying a menu from a spreadsheet.
8. Several branches per owner.

Payments, POS, kitchen screens and the WhatsApp Business API stay out until restaurants ask for them.
