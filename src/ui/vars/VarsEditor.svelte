<script lang="ts">
  import { onMount } from 'svelte';
  import { nameProblem, newVarId, NESSUNA, type VarDef } from '../../nebbie/vars/vars';

  /**
   * Finestra "Variabili…" (fork cellogt1-web, 27/12/2026). A sinistra l'elenco delle variabili,
   * uguale per tutti i personaggi (nome, categoria, predefinito, descrizione); a destra i valori
   * del personaggio scelto. "Salva" scrive tutto, "Annulla" lascia com'era.
   */
  let {
    defs,
    profiles,
    activeProfileId,
    loadValues,
    usage,
    onsave,
    onclose,
  }: {
    defs: VarDef[];
    profiles: { id: string; nome: string }[];
    activeProfileId: string | undefined;
    loadValues: (profileId: string) => Promise<Record<string, string>>;
    /** Dove è usata una variabile (alias, trigger, pulsanti). */
    usage: (nome: string) => string[];
    onsave: (defs: VarDef[], valori: Record<string, Record<string, string>>) => void;
    onclose: () => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  let draft = $state<VarDef[]>(structuredClone($state.snapshot(defs) as VarDef[]));
  /** Nome di partenza di ogni variabile (per riconoscere le rinominate). */
  // svelte-ignore state_referenced_locally
  const originalName = new Map(defs.map((d) => [d.id, d.nome]));
  // svelte-ignore state_referenced_locally
  let selectedId = $state<string | undefined>(defs[0]?.id);
  // svelte-ignore state_referenced_locally
  let profileId = $state<string | undefined>(activeProfileId ?? profiles[0]?.id);
  /** Valori per profilo, per id di variabile (così seguono le rinominate). */
  let values = $state<Record<string, Record<string, string>>>({});
  let loaded = $state(false);
  let message = $state('');
  let newCategory = $state('');
  let addingCategory = $state(false);
  let confirmDelete = $state<string | undefined>();

  onMount(async () => {
    const byName = new Map(draft.map((d) => [d.nome, d.id]));
    const out: Record<string, Record<string, string>> = {};
    for (const p of profiles) {
      const raw = await loadValues(p.id);
      const v: Record<string, string> = {};
      for (const [nome, val] of Object.entries(raw)) {
        const id = byName.get(nome);
        if (id) v[id] = val;
      }
      out[p.id] = v;
    }
    values = out;
    loaded = true;
  });

  const selected = $derived(draft.find((d) => d.id === selectedId));
  const categories = $derived([...new Set(draft.map((d) => d.categoria))]);
  const grouped = $derived(
    categories.map((c) => ({ categoria: c, vars: draft.filter((d) => d.categoria === c) })),
  );

  /** Problemi che impediscono il salvataggio, per id. */
  const problems = $derived.by(() => {
    // mappe temporanee ricalcolate a ogni cambio
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const out = new Map<string, string>();
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const seen = new Map<string, string>();
    for (const d of draft) {
      const p = nameProblem(d.nome);
      if (p) out.set(d.id, p);
      else if (seen.has(d.nome)) {
        out.set(d.id, `"${d.nome}" c'è già`);
        out.set(seen.get(d.nome)!, `"${d.nome}" c'è già`);
      } else seen.set(d.nome, d.id);
      if (!d.categoria.trim()) out.set(d.id, 'categoria vuota');
    }
    return out;
  });

  /** Variabile rinominata: dove andrebbe corretto il nome vecchio. */
  const renamedUsage = $derived.by(() => {
    if (!selected) return [];
    const old = originalName.get(selected.id);
    if (!old || old === selected.nome) return [];
    return usage(old);
  });

  function add() {
    const cat = selected?.categoria ?? categories[0] ?? 'Altro';
    let n = 1;
    while (draft.some((d) => d.nome === `nuova${n}`)) n++;
    const d: VarDef = {
      id: newVarId(),
      nome: `nuova${n}`,
      categoria: cat,
      predefinito: NESSUNA,
      descrizione: '',
    };
    draft = [...draft, d];
    selectedId = d.id;
    confirmDelete = undefined;
  }

  function remove(d: VarDef) {
    const used = usage(originalName.get(d.id) ?? d.nome);
    if (used.length && confirmDelete !== d.id) {
      confirmDelete = d.id;
      message = `"${d.nome}" è usata in: ${used.join(', ')}. Premi di nuovo Elimina per eliminarla lo stesso.`;
      return;
    }
    draft = draft.filter((x) => x.id !== d.id);
    selectedId = draft[0]?.id;
    confirmDelete = undefined;
    message = `"${d.nome}" eliminata (non ancora salvato).`;
  }

  function applyNewCategory() {
    const c = newCategory.trim();
    if (selected && c) selected.categoria = c;
    newCategory = '';
    addingCategory = false;
  }

  function value(d: VarDef): string {
    return (profileId && values[profileId]?.[d.id]) || '';
  }

  function setValue(d: VarDef, v: string) {
    if (!profileId) return;
    values[profileId] = { ...(values[profileId] ?? {}), [d.id]: v };
  }

  function save() {
    if (problems.size) return (message = 'Sistema prima le variabili segnate in rosso.');
    const clean = draft.map((d) => ({
      ...d,
      nome: d.nome.trim(),
      categoria: d.categoria.trim(),
      predefinito: d.predefinito.trim() || NESSUNA,
      descrizione: d.descrizione.trim(),
    }));
    const out: Record<string, Record<string, string>> = {};
    for (const p of profiles) {
      const v: Record<string, string> = {};
      for (const d of clean) {
        const val = (values[p.id]?.[d.id] ?? '').trim();
        if (val && val !== d.predefinito) v[d.nome] = val;
      }
      out[p.id] = v;
    }
    onsave(clean, out);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}></div>
<div
  class="dialog"
  role="dialog"
  aria-modal="true"
  aria-labelledby="var-title"
  tabindex="-1"
  onkeydown={(e) => e.key === 'Escape' && onclose()}
>
  <header>
    <h2 id="var-title">Variabili del personaggio</h2>
    <button class="close" onclick={onclose} aria-label="Chiudi">✕</button>
  </header>
  <p class="hint">
    Nei comandi (alias, pulsanti, trigger) <code>{'{slash}'}</code> diventa il valore del
    personaggio collegato; <code>#var impugnata {'{slash}'}</code> la cambia da dentro un comando.
    Nella riga di comando: <code>setslash spada</code>, <code>setslash</code> (mostra),
    <code>var</code> (elenco).
  </p>
  {#if message}<p class="msg">{message}</p>{/if}
  <div class="cols">
    <section class="defs">
      <div class="coltitle">
        <span>Elenco (uguale per tutti)</span>
        <button onclick={add}>+ Nuova variabile</button>
      </div>
      <div class="scroll">
        {#each grouped as g (g.categoria)}
          <h3>{g.categoria}</h3>
          {#each g.vars as d (d.id)}
            <button
              class="item"
              class:on={d.id === selectedId}
              class:bad={problems.has(d.id)}
              title={problems.get(d.id) ?? d.descrizione}
              onclick={() => {
                selectedId = d.id;
                confirmDelete = undefined;
              }}
            >
              <code>{d.nome}</code>
              <span class="desc">{d.descrizione}</span>
            </button>
          {/each}
        {/each}
      </div>
      {#if selected}
        <div class="card">
          <label
            >Nome
            <input bind:value={selected.nome} spellcheck="false" />
          </label>
          {#if problems.has(selected.id)}<small class="err">{problems.get(selected.id)}</small>{/if}
          {#if renamedUsage.length}
            <small class="warn"
              >Rinominata da "{originalName.get(selected.id)}": correggi a mano in {renamedUsage.join(
                ', ',
              )}.</small
            >
          {/if}
          <label
            >Categoria
            {#if addingCategory}
              <span class="row">
                <input
                  bind:value={newCategory}
                  placeholder="nome della nuova categoria"
                  onkeydown={(e) => e.key === 'Enter' && applyNewCategory()}
                />
                <button onclick={applyNewCategory}>OK</button>
              </span>
            {:else}
              <select
                value={selected.categoria}
                onchange={(e) => {
                  const v = e.currentTarget.value;
                  if (v === '__nuova') {
                    newCategory = '';
                    addingCategory = true;
                  } else if (selected) selected.categoria = v;
                }}
              >
                {#each categories as c (c)}<option value={c}>{c}</option>{/each}
                <option value="__nuova">Nuova categoria…</option>
              </select>
            {/if}
          </label>
          <label
            >Predefinito
            <input bind:value={selected.predefinito} spellcheck="false" placeholder={NESSUNA} />
          </label>
          <label
            >Descrizione
            <input bind:value={selected.descrizione} />
          </label>
          <div class="row">
            <code class="cmd">set{selected.nome} · {`{${selected.nome}}`}</code>
            <span class="spacer"></span>
            <button class="danger" onclick={() => selected && remove(selected)}>Elimina</button>
          </div>
        </div>
      {/if}
    </section>
    <section class="vals">
      <div class="coltitle">
        <span>Valori di</span>
        <select bind:value={profileId}>
          {#each profiles as p (p.id)}<option value={p.id}>{p.nome}</option>{/each}
        </select>
      </div>
      <div class="scroll">
        {#if !profiles.length}
          <p class="hint">Crea prima un personaggio in Profili….</p>
        {:else if !loaded}
          <p class="hint">Carico i valori…</p>
        {:else}
          {#each grouped as g (g.categoria)}
            <h3>{g.categoria}</h3>
            {#each g.vars as d (d.id)}
              <label class="val">
                <code>{d.nome}</code>
                <input
                  value={value(d)}
                  placeholder={d.predefinito || NESSUNA}
                  spellcheck="false"
                  oninput={(e) => setValue(d, e.currentTarget.value)}
                />
              </label>
            {/each}
          {/each}
        {/if}
      </div>
    </section>
  </div>
  <footer>
    <small class="count">{draft.length} variabili</small>
    <span class="spacer"></span>
    <button onclick={onclose}>Annulla</button>
    <button class="primary" disabled={problems.size > 0 || !loaded} onclick={save}>Salva</button>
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
    inset: 50px;
    max-width: 980px;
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
  footer {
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
  h3 {
    margin: 10px 0 4px;
    font-size: 11px;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .close {
    border: 0;
    background: none;
    color: var(--text-dim);
  }
  .hint,
  .msg {
    margin: 8px 16px 0;
    font-size: 12px;
    color: var(--text-dim);
  }
  .msg {
    color: var(--c-gold);
  }
  .cols {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    padding: 8px 16px 12px;
  }
  section {
    min-height: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 8px 10px;
  }
  .coltitle {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-dim);
  }
  .coltitle span {
    flex: 1;
  }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .item {
    display: flex;
    gap: 10px;
    width: 100%;
    padding: 4px 6px;
    border: 1px solid transparent;
    border-radius: 4px;
    background: none;
    color: var(--text);
    text-align: left;
    cursor: pointer;
  }
  .item:hover {
    border-color: var(--border);
  }
  .item.on {
    border-color: var(--accent);
    background: var(--bg-sunken);
  }
  .item.bad {
    background: var(--err-bg);
  }
  .item code {
    min-width: 90px;
  }
  .desc {
    color: var(--text-dim);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }
  .card label {
    display: grid;
    grid-template-columns: 90px 1fr;
    align-items: center;
    gap: 8px;
    color: var(--text-dim);
  }
  .card input,
  .card select {
    width: 100%;
    padding: 3px 6px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .val {
    display: grid;
    grid-template-columns: 110px 1fr;
    align-items: center;
    gap: 8px;
    padding: 2px 0;
  }
  .val input {
    width: 100%;
    padding: 3px 6px;
    font-family: var(--font-mono);
  }
  .val input::placeholder {
    color: var(--text-dim);
    opacity: 0.6;
  }
  code {
    font-family: var(--font-mono);
  }
  .cmd {
    color: var(--text-dim);
    font-size: 12px;
  }
  .err {
    color: var(--c-red, #e66);
  }
  .warn {
    color: var(--c-gold);
  }
  .danger {
    color: var(--c-red, #e66);
  }
  .count {
    color: var(--text-dim);
  }
  .spacer {
    flex: 1;
  }
</style>
