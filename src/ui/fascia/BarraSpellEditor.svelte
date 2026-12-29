<script lang="ts">
  import { onMount } from 'svelte';
  import {
    BARRA_MODI,
    CATEGORIE,
    defaultBarra,
    type BarraFile,
    type BarraModo,
  } from '../../nebbie/fascia/barraSpell';

  /**
   * "Incantesimi nella barra…" (fork cellogt1-web, 29/12/2026): per ogni personaggio, quali buff
   * mostrare sotto le barre (fissi o temporanei) e con quale sigla. Salva solo i personaggi
   * toccati.
   */
  let {
    profiles,
    activeProfileId,
    load,
    onsave,
    onclose,
  }: {
    profiles: { id: string; nome: string }[];
    activeProfileId: string | undefined;
    load: (profileId: string) => Promise<BarraFile>;
    onsave: (files: Record<string, BarraFile>) => void;
    onclose: () => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  let profileId = $state<string | undefined>(activeProfileId ?? profiles[0]?.id);
  let files = $state<Record<string, BarraFile>>({});
  let toccati = $state<Record<string, boolean>>({});
  let solo = $state(false);

  async function ensure(pid: string | undefined) {
    if (!pid || files[pid]) return;
    try {
      files[pid] = await load(pid);
    } catch {
      files[pid] = defaultBarra();
    }
  }

  onMount(() => void ensure(profileId));
  $effect(() => void ensure(profileId));

  const file = $derived(profileId ? files[profileId] : undefined);
  const voce = (nome: string) => file?.voci.find((v) => v.nome === nome);
  const visibili = $derived(file ? file.voci.filter((v) => v.modo !== 'nascosto').length : 0);

  function setModo(nome: string, modo: BarraModo) {
    const v = voce(nome);
    if (!v || !profileId) return;
    v.modo = modo;
    toccati[profileId] = true;
  }

  function setSigla(nome: string, sigla: string) {
    const v = voce(nome);
    if (!v || !profileId) return;
    v.sigla = sigla;
    toccati[profileId] = true;
  }

  function save() {
    const out: Record<string, BarraFile> = {};
    for (const pid of Object.keys(toccati)) {
      const f = $state.snapshot(files[pid]) as BarraFile;
      for (const v of f.voci) v.sigla = v.sigla.trim() || v.nome.slice(0, 3).toUpperCase();
      out[pid] = f;
    }
    onsave(out);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}></div>
<div
  class="dialog"
  role="dialog"
  aria-modal="true"
  aria-labelledby="barra-title"
  tabindex="-1"
  onkeydown={(e) => e.key === 'Escape' && onclose()}
>
  <header>
    <h2 id="barra-title">Incantesimi nella barra</h2>
    <button class="close" onclick={onclose} aria-label="Chiudi">✕</button>
  </header>
  <div class="tools">
    <label
      >Personaggio
      <select bind:value={profileId}>
        {#each profiles as p (p.id)}<option value={p.id}>{p.nome}</option>{/each}
      </select>
    </label>
    <label class="inline"><input type="checkbox" bind:checked={solo} /> solo quelli visibili</label>
  </div>
  <p class="hint">
    <b>Fisso</b>: sempre nella barra, grigio quando non c'è. <b>Temporaneo</b>: compare quando lo
    lanci e sparisce un tick dopo la scadenza. Verde da 2 tick, giallo a 1, arancio a 0, rosso alla
    scadenza per un tick. Fissi prima, poi temporanei, nell'ordine dell'elenco. Sanctuary e
    fireshield stanno sempre nei quadretti accanto al tick.
  </p>
  <div class="list">
    {#if !profiles.length}
      <p class="hint">Crea prima un personaggio in Profili….</p>
    {:else if !file}
      <p class="hint">Carico…</p>
    {:else}
      {#each CATEGORIE as c (c.nome)}
        {@const righe = c.incantesimi.filter((s) => !solo || voce(s.nome)?.modo !== 'nascosto')}
        {#if righe.length}
          <h3>{c.nome}</h3>
          {#each righe as s (s.nome)}
            {@const v = voce(s.nome)}
            <div class="row" class:on={v?.modo !== 'nascosto'}>
              <span class="nome">{s.nome}</span>
              <input
                class="sigla"
                value={v?.sigla ?? ''}
                maxlength="5"
                spellcheck="false"
                oninput={(e) => setSigla(s.nome, e.currentTarget.value)}
              />
              <div class="modi" role="radiogroup" aria-label={s.nome}>
                {#each BARRA_MODI as m (m)}
                  <label
                    ><input
                      type="radio"
                      name={`m-${s.nome}`}
                      checked={v?.modo === m}
                      onchange={() => setModo(s.nome, m)}
                    />
                    {m}</label
                  >
                {/each}
              </div>
            </div>
          {/each}
        {/if}
      {/each}
    {/if}
  </div>
  <footer>
    <small class="count">{visibili} nella barra</small>
    <span class="spacer"></span>
    <button onclick={onclose}>Annulla</button>
    <button class="primary" onclick={save}>Salva</button>
  </footer>
</div>

<style>
  .backdrop {
    position: fixed;
    z-index: 10010;
    inset: 0;
    background: #0009;
  }
  .dialog {
    position: fixed;
    z-index: 10011;
    inset: 40px;
    max-width: 720px;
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
    gap: 12px;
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
    margin: 12px 0 4px;
    font-size: 11px;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .close {
    border: 0;
    background: none;
    color: var(--text-dim);
  }
  .hint {
    margin: 0 16px 8px;
    font-size: 12px;
    color: var(--text-dim);
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 0 16px 8px;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 70px auto;
    align-items: center;
    gap: 10px;
    padding: 2px 4px;
    border-top: 1px solid var(--border);
  }
  .row.on .nome {
    color: var(--text);
    font-weight: 600;
  }
  .nome {
    font-family: var(--font-mono);
    color: var(--text-dim);
  }
  .sigla {
    padding: 2px 6px;
    font-family: var(--font-mono);
    text-transform: uppercase;
  }
  .modi {
    display: flex;
    gap: 10px;
  }
  .modi label {
    white-space: nowrap;
  }
  .count {
    color: var(--text-dim);
  }
  .spacer {
    flex: 1;
  }
</style>
