import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../api';
import { Button, inputClass, panel, Shell } from '../components/ui';

export function LoginPage({ onAuthenticated, expired = false }: { onAuthenticated?: () => Promise<void>; expired?: boolean }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      await api.login(username, password);
      setPassword('');
      if (onAuthenticated) await onAuthenticated();
      else location.replace('/manage.html');
    } catch (failure) {
      setPassword('');
      setError(failure instanceof ApiError && failure.status === 401 ? 'Invalid username or password.'
        : 'Unable to sign in. Check your connection and try again.');
    } finally { setBusy(false); }
  }
  return <Shell><main className="mx-auto max-w-lg px-4 py-12"><section className={panel}>
    <span className="text-xs font-bold tracking-widest text-orange-700 uppercase">Management access</span>
    <h1 className="mt-3 text-3xl font-bold tracking-tight">Sign in</h1>
    <p className="my-5 text-sm leading-relaxed text-stone-500">{expired ? 'Your session has expired. Sign in again to continue with your unsaved changes.' : 'Sign in to create, edit and delete species. The catalog is public.'}</p>
    <form onSubmit={event => void login(event)} aria-busy={busy}>
      <fieldset disabled={busy}><legend className="sr-only">Sign in</legend>
        <label className="mb-4 flex flex-col gap-2 text-sm font-semibold">Username<input name="username" className={inputClass} autoComplete="username" autoFocus required value={username} onChange={event => setUsername(event.target.value)} /></label>
        <label className="mb-5 flex flex-col gap-2 text-sm font-semibold">Password<input name="password" type="password" className={inputClass} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        <Button id="sign-in" type="submit" primary>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </fieldset>
    </form>
  </section></main></Shell>;
}
