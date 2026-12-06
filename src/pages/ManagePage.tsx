import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api, operationError, speciesImage, speciesNumber } from '../api';
import { Button, inputClass, linkClass, panel, Shell, Status } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { pokemonTypes } from '../types';
import type { Pokemon, PokemonType } from '../types';

const textFields = ['number', 'name', 'description', 'category', 'ability', 'heightMeters', 'weightKg', 'image', 'shinyImage', 'alternateImage', 'alternateShinyImage', 'evolutions'] as const;
type TextField = typeof textFields[number];
type Draft = Record<TextField, string> & { types: PokemonType[] };

function draftFrom(pokemon?: Pokemon): Draft {
  return {
    number: pokemon ? String(pokemon.number) : '', name: pokemon?.name ?? '', description: pokemon?.description ?? '',
    category: pokemon?.category ?? '', ability: pokemon?.ability ?? '',
    heightMeters: pokemon?.heightMeters == null ? '' : String(pokemon.heightMeters),
    weightKg: pokemon?.weightKg == null ? '' : String(pokemon.weightKg),
    image: pokemon?.image ?? '', shinyImage: pokemon?.shinyImage ?? '', alternateImage: pokemon?.alternateImage ?? '',
    alternateShinyImage: pokemon?.alternateShinyImage ?? '', types: pokemon ? [...pokemon.types] : [],
    evolutions: pokemon?.evolutions.join(', ') ?? '',
  };
}

function validate(draft: Draft): string {
  if (['name', 'category', 'ability', 'image'].some(name => !draft[name as TextField].trim())) return 'Fill in the required fields.';
  if (draft.types.length < 1 || draft.types.length > 2) return 'Choose one or two types.';
  const numbers = draft.evolutions.trim() ? draft.evolutions.split(',').map(value => value.trim()) : [];
  if (numbers.length > 20 || numbers.some(value => !/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 2147483647)
    || new Set(numbers.map(Number)).size !== numbers.length) return 'Enter up to 20 distinct positive evolution numbers separated by commas.';
  for (const name of ['image', 'shinyImage', 'alternateImage', 'alternateShinyImage'] as const) {
    if (draft[name].trim() && !speciesImage(draft[name].trim())) return 'Images must use a relative path or an HTTP(S) URL.';
  }
  return '';
}

function payload(draft: Draft): Pokemon {
  return {
    number: Number(draft.number), name: draft.name.trim(), category: draft.category.trim(), ability: draft.ability.trim(),
    description: draft.description.trim() || null, image: draft.image.trim(), shinyImage: draft.shinyImage.trim() || null,
    alternateImage: draft.alternateImage.trim() || null, alternateShinyImage: draft.alternateShinyImage.trim() || null,
    heightMeters: draft.heightMeters === '' ? null : Number(draft.heightMeters), weightKg: draft.weightKg === '' ? null : Number(draft.weightKg),
    types: draft.types, evolutions: draft.evolutions.trim() ? draft.evolutions.split(',').map(Number) : [],
  };
}

