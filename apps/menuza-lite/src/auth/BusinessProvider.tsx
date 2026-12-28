import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet } from 'react-router';
import { ErrorState, PageLoader } from '../components/States';
import { errorMessage } from '../services/api';
import { useApi } from '../services/ApiProvider';
import type { Business } from '../types';
import { useAuth } from './AuthProvider';

interface BusinessState { business: Business; setBusiness: (business: Business) => void }
const BusinessContext = createContext<BusinessState | null>(null);

/** Loads the signed-in owner's restaurant for every dashboard page; sends new owners to onboarding. */
export function RequireBusiness() {
  const api = useApi();
  const { user } = useAuth();
  const [business, setBusiness] = useState<Business | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef(0);

  const load = useCallback(() => {
    // An answer for an account that has since signed out must not be shown to the next one.
    const run = ++latest.current;
    const ifLatest = (apply: () => void) => { if (run === latest.current) apply(); };
    setError(null);
    setBusiness(undefined);
    api.business.getMine().then((found) => ifLatest(() => setBusiness(found)), (cause: unknown) => ifLatest(() => setError(errorMessage(cause))));
  }, [api]);
  useEffect(load, [load, user?.id]);

  if (error) return <main className="page-center"><ErrorState message={error} onRetry={load} /></main>;
  if (business === undefined) return <PageLoader />;
  if (business === null) return <Navigate to="/onboarding" replace />;
  return <BusinessContext.Provider value={{ business, setBusiness }}><Outlet /></BusinessContext.Provider>;
}

export function useBusiness(): BusinessState {
  const state = useContext(BusinessContext);
  if (!state) throw new Error('useBusiness must be used inside RequireBusiness');
  return state;
}
