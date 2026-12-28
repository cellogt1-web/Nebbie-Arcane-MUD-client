/**
 * Cambio arma, tiro e assist (fork cellogt1-web, 28/12/2026): porta di ArmiDadoMud 1.02 e degli
 * alias assist del DadoMud. Funzioni pure: ricevono le variabili del personaggio e restituiscono
 * i comandi da mandare; la sessione li manda e aggiorna `impugnata`.
 *
 * Regole (decise nel DadoMud il 16/11/2026):
 *  - Non monaco: toglie l'arma impugnata, prende la nuova dallo zaino, la impugna, ripone la
 *    vecchia.
 *  - Monaco (classe con MK): le mani sono luce + "hold della mano libera" (holdchange).
 *    Andata: toglie l'hold (o l'arma che ha in mano) e impugna l'arma. Ritorno: se l'arma del
 *    tasto è già impugnata (o non è impostata) la posa e rimette l'hold.
 */

export const NESSUNA = 'nessuna';

/** Comandi di cambio arma: parola scritta → variabile con l'arma. */
export const WEAPON_COMMANDS: Record<string, string> = {
  cslash: 'slash',
  cblunt: 'blunt',
  cpierce: 'pierce',
  ccause: 'cause',
  cdig: 'dig',
  ccut: 'cut',
};

/** Assist al tank: parola → comando dopo `assist <tank>`. `assibd` dipende dalla classe. */
export const ASSIST_COMMANDS: Record<string, string> = {
  assib: 'bash',
  assik: 'kick',
  assid: "cast 'dispel magic'",
  assidis: 'disarm',
};

export interface WeaponVars {
  get(nome: string): string | undefined;
}

export type WeaponResult =
  { comandi: string[]; impugnata: string } | { errore: string; comandi?: undefined };

const val = (v: WeaponVars, nome: string) => (v.get(nome) ?? NESSUNA).trim() || NESSUNA;
const vuota = (x: string) => x.toLowerCase() === NESSUNA;

function ritornoMonaco(v: WeaponVars): WeaponResult {
  const zaino = val(v, 'zaino');
  const arma = val(v, 'impugnata');
  const hold = val(v, 'holdchange');
  if (vuota(zaino)) return { errore: 'zaino non impostato (setzaino)' };
  if (vuota(hold)) return { errore: 'holdchange non impostato (setholdchange)' };
  const c = [`rem ${zaino}`];
  if (!vuota(arma)) c.push(`rem ${arma}`, `put ${arma} ${zaino}`);
  c.push(`get ${hold} ${zaino}`, `wear ${zaino}`, `hold ${hold}`);
  return { comandi: c, impugnata: NESSUNA };
}

/** Cambio arma verso la variabile `tipo` (slash, blunt…). */
export function cambiaArma(tipo: string, v: WeaponVars, monaco: boolean): WeaponResult {
  const zaino = val(v, 'zaino');
  const nuova = val(v, tipo);
  const attuale = val(v, 'impugnata');
  if (monaco) {
    if (vuota(nuova) || attuale === nuova) return ritornoMonaco(v);
    if (vuota(zaino)) return { errore: 'zaino non impostato (setzaino)' };
    const dalleMani = vuota(attuale) ? val(v, 'holdchange') : attuale;
    if (vuota(dalleMani)) return { errore: 'holdchange non impostato (setholdchange)' };
    return {
      comandi: [
        `rem ${zaino}`,
        `get ${nuova} ${zaino}`,
        `rem ${dalleMani}`,
        `wield ${nuova}`,
        `put ${dalleMani} ${zaino}`,
        `wear ${zaino}`,
      ],
      impugnata: nuova,
    };
  }
  if (vuota(nuova)) return { errore: `${tipo} non impostata (set${tipo})` };
  if (vuota(zaino)) return { errore: 'zaino non impostato (setzaino)' };
  const c = [`rem ${zaino}`, `get ${nuova} ${zaino}`];
  if (!vuota(attuale)) c.push(`rem ${attuale}`);
  c.push(`wield ${nuova}`);
  if (!vuota(attuale)) c.push(`put ${attuale} ${zaino}`);
  c.push(`wear ${zaino}`);
  return { comandi: c, impugnata: nuova };
}

// direzioni accettate dal server: solo in inglese; vale anche qualunque inizio della parola
const DIREZIONI: [string, string][] = [
  ['north', 'north'],
  ['nord', 'north'],
  ['south', 'south'],
  ['sud', 'south'],
  ['east', 'east'],
  ['est', 'east'],
  ['west', 'west'],
  ['ovest', 'west'],
  ['up', 'up'],
  ['alto', 'up'],
  ['down', 'down'],
  ['basso', 'down'],
  ['giu', 'down'],
];

export function direzioneIntera(parola: string): string | undefined {
  const p = parola.toLowerCase();
  return DIREZIONI.find(([w]) => w.startsWith(p))?.[1];
}

/** "no drago" → "north drago"; una parola sola resta com'è (bersaglio nella stanza). */
export function bersaglioCompleto(testo: string): string {
  const m = /^(\S+)\s+(.+)$/.exec(testo.trim());
  if (!m) return testo.trim();
  const dir = direzioneIntera(m[1]);
  return dir ? `${dir} ${m[2]}` : testo.trim();
}

/** tira [direzione [at]] <bersaglio>: il non monaco toglie e rimette l'arma. */
export function tiraArma(bersaglio: string, v: WeaponVars, monaco: boolean): WeaponResult {
  const b = bersaglioCompleto(bersaglio);
  if (!b) return { errore: 'a chi? tira [direzione] <bersaglio>' };
  const zaino = val(v, 'zaino');
  const tiro = val(v, 'tiro');
  const attuale = val(v, 'impugnata');
  if (vuota(tiro)) return { errore: 'tiro non impostato (settiro)' };
  if (vuota(zaino)) return { errore: 'zaino non impostato (setzaino)' };
  const prendi = [`rem ${zaino}`, `get ${tiro} ${zaino}`, `wear ${zaino}`, `throw ${tiro} ${b}`];
  if (monaco || vuota(attuale)) return { comandi: prendi, impugnata: attuale };
  return { comandi: [`rem ${attuale}`, ...prendi, `wield ${attuale}`], impugnata: attuale };
}

/** assib, assik, assid, assidis; assibd = disarm per il monaco, bash per gli altri. */
export function assist(parola: string, tank: string, monaco: boolean): string[] | undefined {
  const azione = parola === 'assibd' ? (monaco ? 'disarm' : 'bash') : ASSIST_COMMANDS[parola];
  if (!azione) return undefined;
  return [`assist ${tank}`, azione];
}
