<script lang="ts">
  import {
    abbrProblem,
    addMissing,
    CAST_TYPE_HELP,
    CAST_TYPES,
    castProblems,
    defaultCastFile,
    type CastFile,
    type CastSpell,
  } from '../../nebbie/cast/cast';
  import { kindOf, type AllRow } from '../../nebbie/spells/abbreviations';

  /**
   * Abbreviazioni incantesimi (fork cellogt1-web, 28/12/2026): carattere di cast, abbreviazione e
   * tipologia di ogni incantesimo. Sostituisce la finestra originale. Lavora su una copia.
   */
  let {
    file,
    allRows,
    onsave,
    onclose,
  }: {
    file: CastFile;
    allRows: AllRow[];
    onsave: (f: CastFile) => void;
    onclose: () => void;
  } = $props();

  type Row = CastSpell & { id: number; nuovo?: boolean };
  let nextId = 0;
  const toRows = (f: CastFile): Row[] =>
    f.incantesimi.map((s) => ({ ...s, id: nextId++ })).sort((a, b) => a.nome.localeCompare(b.nome));

  // svelte-ignore state_referenced_locally
  let prefisso = $state(file.prefisso);
  // svelte-ignore state_referenced_locally
  let rows = $state<Row[]>(toRows(structuredClone($state.snapshot(file) as CastFile)));
  let query = $state('');
  let soloAbbr = $state(false);
  let tipoFiltro = $state('');
  let message = $state('');

  const clean = (r: Row): CastSpell => ({
    nome: r.nome.trim().toLowerCase(),
    abbr: r.abbr.trim().toLowerCase(),
    tipo: r.tipo,
  });
  const problems = $derived(castProblems(rows.map(clean)));
  const prefixProblem = $derived(/\s/.test(prefisso) ? 'senza spazi' : '');
  const shown = $derived(
    rows.filter((r) => {
      const q = query.trim().toLowerCase();
      if (soloAbbr && !r.abbr.trim()) return false;
      if (tipoFiltro && r.tipo !== tipoFiltro) return false;
      return !q || r.nome.includes(q) || r.abbr.includes(q);
    }),
  );
  const withAbbr = $derived(rows.filter((r) => r.abbr.trim()).length);

  function add() {
    query = '';
    rows = [{ id: nextId++, nome: '', abbr: '', tipo: 'standard', nuovo: true }, ...rows];
  }

  function importList() {
    const nomi = allRows.filter((r) => kindOf(r) === 'incantesimo').map((r) => r.nome);
    const { file: f, aggiunti } = addMissing(
      { versione: 1, prefisso, incantesimi: rows.map(clean) },
      nomi,
    );
    rows = toRows(f);
    message = aggiunti.length
      ? `${aggiunti.length} incantesimi nuovi (senza abbreviazione, tipologia standard): ${aggiunti.join(', ')}`
      : "Nessun incantesimo nuovo nell'elenco ALL.";
  }

  function restore() {
    const d = defaultCastFile();
    prefisso = d.prefisso;
    rows = toRows(d);
    message = 'Tabella di partenza ripristinata (non ancora salvata).';
  }

  function save() {
    if (problems.size || prefixProblem)
      return (message = 'Sistema prima le righe segnate in rosso.');
    onsave({ versione: 1, prefisso: prefisso.trim(), incantesimi: rows.map(clean) });
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}></div>
<div
  class="dialog"
  role="dialog"
  aria-modal="true"
  aria-labelledby="cast-title"
  tabindex="-1"
  onkeydown={(e) => e.key === 'Escape' && onclose()}
