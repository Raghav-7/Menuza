import { useEffect, useState } from 'react';
import { initialData } from './data/initialData';
import { Language, MenuzaState, Role } from './types';
import { SuperAdminView } from './components/SuperAdminView';
import { BusinessOwnerView } from './components/BusinessOwnerView';
import { CustomerBookView } from './components/CustomerBookView';

const STORAGE_KEY = 'menuza_lite_react_v1';

const navs: Record<Role, string[]> = {
  admin: ['Overview', 'Businesses', 'Templates', 'QR Codes', 'Analytics'],
  owner: ['Overview', 'Menu Items', 'QR Code', 'Analytics'],
  customer: ['Menu Book']
};

export function App() {
  const [state, setState] = useState<MenuzaState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return structuredClone(initialData);
  });

  const [role, setRole] = useState<Role>('admin');
  const [section, setSection] = useState<string>('Overview');
  const [language, setLanguage] = useState<Language>('en');
  const [selectedFoods, setSelectedFoods] = useState<Record<number, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2500);
  };

  const switchRole = (r: Role) => {
    setRole(r);
    setSection(navs[r][0]);
  };

  return (
    <div className={`shell ${role === 'customer' ? 'customer' : ''}`}>
      <aside className="sidebar">
        <div>
          <div className="logo">
            Menuza Lite
            <small>PHASE 1 &bull; DIGITAL MENU</small>
          </div>
          <div className="sidecap">WORKSPACE</div>
          <nav className="nav">
            {navs[role].map((n) => (
              <button
                key={n}
                className={n === section ? 'active' : ''}
                onClick={() => setSection(n)}
              >
                {n}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-foot">
          <div>Saved locally in browser</div>
          <button
            className="btn-reset"
            onClick={() => {
              localStorage.removeItem(STORAGE_KEY);
              setState(structuredClone(initialData));
              setSelectedFoods({});
              notify('Demo data reset');
            }}
          >
            ↺ Reset Demo Data
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <div>
            <h1>{section}</h1>
            <div className="muted">
              {role === 'admin'
                ? 'Menuza Lite · Super Admin'
                : role === 'owner'
                ? `${state.profile.name} · Owner workspace`
                : 'Customer Mobile View · 390px Resolution'}
            </div>
          </div>
          <div className="controls">
            <label htmlFor="role">View as</label>
            <select id="role" value={role} onChange={(e) => switchRole(e.target.value as Role)}>
              <option value="admin">Super Admin · Priya</option>
              <option value="owner">Business Owner · Arun</option>
              <option value="customer">Customer · Mobile QR Book</option>
            </select>
            <span className="pill">
              {role === 'admin' ? 'Platform access' : role === 'owner' ? state.profile.name : 'Public menu'}
            </span>
          </div>
        </header>

        <div className="page">
          {role === 'admin' && (
            <SuperAdminView section={section} state={state} setState={setState} notify={notify} />
          )}
          {role === 'owner' && (
            <BusinessOwnerView
              section={section}
              state={state}
              setState={setState}
              notify={notify}
              goToCustomer={() => switchRole('customer')}
            />
          )}
          {role === 'customer' && (
            <CustomerBookView
              state={state}
              language={language}
              setLanguage={setLanguage}
              selectedFoods={selectedFoods}
              setSelectedFoods={setSelectedFoods}
            />
          )}
        </div>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default App;
