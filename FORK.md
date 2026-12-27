# Modifiche di questo fork (cellogt1-web)

Fork di [Mindwiped/Nebbie-Arcane-MUD-client](https://github.com/Mindwiped/Nebbie-Arcane-MUD-client).

Regole:

- ogni modifica ha un interruttore (nelle Impostazioni o nelle Automazioni), spento di partenza:
  chi non lo accende trova il client come l'originale;
- il codice nuovo sta in file nuovi; nei file dell'autore solo le poche righe per agganciarlo,
  così "Sync fork" dà meno conflitti;
- le correzioni utili a tutti si propongono all'autore.

## Compilazione Windows

`.github/workflows/windows.yml`: parte da sola a ogni modifica su `main` (non per i soli `.md` e
`docs/`) e a mano da Actions → Build Windows → Run workflow. Negli Artifacts: installatore del
client e dell'Assistente Mudlet.

## Modifiche

### Righe nascoste anche se finiscono col GA

Un trigger con "Nascondi la riga" ora nasconde anche una riga parziale (l'ultima riga di un
prompt su due righe, chiusa dal GA), che prima restava visibile perché i trigger guardavano solo
le righe complete. File: `src/core/session.ts`, `src/core/automation/engine.ts` (`hides()`).
Nessun interruttore: è una correzione. Da proporre all'autore.

### Pannello "Comandi"

Interruttore: Impostazioni → Aspetto → "Barre e riga di input nel pannello Comandi sotto
l'Output". Acceso, pulsanti, barre HP/MP/MV, sequenze e riga di input passano dalla striscia in
fondo (a tutta larghezza) a un pannello agganciato sotto l'Output: largo come l'Output, con le
colonne laterali che si affiancano al blocco Output + Comandi. L'altezza segue il contenuto e ci
torna all'avvio e quando cambia la finestra (si può allargare a mano trascinando il bordo). Il
pannello non si chiude (riapparirebbe: c'è la riga di input) e non compare nel menu Pannelli.

File nuovi: `src/ui/commands/` (`CommandsPanel.svelte`, `commandsHost.ts`,
`commandsLayout.ts`). Agganci: `src/core/settings.ts` (`comandiPannello`),
`src/ui/SettingsDialog.svelte`, `src/ui/dock/panels.ts`, `src/ui/dock/DockLayout.svelte`,
`src/App.svelte` (la striscia in fondo è avvolta in un contenitore che viene spostato nel
pannello: i componenti originali non cambiano).
