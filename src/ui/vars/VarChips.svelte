<script lang="ts">
  import type { VarChip } from '../../nebbie/vars/vars';

  /**
   * Pulsantini delle variabili sotto un campo comando (fork cellogt1-web, 28/12/2026): un clic
   * scrive `{nome}` dove c'è il cursore del campo. Il campo è il primo <input> del blocco che
   * precede i pulsantini (di solito la <label> col campo).
   */
  let { vars, set }: { vars: VarChip[]; set: (testo: string) => void } = $props();

  let box = $state<HTMLDivElement>();

  const groups = $derived(
    [...new Set(vars.map((v) => v.categoria))].map((c) => vars.filter((v) => v.categoria === c)),
  );

  function field(): HTMLInputElement | null {
    const prev = box?.previousElementSibling;
    if (!prev) return null;
    return prev instanceof HTMLInputElement ? prev : prev.querySelector('input');
  }

  function insert(nome: string) {
    const el = field();
    if (!el) return;
    const tag = `{${nome}}`;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const testo = el.value.slice(0, start) + tag + el.value.slice(end);
    set(testo);
    const pos = start + tag.length;
    // dopo l'aggiornamento del campo: cursore subito dopo la variabile
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  }
</script>

{#if vars.length}
  <div class="chips" bind:this={box}>
    {#each groups as g, i (i)}
      <span class="group">
        {#each g as v (v.nome)}
          <button
            type="button"
            title={`${v.categoria}: ${v.nome} = ${v.valore}`}
            onmousedown={(e) => e.preventDefault()}
            onclick={() => insert(v.nome)}>{v.nome}</button
          >
        {/each}
      </span>
    {/each}
  </div>
{/if}

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin: -2px 0 4px;
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  button {
    padding: 1px 7px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--bg-sunken);
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 11px;
    cursor: pointer;
  }
  button:hover {
    color: var(--text);
    border-color: var(--accent);
  }
</style>
