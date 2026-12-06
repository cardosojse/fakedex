import type { ButtonHTMLAttributes, ReactNode } from 'react';

export const panel = 'rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7';
export const inputClass = 'w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 read-only:bg-stone-100 disabled:opacity-50';
export const linkClass = 'rounded font-semibold text-stone-600 hover:text-orange-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500';

export function Button({ className = '', primary, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return <button type="button" className={`cursor-pointer rounded-xl border px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500 disabled:cursor-default disabled:opacity-40 ${primary ? 'border-emerald-950 bg-emerald-950 text-white hover:bg-emerald-900' : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'} ${className}`} {...props} />;
}

export function Status({ message, retry }: { message: string; retry?: () => void }) {
  if (!message) return null;
  return <div role="status" aria-live="polite" className={`${panel} my-6 text-center text-stone-500`}>
    <p data-testid="status-message">{message}</p>
    {retry && <Button data-testid="retry-btn" className="mt-4" onClick={retry}>Try again</Button>}
  </div>;
}

export function Shell({ children, count, actions }: { children: ReactNode; count?: string; actions?: ReactNode }) {
  return <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top_left,#dce9db,transparent_60%)] bg-stone-100 font-sans text-stone-800 selection:bg-orange-100">
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur-lg">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-4 sm:gap-6 sm:px-8" aria-label="Main navigation">
        <a href="fakedex.html" className="mr-auto flex items-center gap-2 sm:gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-950 text-xs font-bold text-white">FX</span>
          <span><strong className="block text-sm">Fakedex</strong>{count && <small data-testid="catalog-count" className="block text-xs text-stone-500">{count}</small>}</span>
        </a>
        <a href="index.html" className={`${linkClass} text-xs sm:text-sm`}>Field guide</a>
        <a href="manage.html" className={`${linkClass} text-xs sm:text-sm`}>Manage species</a>
        {actions}
      </nav>
    </header>
    {children}
  </div>;
}
