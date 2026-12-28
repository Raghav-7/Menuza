import { Kolam } from '../components/Kolam';
import type { Language, PublicBusiness } from '../types';
import { DAY_NAMES, formatRanges, isOpenAt, todayRanges } from '../utils/hours';
import { localized, localizedLang } from '../utils/localized';
import { isPhone, telHref } from '../utils/phone';
import { ChevronIcon, PhoneIcon, PinIcon } from './Icons';
import { MenuImage } from './MenuImage';
import { STRINGS } from './strings';
import { useNow } from './useNow';

export function MenuHeader({ business, language, tableCode }: { business: PublicBusiness; language: Language; tableCode: string | null }) {
  const t = STRINGS[language];
  const description = localized(language, business.description, business.descriptionTa);
  return (
    <header className="pm-header">
      <div className="pm-cover">
        <MenuImage path={business.coverPath} width={1600} height={600} className="pm-cover-photo" eager fallback={<Kolam />} />
      </div>
      <div className="pm-identity">
        <div className="pm-badge">
          <MenuImage path={business.logoPath} width={72} height={72} className="pm-logo" eager fallback={<span aria-hidden="true">{[...business.name][0]}</span>} />
        </div>
        {tableCode && <p className="pm-table">{t.table(tableCode)}</p>}
        <h1 lang="en">{business.name}</h1>
        {description && <p className="pm-about" lang={localizedLang(language, business.descriptionTa)}>{description}</p>}
        <OpeningHours business={business} language={language} />
        <div className="pm-contact">
          {business.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name}, ${business.address}`)}`}
              target="_blank" rel="noopener noreferrer"
            >
              <PinIcon /><span lang="en">{business.address}</span><span className="sr-only"> ({t.opensMaps})</span>
            </a>
          )}
          {isPhone(business.phone) && <a className="pm-call" href={telHref(business.phone)} aria-label={t.call(business.phone)}><PhoneIcon /><span>{t.callShort}</span></a>}
        </div>
      </div>
    </header>
  );
}

function OpeningHours({ business: { openingHours }, language }: { business: PublicBusiness; language: Language }) {
  const now = useNow();
  const t = STRINGS[language];
  // No hours at all means the owner has not filled them in, not that the restaurant never opens.
  if (!openingHours.some((day) => day.length)) return null;
  const open = isOpenAt(openingHours, now);
  const today = todayRanges(openingHours, now);
  const todayIndex = openingHours.indexOf(today);
  return (
    <details className="pm-hours">
      <summary>
        <span className={`pm-status ${open ? 'pm-status-open' : ''}`}>{open ? t.openNow : today.length ? t.closedNow : t.closedToday}</span>
        {today.length > 0 && <span className="pm-today">{formatRanges(today)}</span>}
        <span className="sr-only">. {t.allHours}</span>
        <ChevronIcon />
      </summary>
      <table>
        <caption className="sr-only">{t.allHours}</caption>
        <tbody>
          {openingHours.map((ranges, day) => (
            <tr key={day} aria-current={day === todayIndex ? 'date' : undefined}>
              <th scope="row">{DAY_NAMES[language][day]}</th>
              <td>{ranges.length ? ranges.map((range) => <div key={range.open}>{formatRanges([range])}</div>) : t.closed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
