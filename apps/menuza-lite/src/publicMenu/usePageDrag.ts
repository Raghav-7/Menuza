import { useRef, type RefObject, type TouchEvent } from 'react';

/** Lets a page of the book follow the finger, and turns it or lets it fall back when the finger lifts. */
export function usePageDrag(book: RefObject<HTMLElement | null>, page: number, total: number, goTo: (page: number) => void) {
  const touch = useRef({ x: 0, y: 0, across: false, allowed: false });
  const held = useRef<{ leaf: HTMLElement; zIndex: string } | null>(null);

  const release = () => {
    if (!held.current) return;
    const { leaf, zIndex } = held.current;
    // From where the finger left it, the page moves on by itself.
    leaf.style.transform = '';
    leaf.style.transition = '';
    leaf.style.zIndex = zIndex;
    held.current = null;
  };

  const onTouchStart = ({ touches, changedTouches }: TouchEvent) => {
    release();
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const index = across < 0 ? page : page - 1;
    // The last page has nothing under it, and the cover nothing before it.
    const leaf = index < 0 || index >= total - 1 ? null : book.current?.querySelector<HTMLElement>(`[data-leaf='${index}']`);
    if (!leaf || held.current && held.current.leaf !== leaf) release();
    if (!leaf) return;
    held.current ??= { leaf, zIndex: leaf.style.zIndex };
    const turned = Math.min(1, Math.abs(across) / (leaf.offsetWidth * 0.9));
    leaf.style.transition = 'none';
    leaf.style.zIndex = String(total + 1);
    leaf.style.transform = `rotateY(${-180 * (across < 0 ? turned : 1 - turned)}deg)`;
  };

  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const finger = changedTouches[0];
    const start = touch.current;
    release();
    if (!finger || !start.allowed) return;
    start.allowed = false;
    const across = finger.clientX - start.x;
    if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(finger.clientY - start.y) * 1.5) goTo(page + (across < 0 ? 1 : -1));
  };

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: release };
}
