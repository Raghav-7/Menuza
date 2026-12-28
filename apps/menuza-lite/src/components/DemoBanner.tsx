import { useApi } from '../services/ApiProvider';

export function DemoBanner({ sampleActivity = false }: { sampleActivity?: boolean }) {
  if (useApi().mode !== 'demo') return null;
  return (
    <p className="demo-banner" role="note">
      <strong>Demo</strong> {sampleActivity ? 'These figures include made-up sample activity.' : 'Sample data, saved only in this browser. Not a real restaurant.'}
    </p>
  );
}
