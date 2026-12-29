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

### Variabili del personaggio

Come le variabili di `config` nel DadoMud: valori per personaggio (armi, zaino, hold…) da usare
nei comandi. Nessun interruttore: se non le usi non cambiano niente (i comandi senza `{…}`
passano come prima; `{pg}` resta del client originale).

- Elenco uguale per tutti i personaggi in `variabili.json` (nome, categoria, predefinito,
  descrizione); valori per personaggio in `variabili_<profilo>.json`. Di partenza: classe;
  slash, blunt, pierce, cause, tiro, impugnata; holdchange; zaino; bevanda; cut, dig. Tutte
  "nessuna".
- Nei comandi di alias, trigger e pulsanti `{slash}` diventa il valore. Se la variabile non
  esiste il comando non parte e l'output lo dice.
- Riga di comando: `var` (elenco), `setslash` (mostra), `setslash spada` (imposta e salva).
  `set` e `set qualcosa` con lo spazio vanno al MUD come prima (es. `set pwp all`).
- Dentro un comando: `#var impugnata {slash}` cambia la variabile senza mandare niente al MUD.
- Script: `nebbie.var()`, `nebbie.vars`, `nebbie.haClasse()`, evento `variabile`
  (docs/SCRIPT.md).
- Finestra Automazioni → "Variabili…": a sinistra l'elenco (nuova, rinomina, categoria,
  elimina con avviso se è usata), a destra i valori del personaggio scelto. Rinominando, i valori
  di tutti i personaggi seguono; alias/trigger/pulsanti che usano il nome vecchio vengono
  elencati da correggere a mano.

- Pulsantini delle variabili sotto i campi comando (alias "Manda", trigger "Manda", pulsanti
  "Comando"): un clic scrive `{nome}` dove c'è il cursore; passandoci sopra si vede il valore
  del personaggio collegato.

File nuovi: `src/nebbie/vars/` (`vars.ts` + test), `src/ui/vars/VarsEditor.svelte`,
`src/ui/vars/VarChips.svelte`,
`src/core/scripts/vars-worker.test.ts`. Agganci: `src/core/session.ts` (sostituzione,
`set…`/`var`/`#var`), `src/core/scripts/scripts.ts` e `bootstrap.ts` (API script),
`src/ui/AutomationEditor.svelte` (pulsante e pulsantini), `src/ui/ButtonEditor.svelte`, `src/App.svelte` (caricamento e finestra).

### Armi e assist del DadoMud

Interruttore: Impostazioni → Comandi del DadoMud → "Armi e assist" (spento di partenza). Porta
di ArmiDadoMud 1.02 e degli alias assist, con le Variabili del personaggio:

- `cslash`, `cblunt`, `cpierce`, `ccause`, `cdig`, `ccut`: cambio arma dallo `zaino`; aggiornano
  `impugnata`. Monaco (`classe` con MK): andata togliendo `holdchange`, ritorno se l'arma è già
  in mano (o non è impostata).
- `tira [direzione] bersaglio`: direzione abbreviata scritta per intero (`no` → `north`, `su` →
  `south`, `alto` → `up`); il non monaco toglie e rimette l'arma.
- `assib` (bash), `assik` (kick), `assid` (dispel magic), `assidis` (disarm), `assibd` (disarm
  per il monaco, bash per gli altri): `assist <tank>` + l'azione.
- `settank nome`: tank per la sessione (non salvato), di partenza il tuo personaggio. `{tank}`
  vale nei comandi. Sempre attivo, anche con l'interruttore spento.
- I comandi delle armi vanno al MUD così come sono, senza alias. Una variabile non impostata
  ferma il comando e l'output dice quale impostare.

File nuovi: `src/nebbie/weapons/` (+ test). Agganci: `src/core/session.ts` (`weaponCommand`,
`settank`, `{tank}`), `src/core/settings.ts` (`armiDadoMud`), `src/ui/SettingsDialog.svelte`,
`src/App.svelte`.

### Tasti

Finestra Automazioni → "Tasti…". Un tasto o una combinazione manda un comando come se l'avessi
scritto (alias, `;`, variabili, comandi del client), anche mentre si scrive; per tutti o per un
personaggio (vince quello del personaggio); vince anche sulle scorciatoie dei pulsanti. Da soli
valgono F1-F24 e il tastierino (distinto dalla fila dei numeri); gli altri tasti solo con Ctrl,
Alt o ⌘/Win. "Tasti del DadoMud" aggiunge: tastierino 8/2/6/4 movimenti, 5 look, − up, + down,
. `_sa`; F1-F6 armi; F10 assik, F11 assid, F12 assibd. Salvati in `tasti.json`. Senza tasti
definiti non cambia niente.

