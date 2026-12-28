import { useRef, useState, type KeyboardEvent, type ReactNode, type TouchEvent } from 'react';
import { Kolam } from '../components/Kolam';
import type { Language, PublicBusiness } from '../types';
import { localized, localizedLang } from '../utils/localized';
import { ChevronIcon } from './Icons';
import type { MenuSection } from './menuModel';
import { STRINGS } from './strings';

interface Props {
  business: PublicBusiness;
  sections: MenuSection[];
  language: Language;
  /** Category on show, or null for the cover. */
  current: string | null;
  onTurn: (categoryId: string | null) => void;
  renderDishes: (section: MenuSection) => ReactNode;
}

/** The menu as a book: a cover, then one page per category. On wide screens turned pages lie open on the left. */
export default function BookView({ business, sections, language, current, onTurn, renderDishes }: Props) {
  const t = STRINGS[language];
  const total = sections.length + 1;
  // A filter can take away the category being read; the book then falls back to its cover.
  const page = sections.findIndex((section) => section.category.id === current) + 1;
  const [turn, setTurn] = useState({ from: page, to: page });
  if (turn.to !== page) setTurn({ from: turn.to, to: page });
  const touch = useRef({ x: 0, y: 0 });

  const goTo = (target: number) => {
    const next = Math.max(0, Math.min(total - 1, target));
    if (next !== page) onTurn(sections[next - 1]?.category.id ?? null);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const target = { ArrowRight: page + 1, ArrowLeft: page - 1, Home: 0, End: total - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    goTo(target);
  };
  const onTouchStart = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    if (finger) touch.current = { x: finger.clientX, y: finger.clientY };
  };
  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    if (!finger) return;
    const across = finger.clientX - touch.current.x;
    const down = finger.clientY - touch.current.y;
    if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(down) * 1.5) goTo(page + (across < 0 ? 1 : -1));
  };

  const title = (index: number) => {
    const category = sections[index - 1]?.category;
    return category && { text: localized(language, category.nameEn, category.nameTa), lang: localizedLang(language, category.nameTa) };
  };
  // Only the pages that can be seen during a turn are drawn, so long menus stay light.
  const visible = Array.from({ length: total }, (_, index) => index)
    .filter((index) => Math.abs(index - page) <= 1 || index === turn.from);

  return (
    <section className="pm-book" aria-label={t.bookLabel} tabIndex={0} onKeyDown={onKeyDown} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="pm-book-stage">
        {visible.map((index) => {
          const section = sections[index - 1];
          const turned = index < page;
          const heading = title(index);
          const next = title(index + 1);
          return (
            <div
              key={section?.category.id ?? 'cover'} className={`pm-leaf ${turned ? 'pm-leaf-turned' : ''}`}
              style={{ zIndex: turned ? index : total - index }} inert={index !== page} aria-hidden={index !== page}
            >
              {section ? (
                <div className="pm-face pm-page">
                  <h2 lang={heading?.lang}>{heading?.text}</h2>
                  <div className="pm-page-body">{renderDishes(section)}</div>
                </div>
              ) : (
                <div className="pm-face pm-book-cover">
                  <Kolam />
                  <div className="pm-book-title">
                    <h2 lang="en">{business.name}</h2>
                    <button type="button" onClick={() => goTo(1)}>{t.openBook}</button>
                  </div>
                </div>
              )}
              <div className="pm-face pm-back" aria-hidden="true"><Kolam />{next && <span lang={next.lang}>{next.text}</span>}</div>
            </div>
          );
        })}
      </div>
      <div className="pm-book-controls">
        <button type="button" className="pm-icon pm-previous" aria-label={t.previousPage} disabled={page === 0} onClick={() => goTo(page - 1)}><ChevronIcon /></button>
        <span role="status">{t.page(page + 1, total)}</span>
        <button type="button" className="pm-icon" aria-label={t.nextPage} disabled={page === total - 1} onClick={() => goTo(page + 1)}><ChevronIcon /></button>
      </div>
    </section>
  );
}
