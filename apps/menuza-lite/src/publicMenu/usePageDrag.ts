import { useRef, type RefObject, type TouchEvent } from 'react';
import type { PageStarts } from './useBookPages';
import { usePageTurn } from './usePageTurn';

/** Lets a page of the book follow the finger, and turns it or lets it fall back when the finger lifts. */
export function usePageDrag(stage: RefObject<HTMLElement | null>, page: number, total: number, starts: PageStarts, goTo: (page: number) => void) {
  const touch = useRef({ x: 0, y: 0, across: false, allowed: false });
  const { holder, pull, release } = usePageTurn(stage, page, starts);

  const onTouchStart = ({ touches, changedTouches }: TouchEvent) => {
    if (touch.current.across) release();
    const finger = changedTouches[0];
    // Two fingers zoom, and on a zoomed page one finger looks around. Neither turns a page.
    const allowed = touches.length === 1 && (window.visualViewport?.scale ?? 1) < 1.05;
    touch.current = { x: finger?.clientX ?? 0, y: finger?.clientY ?? 0, across: false, allowed: allowed && Boolean(finger) };
  };

  const onTouchMove = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    const start = touch.current;
    if (!finger || !start.allowed) return;
    const across = finger.clientX - start.x;
    if (!start.across) {
      if (Math.abs(across) < 10 || Math.abs(across) < Math.abs(finger.clientY - start.y) * 1.5) return;
      start.across = true;
    }
    // The last page has nothing under it, and the cover nothing before it.
    if (across < 0 ? page >= total - 1 : page === 0) return release();
    pull(across < 0, Math.min(1, Math.abs(across) / ((holder.current?.clientWidth || 1) * 0.9)));
  };

  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    const start = touch.current;
    if (start.across) release();
    touch.current = { ...start, across: false, allowed: false };
    if (!finger || !start.allowed) return;
    const across = finger.clientX - start.x;
    if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(finger.clientY - start.y) * 1.5) goTo(page + (across < 0 ? 1 : -1));
  };

  return { holder, drag: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: release } };
}
