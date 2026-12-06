import { useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { Shell, Status } from './ui';
import { LoginPage } from '../pages/LoginPage';
import { ManagePage } from '../pages/ManagePage';

export function ManagementAccess() {
  const [username, setUsername] = useState<string | null>(null);
  const [status, setStatus] = useState<'checking' | 'ready' | 'anonymous' | 'error'>('checking');
  const [mounted, setMounted] = useState(false);
  const [retry, setRetry] = useState(0);
  async function authenticated() {
    const session = await api.session();
    setUsername(session.username); setStatus('ready'); setMounted(true);
  }
  useEffect(() => {
    const controller = new AbortController();
    setStatus('checking');
    api.session(controller.signal).then(session => {
      if (!controller.signal.aborted) { setUsername(session.username); setStatus('ready'); setMounted(true); }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setStatus(error instanceof ApiError && error.status === 401 ? 'anonymous' : 'error');
    });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    const expired = () => { setUsername(null); setStatus('anonymous'); };
    addEventListener('fakedex:unauthorized', expired);
    return () => removeEventListener('fakedex:unauthorized', expired);
  }, []);
  async function logout() {
    await api.logout(); setUsername(null); setMounted(false); setStatus('anonymous');
  }
  return <>
    {(status === 'checking' || status === 'error') && <Shell><div className="mx-auto max-w-2xl px-4"><Status
      message={status === 'checking' ? 'Checking your session…' : 'Unable to check your session. Please try again.'}
      retry={status === 'error' ? () => setRetry(value => value + 1) : undefined} /></div></Shell>}
    {status === 'anonymous' && <LoginPage onAuthenticated={authenticated} expired={mounted} />}
    {mounted && <div hidden={status !== 'ready'}><ManagePage username={username ?? ''} onLogout={logout} /></div>}
  </>;
}
