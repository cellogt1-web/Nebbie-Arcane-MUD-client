import type { DockviewApi } from 'dockview';
import { fitGroup } from '../dock/fitHeight';

/**
 * Posizione del pannello "Comandi" (fork cellogt1-web): sotto l'Output, nella stessa colonna,
 * così le colonne laterali si affiancano al blocco Output + Comandi.
 */
export const COMMANDS_ID = 'comandi';

/** Apre il pannello Comandi se manca. */
export function ensureCommands(api: DockviewApi): void {
  if (api.getPanel(COMMANDS_ID)) return;
  const output = api.getPanel('output');
  api.addPanel({
    id: COMMANDS_ID,
    component: COMMANDS_ID,
    title: 'Comandi',
    ...(output ? { position: { referencePanel: 'output', direction: 'below' as const } } : {}),
    initialHeight: 140,
    // senza, dockview non lo lascia scendere sotto un'altezza fissa e resta spazio vuoto
    minimumHeight: 40,
    // altezza su misura del contenuto, tenuta aggiornata (la "A" nell'intestazione del gruppo)
    params: { adatta: true },
  });
}

/**
 * Rimette il pannello Comandi all'altezza del suo contenuto. Serve all'avvio (il layout salvato
 * ricorda l'altezza vecchia) e quando cambia la finestra: l'adattamento automatico della "A"
 * scatta solo quando cambia il contenuto. Due tentativi: subito dopo il disegno e poco più tardi,
 * quando caratteri e barre hanno preso la loro misura.
 */
export function fitCommandsSoon(api: DockviewApi): void {
  const fit = () => {
    const group = api.getPanel(COMMANDS_ID)?.group;
    if (group) fitGroup(group);
  };
  requestAnimationFrame(() => requestAnimationFrame(fit));
  setTimeout(fit, 400);
}

/** Chiude il pannello Comandi se c'è. */
export function removeCommands(api: DockviewApi): void {
  api.getPanel(COMMANDS_ID)?.api.close();
}
