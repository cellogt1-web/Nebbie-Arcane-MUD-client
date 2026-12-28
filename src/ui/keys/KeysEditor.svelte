<script lang="ts">
  import {
    addDadoMudKeys,
    comboOf,
    GLOBAL,
    keyLabel,
    keyProblems,
    newKeyId,
    type KeyBind,
    type KeysFile,
  } from '../../nebbie/keys/keys';
  import type { VarChip } from '../../nebbie/vars/vars';
  import type { ActionButton } from '../../core/buttons/model';
  import VarChips from '../vars/VarChips.svelte';

  /**
   * Finestra "Tasti…" (fork cellogt1-web, 28/12/2026): un tasto o una combinazione manda un
   * comando come se l'avessi scritto. Lavora su una copia: niente cambia finché non si salva.
   */
  let {
    file,
    profiles,
    buttons,
    vars,
    onsave,
    onclose,
  }: {
    file: KeysFile;
    profiles: { id: string; nome: string }[];
    /** Pulsanti, per avvisare se un tasto è anche la scorciatoia di un pulsante. */
    buttons: ActionButton[];
    vars: VarChip[];
    onsave: (f: KeysFile) => void;
    onclose: () => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  let list = $state<KeyBind[]>(structuredClone($state.snapshot(file) as KeysFile).tasti);
  // svelte-ignore state_referenced_locally
  let selectedId = $state<string | undefined>(list[0]?.id);
  let capturing = $state(false);
  let message = $state('');
  let query = $state('');

  const selected = $derived(list.find((k) => k.id === selectedId));
  const problems = $derived(keyProblems(list));
  const profileName = (id: string) =>
    id === GLOBAL ? 'tutti' : (profiles.find((p) => p.id === id)?.nome ?? '?');
  const shown = $derived(
    list.filter((k) => {
      const q = query.trim().toLowerCase();
      return !q || keyLabel(k.tasto).toLowerCase().includes(q) || k.comando.includes(q);
    }),
  );

  /** Scorciatoia del pulsante nello stesso formato dei tasti (`Alt+1` → `Alt+Digit1`). */
  const buttonCombo = (t: string) => t.replace(/^Alt\+(\d)$/, 'Alt+Digit$1');
  const buttonClash = $derived(
    selected?.tasto
      ? buttons.find((b) => b.tasto && buttonCombo(b.tasto) === selected.tasto)
      : undefined,
  );

  function add() {
    const k: KeyBind = { id: newKeyId(), tasto: '', comando: '', ambito: GLOBAL, attivo: true };
    list = [...list, k];
    selectedId = k.id;
    capturing = true;
    message = 'Premi il tasto o la combinazione…';
  }

  function remove(id: string) {
    list = list.filter((k) => k.id !== id);
    if (selectedId === id) selectedId = list[0]?.id;
  }

  function dadomud() {
    const r = addDadoMudKeys(list);
    list = r.tasti;
    message = r.aggiunti
      ? `${r.aggiunti} tasti aggiunti (tastierino, F1-F6 armi, F10-F12 assist). Le armi e gli assist vanno accesi in Impostazioni → Comandi del DadoMud.`
      : 'I tasti del DadoMud ci sono già tutti.';
  }

  function onkeydown(e: KeyboardEvent) {
    if (!capturing) {
      if (e.key === 'Escape') onclose();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      capturing = false;
      message = '';
      return;
    }
    if (/^(Shift|Control|Alt|Meta)/.test(e.code)) return;
    const c = comboOf(e);
    if (!c) {
      message =
        'Questo tasto serve per scrivere: usa F1-F12, il tastierino, oppure Ctrl, Alt o ⌘/Win insieme a un tasto.';
      return;
    }
    if (selected) selected.tasto = c;
    capturing = false;
    message = '';
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}></div>
<div
  class="dialog"
  role="dialog"
  aria-modal="true"
  aria-labelledby="keys-title"
  tabindex="-1"
  onkeydowncapture={onkeydown}
>
  <header>
    <h2 id="keys-title">Tasti</h2>
    <button class="close" onclick={onclose} aria-label="Chiudi">✕</button>
  </header>
  <div class="tools">
    <input type="search" placeholder="cerca tasto o comando" bind:value={query} />
    <button onclick={add}>+ Nuovo tasto</button>
    <button onclick={dadomud} title="Tastierino per i movimenti, F1-F6 armi, F10-F12 assist"
      >Tasti del DadoMud</button
    >
  </div>
  <p class="hint">
    Il tasto manda il comando come se l'avessi scritto: valgono alias, <code>;</code>,
    <code>{'{variabili}'}</code> e i comandi del client. Funziona anche mentre scrivi nella riga di comando.
    Se lo stesso tasto c'è per tutti e per un personaggio, vale quello del personaggio.
  </p>
  {#if message}<p class="msg">{message}</p>{/if}
  <div class="list">
    <table>
      <thead><tr><th></th><th>Tasto</th><th>Comando</th><th>Vale per</th><th></th></tr></thead>
      <tbody>
        {#each shown as k (k.id)}
          <tr
            class:on={k.id === selectedId}
            class:bad={problems.has(k.id)}
            title={problems.get(k.id) ?? ''}
            onclick={() => {
              selectedId = k.id;
              capturing = false;
            }}
          >
            <td class="c"><input type="checkbox" bind:checked={k.attivo} /></td>
            <td><code>{k.tasto ? keyLabel(k.tasto) : '—'}</code></td>
            <td><code>{k.comando}</code></td>
            <td>{profileName(k.ambito)}</td>
            <td class="c"
              ><button class="x" onclick={() => remove(k.id)} title="Elimina">✕</button></td
            >
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if selected}
    <div class="card">
      <div class="row">
        <span class="lab">Tasto</span>
        <button class="capture" class:on={capturing} onclick={() => (capturing = !capturing)}
          >{capturing
            ? 'Premi il tasto… (Esc annulla)'
            : selected.tasto
              ? keyLabel(selected.tasto)
              : 'Premi per scegliere'}</button
        >
        <span class="lab">Vale per</span>
        <select bind:value={selected.ambito}>
          <option value={GLOBAL}>tutti i personaggi</option>
          {#each profiles as p (p.id)}<option value={p.id}>{p.nome}</option>{/each}
        </select>
      </div>
      {#if buttonClash}
        <small class="warn"
          >Anche il pulsante "{buttonClash.etichetta}" usa questo tasto: vince il tasto.</small
        >
      {/if}
      <div class="row">
        <span class="lab">Comando</span>
        <input class="cmd" bind:value={selected.comando} spellcheck="false" placeholder="cslash" />
      </div>
      <VarChips {vars} set={(t) => selected && (selected.comando = t)} />
    </div>
  {/if}
  <footer>
    <small class="count">{list.length} tasti</small>
    <span class="spacer"></span>
    <button onclick={onclose}>Annulla</button>
    <button
      class="primary"
      disabled={problems.size > 0}
      onclick={() => onsave({ versione: 1, tasti: $state.snapshot(list) as KeyBind[] })}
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
    inset: 50px;
    max-width: 760px;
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
  .tools input {
    flex: 1;
    min-width: 0;
  }
  .hint,
  .msg {
    margin: 0 16px 8px;
    font-size: 12px;
    color: var(--text-dim);
  }
  .msg {
    color: var(--c-gold);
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
    padding: 4px;
    border-top: 1px solid var(--border);
    cursor: pointer;
  }
  tr.on td {
    background: var(--bg-sunken);
  }
  tr.bad td {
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
  .card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 8px 16px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .lab {
    color: var(--text-dim);
    min-width: 64px;
  }
  .capture {
    min-width: 220px;
    font-family: var(--font-mono);
  }
  .capture.on {
    border-color: var(--accent);
    color: var(--c-gold);
  }
  .cmd {
    flex: 1;
    padding: 3px 6px;
    font-family: var(--font-mono);
  }
  .warn {
    color: var(--c-gold);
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