Anche i pulsanti ora eseguono i comandi del client (come la riga di comando): prima un pulsante
con `cslash` o `setslash spada` andava al MUD.

File nuovi: `src/nebbie/keys/` (+ test), `src/ui/keys/KeysEditor.svelte`. Agganci:
`src/core/session.ts` (`sendFromKey`, `sendFromButton`), `src/ui/AutomationEditor.svelte`
(pulsante), `src/App.svelte` (tasti nella finestra e caricamento).

### F5 e Ctrl+R non ricaricano la pagina

Nella versione di sviluppo F5/Ctrl+R ricaricavano l'interfaccia lasciando aperto il collegamento
al MUD ("Sei già collegato: scollegati prima"). Ora sono bloccati (F5 resta usabile come tasto
nella finestra Tasti) e all'avvio un eventuale collegamento rimasto aperto viene chiuso.
File: `src/App.svelte`.

### Incantesimi: carattere di cast e tipologie

Sostituisce le abbreviazioni originali (la finestra Automazioni → "Abbreviazioni incantesimi…"
apre la nuova). Porta di castSpell 1.01 del DadoMud, decisa il 28/12:

- **Carattere di cast** (`_` di partenza): `_sa` è un cast, `sa` da solo va al MUD com'è. Campo
  vuoto = come il client originale (abbreviazione da sola). Un'abbreviazione che non c'è
  (`_xyz`) ferma il comando con un avviso.