>
  <header>
    <h2 id="cast-title">Abbreviazioni incantesimi</h2>
    <button class="close" onclick={onclose} aria-label="Chiudi">✕</button>
  </header>
  <div class="tools">
    <label
      class="pre"
      title="Vuoto = l'abbreviazione da sola è già un cast (come il client originale)"
      >Carattere di cast <input
        bind:value={prefisso}
        maxlength="3"
        class:bad={prefixProblem}
      /></label
    >
    <input type="search" placeholder="cerca incantesimo o abbreviazione" bind:value={query} />
    <select bind:value={tipoFiltro}>
      <option value="">tutte le tipologie</option>
      {#each CAST_TYPES as t (t)}<option value={t}>{t}</option>{/each}
    </select>
    <label class="inline"><input type="checkbox" bind:checked={soloAbbr} /> solo abbreviate</label>
  </div>
  <p class="hint">
    {#if prefisso.trim()}
      <code>{prefisso.trim()}sa</code> → <code>cast 'sanctuary' (il tuo pg)</code>; <code>sa</code> da
      solo va al MUD com'è.
    {:else}
      Senza carattere l'abbreviazione da sola è un cast (<code>sa</code> →
      <code>cast 'sanctuary'</code>).
    {/if}
    Valgono per i personaggi con le abbreviazioni attive (Profili…).
  </p>
  <ul class="types">
    {#each CAST_TYPES as t (t)}<li><b>{t}</b>: {CAST_TYPE_HELP[t]}</li>{/each}
  </ul>
  {#if message}<p class="msg">{message}</p>{/if}
  <div class="list">
    <table>
      <thead><tr><th>Incantesimo</th><th>Abbreviazione</th><th>Tipologia</th><th></th></tr></thead>
      <tbody>
        {#each shown as r (r.id)}
          <tr class:bad={problems.has(clean(r).nome)} title={problems.get(clean(r).nome) ?? ''}>
            <td>
              {#if r.nuovo}
                <input bind:value={r.nome} spellcheck="false" placeholder="nome dell'incantesimo" />
              {:else}<code>{r.nome}</code>{/if}
            </td>
            <td
              ><input
                class="abbr"
                class:bad={abbrProblem(r.abbr.trim())}
                bind:value={r.abbr}
                spellcheck="false"
                placeholder="—"
              /></td
            >
            <td>
              <select bind:value={r.tipo} title={CAST_TYPE_HELP[r.tipo]}>
                {#each CAST_TYPES as t (t)}<option value={t}>{t}</option>{/each}
              </select>
            </td>
            <td class="c">
              {#if r.nuovo}<button
                  class="x"
                  onclick={() => (rows = rows.filter((x) => x.id !== r.id))}
                  title="Elimina">✕</button
                >{/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <footer>
    <button onclick={restore}>Predefinite</button>
    <button onclick={add}>+ Nuovo</button>
    <button
      onclick={importList}
      disabled={!allRows.length}
      title={allRows.length
        ? "Aggiunge gli incantesimi dell'elenco ALL che mancano"
        : 'Scrivi ALL nel gioco e scorri tutte le pagine'}>Importa da ALL ({allRows.length})</button
    >
    <small class="count">{rows.length} incantesimi, {withAbbr} con abbreviazione</small>
    <span class="spacer"></span>
    <button onclick={onclose}>Annulla</button>
    <button class="primary" disabled={problems.size > 0 || !!prefixProblem} onclick={save}
      >Salva</button
    >
  </footer>
</div>

<style>
  .backdrop {
    position: fixed;
    z-index: 10002;
    inset: 0;
    background: #0009;
  }
  .dialog {
    position: fixed;
    z-index: 10003;
    inset: 40px;
    max-width: 820px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg-panel);
    box-shadow: 0 20px 60px #000a;
    font-size: 13px;
  }
  header,
  footer,
  .tools {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
  }
  header {
    border-bottom: 1px solid var(--border);
  }
  footer {
    border-top: 1px solid var(--border);
  }
  h2 {
    flex: 1;
    margin: 0;
    font-size: 15px;
  }
  .close {
    border: 0;
    background: none;
    color: var(--text-dim);
  }
  .tools input[type='search'] {
    flex: 1;
    min-width: 0;
  }
  .pre input {
    width: 3em;
    text-align: center;
    font-family: var(--font-mono);
  }
  .inline {
    white-space: nowrap;
  }
  .hint,
  .msg,
  .types {
    margin: 0 16px 6px;
    font-size: 12px;
    color: var(--text-dim);
  }
  .types {
    padding-left: 18px;
  }
  .msg {
    color: var(--c-gold);
    max-height: 4.5em;
    overflow-y: auto;
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 0 16px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th {
    position: sticky;
    top: 0;
    background: var(--bg-panel);
    text-align: left;
    font-weight: normal;
    font-size: 11px;
    color: var(--text-dim);
    padding: 4px;
  }
  td {
    padding: 2px 4px;
    border-top: 1px solid var(--border);
  }
  td input {
    width: 100%;
    padding: 3px 6px;
    font-family: var(--font-mono);
  }
  .abbr {
    max-width: 120px;
  }
  tr.bad td,
  input.bad {
    background: var(--err-bg);
  }
  .c {
    text-align: center;
    width: 40px;
  }
  .x {
    border: 0;
    background: none;
    color: var(--text-dim);
    padding: 2px 6px;
  }
  .count {
    color: var(--text-dim);
  }
  .spacer {
    flex: 1;
  }
  code {
    font-family: var(--font-mono);
  }
</style>
