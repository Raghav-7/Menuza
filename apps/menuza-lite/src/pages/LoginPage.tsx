import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Button } from '../components/Button';
import { TextField } from '../components/Field';
import { PageLoader } from '../components/States';
import { usePageTitle } from '../hooks/usePageTitle';
import { useSubmit } from '../hooks/useSubmit';
import { AuthLayout } from '../layouts/AuthLayout';
import { useApi } from '../services/ApiProvider';
import { emailError } from '../validation';

const DEMO_OWNER = 'arun@demo.menuza';
const DEMO_ADMIN = 'priya@demo.menuza';

/** Only paths inside this app, never an address someone put in a link. */
function returnPath(state: unknown): string {
  const from = typeof state === 'object' && state !== null && 'from' in state ? state.from : null;
  return typeof from === 'string' && /^\/(dashboard|onboarding|admin)/.test(from) ? from : '/dashboard';
}

export default function LoginPage() {
  usePageTitle('Sign in');
  const api = useApi();
  const { user, loading } = useAuth();
  const location = useLocation();
  const { busy, error, submit } = useSubmit();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});

  if (loading) return <PageLoader />;
  if (user) return <Navigate to={returnPath(location.state)} replace />;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = { email: emailError(email), password: password ? null : 'Enter your password.' };
    setErrors(found);
    if (!found.email && !found.password) void submit(() => api.auth.signIn({ email: email.trim(), password }));
  };

  return (
    <AuthLayout title="Sign in" footer={<>New to Menuza? <Link to="/signup">Create an account</Link></>}>
      {api.mode === 'demo' && (
        <div className="demo-entry">
          <p>Look around as the owner of a sample restaurant.</p>
          <Button variant="primary" busy={busy} onClick={() => void submit(() => api.auth.signIn({ email: DEMO_OWNER, password: '' }))}>Open the demo dashboard</Button>
          <Button busy={busy} onClick={() => void submit(() => api.auth.signIn({ email: DEMO_ADMIN, password: '' }))}>See the Menuza team’s view</Button>
        </div>
      )}
      <form className="stack" onSubmit={onSubmit} noValidate>
        <TextField label="Email" type="email" name="email" autoComplete="username" value={email} error={errors.email} onChange={(event) => setEmail(event.target.value)} />
        <TextField label="Password" type="password" name="password" autoComplete="current-password" value={password} error={errors.password}
          hint={api.mode === 'demo' ? 'The demo does not check or keep passwords.' : undefined} onChange={(event) => setPassword(event.target.value)} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" variant={api.mode === 'demo' ? 'secondary' : 'primary'} busy={busy}>Sign in</Button>
        {api.mode === 'live' && <Link to="/forgot-password">Forgot your password?</Link>}
      </form>
    </AuthLayout>
  );
}
