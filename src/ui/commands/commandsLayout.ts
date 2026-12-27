import type { DockviewApi } from 'dockview';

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

/** Chiude il pannello Comandi se c'è. */
export function removeCommands(api: DockviewApi): void {
  api.getPanel(COMMANDS_ID)?.api.close();
}
