import type { Pokemon, PokemonPage } from './types';

export class ApiError extends Error {
  constructor(public readonly status: number) {
    super('Unable to complete the request.');
  }
}

async function request<T>(path: string, method = 'GET', data?: Pokemon, signal?: AbortSignal): Promise<T> {
  const csrf = method !== 'GET' ? await request<{ headerName: string; token: string }>('/auth/csrf') : null;
  const response = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(data ? { 'Content-Type': 'application/json' } : {}), ...(csrf ? { [csrf.headerName]: csrf.token } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event('fakedex:unauthorized'));
    throw new ApiError(response.status);
  }
  if (response.status === 204) return undefined as T;
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Invalid API response.');
  return response.json() as Promise<T>;
}

async function listAll(signal?: AbortSignal): Promise<Pokemon[]> {
  const items: Pokemon[] = [];
  let page = 0;
  let total: number;
  do {
    const result = await request<PokemonPage>(`/pokemons?page=${page}&size=100`, 'GET', undefined, signal);
    if (!Array.isArray(result.items) || !Number.isInteger(result.total) || result.total < 0) throw new Error('Invalid catalog response.');
    items.push(...result.items);
    total = result.total;
    if (!result.items.length) break;
    page++;
  } while (items.length < total);
  return [...new Map(items.map(pokemon => [pokemon.number, pokemon])).values()].sort((a, b) => a.number - b.number);
}

export const api = {
  listAll,
  get: (number: number, signal?: AbortSignal) => request<Pokemon>(`/pokemons/${number}`, 'GET', undefined, signal),
  create: (pokemon: Pokemon) => request<Pokemon>('/pokemons', 'POST', pokemon),
  update: (number: number, pokemon: Pokemon) => request<Pokemon>(`/pokemons/${number}`, 'PUT', pokemon),
  remove: (number: number) => request<void>(`/pokemons/${number}`, 'DELETE'),
  session: (signal?: AbortSignal) => request<{ username: string }>('/auth/session', 'GET', undefined, signal),
  logout: () => request<void>('/auth/logout', 'POST'),
  async login(username: string, password: string) {
    const csrf = await request<{ headerName: string; token: string }>('/auth/csrf');
    const response = await fetch('/api/auth/login', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', [csrf.headerName]: csrf.token },
      body: new URLSearchParams({ username, password }), signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new ApiError(response.status);
  },
};

export const speciesNumber = (number: number) => String(number).padStart(3, '0');

export function speciesImage(path: string | null): string | undefined {
  if (!path) return undefined;
  try {
    const url = new URL(path, document.baseURI);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}

export function operationError(error: unknown, action: 'load' | 'save' | 'delete'): string {
  const status = error instanceof ApiError ? error.status : undefined;
  if (status === 401) return 'Your session has expired. Sign in again to continue. Your form values have been kept.';
  if (status === 403) return 'Access denied or security token expired. Refresh your session before trying again. Your form values have been kept.';
  if (status === 409) return action === 'delete'
    ? 'This species is used in another evolution chain. Remove those references before deleting it.'
    : 'Unable to save: the number is already registered or an evolution number does not exist. Check the number and evolution chain.';
  if (status === 404) return 'This species no longer exists. Refresh the list and create a new species if needed. Your form values have been kept.';
  if (status === 400) return 'Check the fields, types and evolution numbers. Measurements must be positive with at most three decimal places.';
  return action === 'load' ? 'Unable to load this species. Check your connection and try again.'
    : 'Could not confirm the change. Your form values have been kept. Refresh the list to check the result before trying again.';
}
