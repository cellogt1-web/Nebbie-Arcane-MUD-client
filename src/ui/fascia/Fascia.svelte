<script lang="ts">
  import Bars from '../Bars.svelte';
  import type { FasciaSettings } from '../../core/settings';
  import type { SessionState } from '../../core/session';
  import {
    livelloColore,
    spellColore,
    tickColore,
    type Combattente,
  } from '../../nebbie/fascia/fascia';

  /**
   * Barra sotto come il DadoMud (fork cellogt1-web, 29/12/2026, disposizione decisa con Cello):
   * a sinistra combat, barre del pg e dati del pg; a destra i quadretti degli incantesimi uno
   * sopra l'altro e il tick, quadrato alto quanto la barra.
   */
  let { state, opts }: { state: SessionState; opts: FasciaSettings } = $props();

  const f = $derived(state.fascia);
  const pct = (c: Combattente) => (c.livello === undefined ? 0 : Math.round((c.livello / 7) * 100));
  const infoParts = $derived(
    [
      f.info.nome,
      f.info.classe,
      f.info.tank ? `tank ${f.info.tank}` : undefined,
      f.info.impugnata ? `⚔ ${f.info.impugnata}` : undefined,
      f.info.hold ? `✋ ${f.info.hold}` : undefined,
    ].filter(Boolean),
  );
</script>

<div class="fascia">
  <div class="left">
    {#if opts.combat}
      <div class="combat" class:spento={!f.combat}>
        {#if f.combat}
          {#if opts.lag}<span class="lag" title="Il lag arriverà con il Combat">lag --</span>{/if}
          {#if opts.nomi}<span class="nome tank">{f.tank.nome ?? '—'}</span>{/if}
          <div class="cbar {livelloColore(f.tank.livello) ?? ''}" title={f.tank.condizione ?? ''}>
            <div class="fill" style="width:{pct(f.tank)}%"></div>
            {#if opts.condizione}<span>{f.tank.condizione ?? ''}</span>{/if}
          </div>
          <span class="vs">vs</span>
          <div class="cbar {livelloColore(f.mob.livello) ?? ''}" title={f.mob.condizione ?? ''}>
            <div class="fill" style="width:{pct(f.mob)}%"></div>
            {#if opts.condizione}<span>{f.mob.condizione ?? ''}</span>{/if}
          </div>
          {#if opts.nomi}<span class="nome mob">{f.mob.nome ?? '—'}</span>{/if}
          {#if opts.lag}<span class="lag" title="Il lag arriverà con il Combat">lag --</span>{/if}
        {:else}
          <span class="nessuno">nessun combattimento</span>
        {/if}
      </div>
    {/if}
    <Bars vitals={state.vitals} oro={state.oro} />
    {#if opts.incantesimi && f.barra.length}
      <div class="barra">
        {#each f.barra as q (q.chiave)}
          <span class="q mini {spellColore(q)}" title={q.chiave}
            >{q.corto}{#if q.stato === 'attiva' && q.tic !== undefined}<b>{q.tic}</b>{/if}</span
          >
        {/each}
      </div>
    {/if}
    {#if opts.info}
      <div class="info">{infoParts.join(' · ') || '—'}</div>
    {/if}
  </div>
  {#if opts.incantesimi}
    <div class="spells">
      {#each f.spell as q (q.chiave)}
        <div
          class="q {spellColore(q)}"
          title="{q.chiave}: {q.stato === 'mai'
            ? 'non lanciato'
            : q.stato === 'scaduta'
              ? 'scaduto'
              : q.tic === undefined
                ? 'attivo'
                : `${q.tic} tick`}"
        >
          {q.corto}{#if q.stato === 'attiva' && q.tic !== undefined}<b>{q.tic}</b>{/if}
        </div>
      {/each}
    </div>
  {/if}
  {#if opts.tick}
    <div class="tick {tickColore(f.tick)}" title="Secondi al prossimo tick (logica del DadoMud)">
      <small>tick</small>
      <span>{f.tick}</span>
    </div>
  {/if}
</div>

<style>
  .fascia {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 6px;
    align-items: stretch;
    padding: 4px 8px 4px 0;
    border-top: 1px solid var(--border);
    background: var(--bg-panel);
  }
  .left {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .left :global(.bars) {
    border-top: 0;
    padding-top: 3px;
    padding-bottom: 3px;
  }
  .combat {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 6px;
    padding: 3px 12px 0;
    font-family: var(--font-mono);
    font-size: 12px;
    min-height: 22px;
  }
  .combat.spento {
    display: flex;
  }
  .nessuno,
  .lag,
  .vs {
    color: var(--text-dim);
  }
  .nome {
    white-space: nowrap;
    max-width: 18ch;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cbar {
    position: relative;
    height: 18px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--bg-sunken);
  }
  .cbar .fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: #555;
    transition: width 0.25s ease-out;
  }
  .cbar.verde .fill {
    background: #3f8f4f;
  }
  .cbar.arancio .fill {
    background: #b5852f;
  }
  .cbar.rosso .fill {
    background: #b53a3a;
  }
  .cbar span {
    position: relative;
    padding-left: 6px;
    line-height: 18px;
    color: #fff;
    text-shadow: 0 1px 2px #000a;
  }
  .info {
    padding: 0 12px 2px;
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--text-dim);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .spells {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
  }
  .q {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    min-width: 52px;
    padding: 2px 6px;
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 12px;
    border: 1px solid currentColor;
  }
  .q.verde {
    color: rgb(0, 255, 0);
  }
  .q.giallo {
    color: rgb(255, 255, 0);
  }
  .q.arancio {
    color: rgb(255, 140, 0);
  }
  .q.rosso {
    color: rgb(255, 0, 0);
  }
  .q.grigio {
    color: rgb(120, 120, 120);
  }
  .tick {
    aspect-ratio: 1;
    min-width: 64px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-sunken);
    font-family: var(--font-mono);
  }
  .tick {
    position: relative;
  }
  /* la scritta in alto nel quadrato, così il numero può essere più grande (29/12) */
  .tick small {
    position: absolute;
    top: 3px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 10px;
    line-height: 1;
    color: var(--text-dim);
  }
  .tick span {
    margin-top: 8px;
    font-size: 34px;
    line-height: 1;
  }
  .tick.verde span {
    color: rgb(0, 200, 0);
  }
  .tick.arancio span {
    color: rgb(255, 140, 0);
  }
  .tick.rosso span {
    color: rgb(220, 0, 0);
  }
  .barra {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 12px 3px;
  }
  .q.mini {
    min-width: 0;
    padding: 0 5px;
    font-size: 11px;
  }
</style>
