import { Link } from 'react-router';

const count = new Intl.NumberFormat('en-IN');

/** One number on a card, inside a <dl className="figures">. With `to`, the whole card opens that page. */
export function Figure({ label, value, to }: { label: string; value: number; to?: string }) {
  return (
    <div>
      <dt>{to ? <Link to={to}>{label}</Link> : label}</dt>
      <dd>{count.format(value)}</dd>
    </div>
  );
}