export function ManagePage({ username, onLogout }: { username: string; onLogout: () => Promise<void> }) {
  const catalog = useCatalog();
  const [draft, setDraft] = useState<Draft>(() => draftFrom());
  const [editingNumber, setEditingNumber] = useState<number | null>(null);
  const [filter, setFilter] = useState('');
  const [dirty, setDirty] = useState(false);
  const [working, setWorking] = useState(false);
  const lock = useRef(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const numberInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const busy = working || catalog.status === 'loading';
  useEffect(() => { document.title = 'Manage species · Fakedex'; }, []);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty || busy) { event.preventDefault(); event.returnValue = ''; } };
    addEventListener('beforeunload', beforeUnload);
    return () => removeEventListener('beforeunload', beforeUnload);
  }, [dirty, busy]);
  function setBusy(value: boolean) { lock.current = value; setWorking(value); }
  function messages(message = '', failure = '') { setNotice(message); setError(failure); }
  function setEditor(pokemon?: Pokemon) {
    setDraft(draftFrom(pokemon)); setEditingNumber(pokemon?.number ?? null); setDirty(false);
  }
  function change(name: TextField, value: string) {
    setDraft(previous => ({ ...previous, [name]: value })); setDirty(true);
  }
  function canDiscard() { return !dirty || window.confirm('Discard your unsaved changes?'); }
  function newSpecies() {
    if (busy || !canDiscard()) return;
    setEditor(); messages(); numberInput.current?.focus();
  }
  async function logout() {
    if (busy || lock.current || !canDiscard()) return;
    setBusy(true); messages('Signing out…');
    try { await onLogout(); }
    catch (failure) { messages('', operationError(failure, 'save')); }
    finally { setBusy(false); }
  }
  async function editSpecies(number: number) {
    if (busy || lock.current || !canDiscard()) return;
    setBusy(true); messages('Loading species…');
    try { setEditor(await api.get(number)); messages(); }
    catch (failure) { messages('', operationError(failure, 'load')); }
    finally { setBusy(false); }
  }
  // Focus after loading has re-enabled the editor.
  useEffect(() => { if (!busy && editingNumber !== null) nameInput.current?.focus(); }, [busy, editingNumber]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || lock.current || !event.currentTarget.reportValidity()) return;
    const validation = validate(draft);
    if (validation) { messages('', validation); return; }
    const isNew = editingNumber === null;
    setBusy(true); messages('Saving species…');
    try {
      const saved = isNew ? await api.create(payload(draft)) : await api.update(editingNumber, payload(draft));
      setEditor(saved); messages(isNew ? 'Species created.' : 'Species updated.');
      await catalog.reload();
    } catch (failure) { messages('', operationError(failure, 'save')); }
    finally { setBusy(false); }
  }
  async function deleteSpecies(pokemon: Pokemon) {
    if (busy || lock.current || !window.confirm(`Delete ${speciesNumber(pokemon.number)} · ${pokemon.name}? This cannot be undone.${editingNumber === pokemon.number && dirty ? ' Unsaved changes to this species will also be discarded.' : ''}`)) return;
    setBusy(true); messages('Deleting species…');
    try {
      await api.remove(pokemon.number);
      if (editingNumber === pokemon.number) setEditor();
      messages('Species deleted.'); await catalog.reload();
    } catch (failure) { messages('', operationError(failure, 'delete')); }
    finally { setBusy(false); }
  }
  function renderInput(name: TextField, label: string, options: { required?: boolean; numeric?: boolean; measure?: boolean; help?: string } = {}) {
    return <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold" key={name}>{label}
      <input ref={name === 'number' ? numberInput : name === 'name' ? nameInput : undefined} className={inputClass} name={name} value={draft[name]}
        onChange={event => change(name, event.target.value)} required={options.required} type={options.numeric || options.measure ? 'number' : 'text'}
        readOnly={name === 'number' && editingNumber !== null} min={options.numeric ? 1 : options.measure ? 0.001 : undefined}
        max={options.numeric ? 2147483647 : options.measure ? 9999999.999 : undefined} step={options.measure ? 0.001 : options.numeric ? 1 : undefined}
        maxLength={name === 'evolutions' ? undefined : ['name', 'category', 'ability'].includes(name) ? 100 : 500}
        aria-describedby={options.help} placeholder={name === 'evolutions' ? 'e.g. 1, 2, 3' : undefined} />
    </label>;
  }
  const query = filter.trim().toLowerCase();
  const visible = catalog.items.filter(pokemon => pokemon.name.toLowerCase().includes(query) || String(pokemon.number).includes(query));
  return <Shell actions={<><span className="text-xs text-stone-500">{username}</span><Button id="sign-out" disabled={busy} onClick={() => void logout()}>Sign out</Button></>}><main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
    <div className="mb-6 flex items-start justify-between gap-3"><div>
      <span className="text-xs font-bold tracking-widest text-orange-700 uppercase">Regional archive</span><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">Manage species</h1>
    </div><Button id="new-species" primary disabled={busy} onClick={newSpecies}>New species</Button></div>
    <p id="operation-status" role="status" aria-live="polite" className={notice ? 'mb-4 rounded-xl bg-emerald-100 p-4 text-sm text-emerald-900' : ''}>{notice}</p>
    <p id="operation-error" role="alert" className={error ? 'mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800' : ''}>{error}</p>
    <div className="grid items-start gap-6 lg:grid-cols-[.8fr_1.2fr]">
      <section className={`${panel} min-w-0`} aria-labelledby="species-list-title">
        <h2 id="species-list-title" className="mb-5 text-xl font-bold">Registered species</h2>
        <label className="mb-2 block text-sm font-semibold" htmlFor="species-filter">Filter by name or number</label>
        <input id="species-filter" type="search" className={inputClass} value={filter} disabled={busy} onChange={event => setFilter(event.target.value)} />
        <Button id="refresh-list" className="mt-3" disabled={busy} onClick={() => void catalog.reload()}>Refresh list</Button>
        <Status message={catalog.status === 'loading' ? 'Loading species…' : catalog.status === 'error' ? 'Unable to load the species list. Check your connection and try again.'
          : !catalog.items.length ? 'No species registered yet. Create your first species using the form.' : !visible.length ? 'No species match your filter.' : ''}
          retry={catalog.status === 'error' ? () => void catalog.reload() : undefined} />
        <ul id="species-list" aria-label="Registered species" aria-busy={catalog.status === 'loading'} className="mt-4 divide-y divide-stone-200">
          {catalog.status === 'ready' && visible.map(pokemon => <li key={pokemon.number} data-testid="manage-species" data-number={pokemon.number} className="py-4 wrap-anywhere">
            <strong className="mb-3 block text-sm">{speciesNumber(pokemon.number)} · {pokemon.name}</strong><div className="flex flex-wrap items-center gap-2">
              <Button data-testid="edit-species" aria-label={`Edit ${pokemon.name}`} disabled={busy} onClick={() => void editSpecies(pokemon.number)}>Edit</Button>
              <Button data-testid="delete-species" className="border-red-100 bg-red-50 text-red-800 hover:bg-red-100" aria-label={`Delete ${pokemon.name}`} disabled={busy} onClick={() => void deleteSpecies(pokemon)}>Delete</Button>
              <a href={`index.html?number=${pokemon.number}`} className={`${linkClass} px-2 text-sm`}>View</a>
            </div></li>)}
        </ul>
      </section>
      <section className={`${panel} min-w-0`} aria-labelledby="editor-title">
        <h2 id="editor-title" className="mb-3 text-xl font-bold">{editingNumber === null ? 'New species' : `Edit species ${speciesNumber(editingNumber)}`}</h2>
        <p className="mb-5 text-sm leading-relaxed text-stone-500">Fields marked * are required. Leave unknown measurements blank.</p>
        <form id="species-form" noValidate onSubmit={event => void save(event)} aria-busy={busy}>
          <fieldset disabled={busy} className="min-w-0"><legend className="sr-only">Species details</legend>
            <div className="grid min-w-0 gap-x-4 sm:grid-cols-2">
              {renderInput('number', 'Number *', { required: true, numeric: true })}{renderInput('name', 'Name *', { required: true })}
              {renderInput('category', 'Category *', { required: true })}{renderInput('ability', 'Ability *', { required: true })}
              {renderInput('heightMeters', 'Height (m)', { measure: true })}{renderInput('weightKg', 'Weight (kg)', { measure: true })}
            </div>
            <label className="mb-5 flex flex-col gap-2 text-sm font-semibold">Description<textarea name="description" className={inputClass} maxLength={4000} rows={4} value={draft.description} onChange={event => change('description', event.target.value)} /></label>
            <fieldset className="mb-5"><legend className="mb-3 text-sm font-semibold">Types * (choose one or two)</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {pokemonTypes.map(type => <label key={type} className="flex items-center gap-2 text-sm"><input type="checkbox" name="types" value={type} checked={draft.types.includes(type)} className="size-4 accent-emerald-900" onChange={event => {
                const checked = event.target.checked; setDraft(previous => ({ ...previous, types: checked ? [...previous.types, type] : previous.types.filter(value => value !== type) })); setDirty(true);
              }} />{type[0] + type.slice(1).toLowerCase()}</label>)}
            </div></fieldset>
            {renderInput('image', 'Image path or URL *', { required: true, help: 'image-help' })}
            <p id="image-help" className="mb-5 text-xs leading-relaxed text-stone-500">Use a path such as images/my-species.png or an HTTPS URL. Add local image files to the project before using their paths.</p>
            {renderInput('shinyImage', 'Shiny image')}{renderInput('alternateImage', 'Alternate form image')}{renderInput('alternateShinyImage', 'Alternate shiny image')}
            {renderInput('evolutions', 'Evolution numbers, in display order', { help: 'evolution-help' })}
            <p id="evolution-help" className="mb-5 text-xs leading-relaxed text-stone-500">Optional. Up to 20 distinct registered numbers, separated by commas. May include this species. Register the other species first, then update the chain.</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" id="save-species" primary>{editingNumber === null ? 'Create species' : 'Save changes'}</Button>
              <Button id="cancel-edit" onClick={newSpecies}>{editingNumber === null ? 'Clear form' : 'Cancel edit'}</Button>
              {editingNumber !== null && <a id="view-species" className={`${linkClass} text-sm`} href={`index.html?number=${editingNumber}`}>View entry</a>}
            </div>
          </fieldset>
        </form>
      </section>
    </div>
  </main></Shell>;
}