- **Tabella di partenza**: 181 incantesimi; le 127 abbreviazioni del DadoMud, gli altri senza
  abbreviazione (le riempie l'utente). Tolti i poteri psionici e "Diretto": il server accetta
  già l'inizio di un comando (`doorw` → doorway, `parser.cpp`).
- **Tipologie** (ricavate dai bersagli in `spell_list.cpp` del server, dove il DadoMud non le
  diceva):
  - standard: con o senza bersaglio (senza, il server va su chi combatti);
  - self: senza bersaglio il client mette il tuo pg; `1` in fondo = tank impostato
    (`settank`), `\` = tank del momento (dal prompt), `2`, `3`… = posizione nel Gruppo
    (arriverà con il Gruppo: ora avvisa);
  - onlyself: solo su di te, parte sempre senza bersaglio (con un bersaglio avvisa);
  - target: serve il bersaglio; senza avvisa, tranne quando il bersaglio automatico in
    combattimento lo aggiunge (disintegrate);
  - special: il testo dopo passa com'è (find familiar, minor creation, polymorph self, conjure
    elemental, creeping death, change form, changestaff).
- Salvati in `incantesimi.json` (il vecchio `abbreviazioni.json` non viene toccato).

File nuovi: `src/nebbie/cast/` (`cast.ts`, `predefiniti.json`, test),
`src/ui/cast/CastEditor.svelte`. Agganci: `src/core/session.ts` (`expand`, `setCastFile`),
`src/App.svelte`, `src/ui/panels/AutomationsPanel.svelte` (elenco dei nomi). Quattro test
dell'autore usano la tabella originale senza carattere (`fromLegacyTable`).

### Righe lunghe sovrapposte con la scala dell'interfaccia

Con la scala diversa dal 100% (Impostazioni → Aspetto) le righe lunghe dell'output andavano a
capo sopra la riga successiva: la larghezza dei caratteri veniva misurata già scalata, mentre
quella della finestra no. Ora si misura senza la scala. Correzione per tutti, da proporre
all'autore. File: `src/ui/Output.svelte`.

### Barra sotto come il DadoMud

Interruttore: Impostazioni → Barra sotto (spento di partenza; si sceglie anche cosa mostrare).
Disposizione decisa il 29/12: a sinistra combat (sopra), barre del pg, dati del pg (sotto); a
destra i quadretti degli incantesimi uno sopra l'altro (SA, FS) e il tick, quadrato alto quanto
la barra.

- **Tick** (logica del DadoMud: Tick_Timer, TickStep, TickReset): contatore 75 → 0 al secondo,
  a 0 riparte da 75; le 106 frasi di scadenza e gli 8 messaggi del meteo lo rimettono a 75.
  Numero verde sopra 20, arancio sopra 10, rosso sotto. Il tick del client originale (pannello
  Statistiche) resta com'era.
- **Combat**: nomi dalla parte tecnica del prompt (`@tank@mob@…`), condizioni da `( … / … )`,
  barre a 7 livelli (StatoPG.Condizioni). Il lag ha il posto e l'interruttore: arriverà con il
  Combat.
- **Quadretti** SA e FS: dal tracciamento degli incantesimi (sotto); colori di
  TickSpellRidisegna: verde, giallo a 1 tick, arancio a 0, rosso scaduto, grigio mai lanciato.
- **Dati del pg**: nome, classe, tank (`settank`), arma impugnata, hold per il monaco.
- Formati del MUD in `src/nebbie/fascia/formati.json`.

File nuovi: `src/nebbie/fascia/` (+ test), `src/ui/fascia/Fascia.svelte`. Agganci:
`src/core/session.ts` (stato `fascia`, righe e prompt al motore, secondo del tick),
`src/core/settings.ts` (`fascia`), `src/ui/SettingsDialog.svelte`, `src/App.svelte`.

### Incantesimi dai messaggi del MUD (tuoi e sanc dei compagni)

Porta del motore del DadoMud (Spell_On, Spell_Off, SpellAttivaConDurata, SpellSegnaScaduta,
SpellTickDecremento): `src/nebbie/spelltrack/`.

- **Lancio**: 49 messaggi di Spell_On con la durata al livello 51 (haste: 51 diviso il numero di
  classi della variabile `classe`).
- **Presto** e **fine**: Combat_FineIncantesimi (messaggi di scadenza del server, che non li
  manda mai per un dispel).
- **Dispel**: messaggi di magic2.cpp (sanc e fs su di te, sanc dei compagni), oppure lettera
  sparita dal prompt senza messaggio di fine.
- Le lettere del prompt confermano; `att` corregge i tick; il giro del tick li fa scendere.
- **Compagni**: solo sanctuary (deciso il 29/12), dai messaggi "per la stanza" col nome:
  servirà alla finestra Gruppo. Ogni evento (lancio, presto, fine, dispel) esce da
  `onEvento`: servirà alla finestra Eventi.

### Incantesimi sotto le barre, per personaggio

Impostazioni → Barra sotto → "Incantesimi nella barra…". Per ogni personaggio (file
`barra_<profilo>.json`) e per ognuno dei 77 buff (`src/nebbie/spelltrack/buff.json`, divisi per
categoria; SA e FS esclusi perché stanno accanto al tick): nascosto, fisso o temporaneo, e la
sigla. Fissi prima, poi temporanei, nell'ordine dell'elenco.

Colori (deciso il 29/12, valgono anche per SA e FS): verde da 2 tick, giallo a 1, arancio a 0,
rosso alla scadenza per un tick; poi grigio (SA, FS e fissi) o sparito (temporanei). La stessa
logica servirà alla finestra Effetti.

I nomi dei messaggi di scadenza ora sono quelli di `att` (es. `protection from drain`, non
`prot energy drain`), presi da spell_parser.cpp del server.

### Finestre di setup libere

Interruttore: Impostazioni → Aspetto → "Finestre di setup spostabili e ridimensionabili, senza
bloccare il gioco" (acceso; vale dal prossimo avvio). Tutte le finestre `.dialog` con una
`<header>` (Profili, Automazioni, Impostazioni, Pulsanti, Variabili, Tasti, Incantesimi…):

- si spostano trascinando il titolo e si ridimensionano dalla maniglia in basso a destra;
- restano tutte dentro la finestra del client;
- ricordano posizione e dimensione (`finestre.json`); doppio clic sul titolo: com'erano;
- niente sfondo scuro: si continua a scrivere, i tasti e le scorciatoie funzionano (tranne
  quando si scrive dentro una finestra); se ne possono tenere aperte più di una, quella
  cliccata va davanti.

Non tocca i componenti: un MutationObserver riconosce le finestre quando si aprono
(`src/ui/floating/floatingDialogs.ts`). Agganci: `src/App.svelte` (installazione e tasti),
`src/core/settings.ts`, `src/ui/SettingsDialog.svelte`.

### Setup…

Pulsante "Setup…" nella barra in alto (accanto a Impostazioni…): una finestra con tutte le
gestioni del fork, divise per argomento; gli interruttori valgono subito e si salvano da soli.

- Personaggio: Variabili…, Incantesimi nella barra…
- Comandi: Tasti…, Abbreviazioni incantesimi…, interruttore Armi e assist del DadoMud
- Finestre nostre: Barra sotto (e cosa mostrare), pannello Comandi, finestre di setup libere
- In arrivo: Combat, Gruppo, Eventi e suoni, Effetti

Tolti da dove stavano: Variabili…, Tasti… e Abbreviazioni incantesimi… da Automazioni (resta
Script…, dell'autore); Barra sotto, Comandi del DadoMud, pannello Comandi e finestre libere da
Impostazioni. File: `src/ui/setup/SetupDialog.svelte`; agganci in `src/App.svelte`.
