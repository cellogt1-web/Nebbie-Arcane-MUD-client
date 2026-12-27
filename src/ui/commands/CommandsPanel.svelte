<script lang="ts">
  import { onMount } from 'svelte';
  import { setCommandsHost } from './commandsHost';

  /**
   * Pannello "Comandi" (fork cellogt1-web): un contenitore vuoto in cui App sposta barre,
   * pulsanti, sequenze e riga di input quando l'interruttore nelle Impostazioni è acceso.
   */
  let host: HTMLDivElement;

  onMount(() => {
    setCommandsHost(host);
    return () => setCommandsHost(null);
  });
</script>

<div class="commands" bind:this={host}></div>

<style>
  .commands {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    overflow: hidden;
    background: var(--bg-panel);
  }
</style>
