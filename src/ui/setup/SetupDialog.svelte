<script lang="ts">
  import type { Settings } from '../../core/settings';

  /**
   * Setup (fork cellogt1-web, 29/12/2026): una finestra che raccoglie tutte le gestioni del fork,
   * fatte e future, divise per argomento. Gli interruttori valgono subito e si salvano da soli.
   */
  let {
    settings,
    onchange,
    onvars,
    onbarra,
    onkeys,
    oncast,
    onclose,
  }: {
    settings: Settings;
    /** Un interruttore cambiato: le impostazioni nuove, da applicare e salvare. */
    onchange: (s: Settings) => void;
    onvars: () => void;
    onbarra: () => void;
    onkeys: () => void;
    oncast: () => void;
    onclose: () => void;
  } = $props();

  function set(change: (s: Settings) => void) {
    const s = $state.snapshot(settings) as Settings;
    change(s);
    onchange(s);
  }

  const fasciaOpts: [keyof Settings['fascia'], string][] = [
    ['combat', 'Combat'],
    ['nomi', 'Nomi'],
    ['condizione', 'Condizione scritta'],
    ['lag', 'Lag (in arrivo)'],
    ['incantesimi', 'Incantesimi'],
    ['tick', 'Tick'],
    ['info', 'Dati del pg'],
  ];
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}></div>
<div
  class="dialog"
  role="dialog"
  aria-modal="true"
  aria-labelledby="setup-title"
  tabindex="-1"
  onkeydown={(e) => e.key === 'Escape' && onclose()}
>
  <header>
    <h2 id="setup-title">Setup</h2>
    <button class="close" onclick={onclose} aria-label="Chiudi">✕</button>
  </header>
  <div class="body">
    <section>
      <h3>Personaggio</h3>
      <div class="buttons">
        <button onclick={onvars}>Variabili…</button>
        <button onclick={onbarra}>Incantesimi nella barra…</button>
      </div>
    </section>

    <section>
      <h3>Comandi</h3>
      <div class="buttons">
        <button onclick={onkeys}>Tasti…</button>
        <button onclick={oncast}>Abbreviazioni incantesimi…</button>
      </div>
      <label class="inline"
        ><input
          type="checkbox"
          checked={settings.armiDadoMud}
          onchange={(e) => set((s) => (s.armiDadoMud = e.currentTarget.checked))}
        /> Armi e assist del DadoMud: cslash, cblunt, cpierce, ccause, cdig, ccut, tira, assib, assik,
        assid, assidis, assibd (usano le Variabili)</label
      >
    </section>

    <section>
      <h3>Finestre nostre</h3>
      <label class="inline"
        ><input
          type="checkbox"
          checked={settings.fascia.attiva}
          onchange={(e) => set((s) => (s.fascia.attiva = e.currentTarget.checked))}
        /> Barra sotto come il DadoMud: combat, barre, dati del pg, incantesimi e tick</label
      >
      <div class="opts" class:off={!settings.fascia.attiva}>
        {#each fasciaOpts as [k, label] (k)}
          <label class="inline"
            ><input
              type="checkbox"
              checked={settings.fascia[k]}
              onchange={(e) => set((s) => (s.fascia[k] = e.currentTarget.checked))}
            />
            {label}</label
          >
        {/each}
      </div>
      <label class="inline"
        ><input
          type="checkbox"
          checked={settings.comandiPannello}
          onchange={(e) => set((s) => (s.comandiPannello = e.currentTarget.checked))}
        /> Barre e riga di comando nel pannello "Comandi" sotto l'Output (largo come l'Output)</label
      >
      <label class="inline"
        ><input
          type="checkbox"
          checked={settings.finestreLibere}
          onchange={(e) => set((s) => (s.finestreLibere = e.currentTarget.checked))}
        /> Finestre di setup spostabili e ridimensionabili, senza bloccare il gioco (vale dal prossimo
        avvio)</label
      >
    </section>

    <section class="future">
      <h3>In arrivo</h3>
      <p>Combat · Gruppo · Eventi e suoni · Effetti</p>
    </section>
  </div>
  <footer>
    <small>Le spunte valgono e si salvano subito.</small>
    <button onclick={onclose}>Chiudi</button>
  </footer>
</div>

<style>
  .backdrop {
    position: fixed;
    z-index: 10000;
    inset: 0;
    background: #0009;
  }
  .dialog {
    position: fixed;
    z-index: 10001;
    top: 60px;
    left: 50%;
    transform: translateX(-50%);
    width: min(620px, calc(100vw - 40px));
    max-height: calc(100vh - 100px);
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg-panel);
    box-shadow: 0 20px 60px #000a;
    font-size: 13px;
  }
  header {
    display: flex;
    align-items: center;
    padding: 10px 16px;
    border-bottom: 1px solid var(--border);
  }
  h2 {
    flex: 1;
    margin: 0;
    font-size: 15px;
  }
  h3 {
    margin: 0 0 8px;
    font-size: 11px;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .close {
    border: 0;
    background: none;
    color: var(--text-dim);
  }
  .body {
    overflow-y: auto;
    padding: 4px 16px 16px;
  }
  section {
    padding: 12px 0;
    border-bottom: 1px solid var(--border);
  }
  section:last-child {
    border-bottom: 0;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }
  .inline {
    display: block;
    margin: 6px 0;
  }
  .opts {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    padding-left: 24px;
  }
  .opts .inline {
    margin: 2px 0;
  }
  .opts.off {
    opacity: 0.5;
  }
  .future p {
    margin: 0;
    color: var(--text-dim);
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    border-top: 1px solid var(--border);
  }
  footer small {
    color: var(--text-dim);
  }
</style>
