const format = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** "29 Dec 2026" */
export const shortDate = (iso: string) => format.format(new Date(iso));
