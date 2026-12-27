/**
 * Pannello "Comandi" (fork cellogt1-web, interruttore `comandiPannello` nelle Impostazioni).
 *
 * Barre, pulsanti, sequenze e riga di input restano componenti di App: qui c'è solo il punto
 * d'aggancio. Il pannello Comandi, quando è montato, registra il suo contenitore; App sposta lì
 * la striscia in fondo, e la rimette al suo posto quando il pannello sparisce o l'interruttore
 * si spegne. Così il codice originale di quei componenti non cambia.
 */
type Listener = (host: HTMLElement | null) => void;

let current: HTMLElement | null = null;
const listeners = new Set<Listener>();

/** Il pannello Comandi registra (o toglie, con `null`) il suo contenitore. */
export function setCommandsHost(host: HTMLElement | null): void {
  if (host === null && current === null) return;
  current = host;
  // sincrono: chi ascolta deve poter riprendersi la striscia prima che il pannello sparisca
  for (const l of listeners) l(current);
}

/** Ascolta il contenitore del pannello; restituisce la funzione per smettere. */
export function onCommandsHost(listener: Listener): () => void {
  listeners.add(listener);
  listener(current);
  return () => listeners.delete(listener);
}

export function commandsHost(): HTMLElement | null {
  return current;
}
