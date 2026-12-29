import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type TouchEvent } from 'react';
import { MenuArt } from '../templates/MenuArt';
import type { Language, PublicBusiness, PublicCategory } from '../types';
import { localized, localizedLang } from '../utils/localized';
import { ChevronIcon } from './Icons';
import { ContactLinks, HoursTable, OpenStatus, ReviewLink } from './MenuHeader';
import { MenuImage } from './MenuImage';
import { COVER, type MenuSection } from './menuModel';
import { STRINGS } from './strings';

interface Props {
  business: PublicBusiness;
  tableCode: string | null;
  /** Every page in order: the cover, one for each category, then how to find the restaurant. */
  pages: PublicCategory[];
  sections: MenuSection[];
  language: Language;
  /** The page on show. */
  current: string;
  onTurn: (id: string) => void;
  renderDishes: (section: MenuSection) => ReactNode;
}

/** The menu as a book whose pages turn. On wide screens turned pages lie open on the left. */
export function BookView({ business, tableCode, pages, sections, language, current, onTurn, renderDishes }: Props) {
  const t = STRINGS[language];
  const total = pages.length;
  const page = Math.max(0, pages.findIndex(({ id }) => id === current));
  const open = pages[page];
  const [turn, setTurn] = useState({ from: page, to: page });
  if (turn.to !== page) setTurn({ from: turn.to, to: page });
  const touch = useRef({ x: 0, y: 0 });
  const turning = useRef(false);
  const book = useRef<HTMLElement>(null);

  // The button that turned the page is now on a hidden page or switched off. The book takes over, so the arrow keys work.
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    book.current?.querySelector('.pm-leaf-open .pm-page-body')?.scrollTo(0, 0);
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused.closest('[inert], :disabled')) book.current?.focus({ preventScroll: true });
  }, [page]);

  const goTo = (target: number) => {
    const next = pages[Math.max(0, Math.min(total - 1, target))];
    if (next && next.id !== current) onTurn(next.id);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Alt with an arrow is the browser's own Back and Forward.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = { ArrowRight: page + 1, ArrowLeft: page - 1, Home: 0, End: total - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    goTo(target);
  };
  const onTouchStart = ({ touches, changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    // Two fingers zoom, and on a zoomed page one finger looks around. Neither turns a page.
    turning.current = touches.length === 1 && (window.visualViewport?.scale ?? 1) < 1.05;
    if (finger) touch.current = { x: finger.clientX, y: finger.clientY };
  };
  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    if (!finger || !turning.current) return;
    const across = finger.clientX - touch.current.x;
    const down = finger.clientY - touch.current.y;
    if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(down) * 1.5) goTo(page + (across < 0 ? 1 : -1));
  };

  const front = ({ id, nameEn, nameTa }: PublicCategory, index: number) => {
    if (id === COVER) return <Cover business={business} tableCode={tableCode} language={language} onOpen={() => goTo(1)} />;
    const section = sections.find(({ category }) => category.id === id);
    return (
      <div className="pm-face pm-page">
        <div className="pm-page-head">
          <h2 lang={localizedLang(language, nameTa)}>{localized(language, nameEn, nameTa)}</h2>
          {section && <span>{t.items(section.items.length + section.combos.length)}</span>}
        </div>
        <div className="pm-page-body">
          {section ? renderDishes(section) : (
            <div className="pm-visit">
              <ContactLinks business={business} t={t} />
              <HoursTable business={business} language={language} />
              <ReviewLink business={business} t={t} />
              <p>{t.thanks}</p>
            </div>
          )}
          <div className="pm-page-end" aria-hidden="true"><MenuArt template={business.template} /></div>
        </div>
        <div className="pm-page-foot">
          <span lang="en">{business.name}</span>
          {index < total - 1
            ? <button type="button" onClick={() => goTo(index + 1)}>{t.turnPage}<ChevronIcon /></button>
            : <button type="button" onClick={() => goTo(0)}>{t.backToCover}</button>}
        </div>
      </div>
    );
  };

  // Only the pages that can be seen during a turn are drawn, so long menus stay light.
  const visible = pages.map((entry, index) => ({ entry, index })).filter(({ index }) => Math.abs(index - page) <= 1 || index === turn.from);

  return (
    <section ref={book} className={`pm-book ${page === 0 ? 'pm-book-closed' : ''}`} aria-label={t.bookLabel} tabIndex={0} onKeyDown={onKeyDown} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="pm-book-stage">
        {visible.map(({ entry, index }) => {
          const turned = index < page;
          const next = pages[index + 1];
          return (
            <div
              key={entry.id} className={`pm-leaf ${turned ? 'pm-leaf-turned' : ''} ${index === page ? 'pm-leaf-open' : ''}`}
              style={{ zIndex: turned ? index : total - index }} inert={index !== page} aria-hidden={index !== page}
            >
              {front(entry, index)}
              <div className="pm-face pm-back" aria-hidden="true">
                <MenuArt template={business.template} />
                {next && <span lang={localizedLang(language, next.nameTa)}>{localized(language, next.nameEn, next.nameTa)}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="pm-book-controls">
        <button type="button" className="pm-previous" aria-label={t.previousPage} disabled={page === 0} onClick={() => goTo(page - 1)}><ChevronIcon />{t.previous}</button>
        <span role="status">{open && <span className="sr-only">{localized(language, open.nameEn, open.nameTa)}. </span>}{t.page(page + 1, total)}</span>
        <button type="button" className="pm-next" aria-label={t.nextPage} disabled={page === total - 1} onClick={() => goTo(page + 1)}>{t.next}<ChevronIcon /></button>
      </div>
    </section>
  );
}

function Cover({ business, tableCode, language, onOpen }: { business: PublicBusiness; tableCode: string | null; language: Language; onOpen: () => void }) {
  const t = STRINGS[language];
  const description = localized(language, business.description, business.descriptionTa);
  return (
    <div className={`pm-face pm-book-cover ${business.coverPath ? 'pm-book-photo' : ''}`}>
      <MenuImage path={business.coverPath} width={1000} height={1200} className="pm-book-art" eager fallback={<MenuArt template={business.template} />} />
      <div className="pm-book-frame">
        <div className="pm-book-text">
          <p className="pm-book-kind">{t.digitalMenu}</p>
          <div>
            <div className="pm-crest">
              <MenuImage path={business.logoPath} width={76} height={76} className="pm-logo" eager fallback={<span aria-hidden="true">{[...business.name][0]}</span>} />
            </div>
            <p className="pm-book-name" lang="en">{business.name}</p>
            {description && <p lang={localizedLang(language, business.descriptionTa)}>{description}</p>}
          </div>
          <div>
            {tableCode && <p className="pm-book-table">{t.table(tableCode)}</p>}
            <p><OpenStatus business={business} language={language} /></p>
            {business.address && <p lang="en">{business.address}</p>}
          </div>
        </div>
        <button type="button" onClick={onOpen}>{t.openBook}<ChevronIcon /></button>
      </div>
    </div>
  );
}
