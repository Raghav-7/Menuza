import type { ReactNode } from 'react';

/** The coloured banner at the top of a workspace's first page. */
export function PageHero({ overline, title, children }: { overline: string; title: string; children: ReactNode }) {
  return (
    <header className="page-hero">
      <p className="page-hero-overline">{overline}</p>
      <h1>{title}</h1>
      <p>{children}</p>
    </header>
  );
}
