import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { ConfirmDialog } from '../Dialog';

/** Asks before unsaved work is lost by a link, the Back button, a reload or closing the tab. */
export function LeaveGuard({ when }: { when: boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!when) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [when]);

  if (blocker.state !== 'blocked') return null;
  let leaving = false;
  return (
    <ConfirmDialog
      title="Leave without saving?" confirmLabel="Leave page"
      onConfirm={async () => { leaving = true; blocker.proceed(); }} onClose={() => { if (!leaving) blocker.reset(); }}
    >
      <p>Your changes on this page have not been saved.</p>
    </ConfirmDialog>
  );
}
