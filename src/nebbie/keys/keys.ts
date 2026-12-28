/**
 * Tasti (keybind) del fork cellogt1-web (28/12/2026): un tasto o una combinazione manda un
 * comando come se l'avessi scritto (alias, `;`, variabili, comandi del client), senza pulsante
 * visibile. Valgono per tutti i personaggi o per uno solo (quello del profilo vince).
 *
 * I tasti si riconoscono da `KeyboardEvent.code`: il tastierino è distinto dalla fila dei
 * numeri e su macOS ⌥ non cambia il tasto.
 */

export const GLOBAL = 'globale';
export const STORAGE_NAME = 'tasti';

export interface KeyBind {
  id: string;
  /** Combinazione, es. `Numpad8`, `F1`, `Ctrl+KeyK`, `Shift+Numpad2`. */
  tasto: string;
  comando: string;
  /** `globale` o id del profilo. */
  ambito: string;
  attivo: boolean;
}

export interface KeysFile {
  versione: 1;
  tasti: KeyBind[];
}

export const emptyKeys = (): KeysFile => ({ versione: 1, tasti: [] });

export function newKeyId(): string {
  return `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

type KeyLike = Pick<KeyboardEvent, 'code' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>;

const MODIFIER_CODES = /^(Shift|Control|Alt|Meta|OS|CapsLock|NumLock|Fn)/;

/** Tasti che valgono anche da soli (non servono per scrivere). */
const freeKey = (code: string) => /^(F([1-9]|1\d|2[0-4])|Numpad\w+)$/.test(code);

/**
 * La combinazione di un tasto premuto, oppure null se è un tasto che serve per scrivere
 * (lettere, numeri, frecce… senza Ctrl/Alt/⌘) o solo un modificatore.
 */
export function comboOf(e: KeyLike): string | null {
  if (!e.code || MODIFIER_CODES.test(e.code)) return null;
  const strong = e.ctrlKey || e.altKey || e.metaKey;
  if (!strong && !freeKey(e.code)) return null;
  const mods = [
    e.ctrlKey && 'Ctrl',
    e.altKey && 'Alt',
    e.metaKey && 'Meta',
    e.shiftKey && 'Shift',
  ].filter(Boolean);
  return [...mods, e.code].join('+');
}

const NUMPAD: Record<string, string> = {
  NumpadAdd: '+',
  NumpadSubtract: '−',
  NumpadMultiply: '*',
  NumpadDivide: '/',
  NumpadDecimal: '.',
  NumpadEnter: 'Invio',
  NumpadEqual: '=',
};

/** Nome leggibile: `Numpad8` → `Tast. 8`, `Ctrl+KeyK` → `Ctrl+K`, `Alt+Digit1` → `Alt+1`. */
export function keyLabel(combo: string): string {
  return combo
    .split('+')
    .map((p) => {
      const n = /^Numpad(\d)$/.exec(p);
      if (n) return `Tast. ${n[1]}`;
      if (NUMPAD[p]) return `Tast. ${NUMPAD[p]}`;
      if (p === 'Meta') return '⌘/Win';
      return p.replace(/^Key/, '').replace(/^Digit/, '');
    })
    .join('+');
}

/** Tasti validi per un profilo: globali e del profilo (quello del profilo vince). */
export function keysFor(file: KeysFile, profileId: string | undefined): Map<string, KeyBind> {
  const out = new Map<string, KeyBind>();
  for (const k of file.tasti) if (k.attivo && k.ambito === GLOBAL) out.set(k.tasto, k);
  for (const k of file.tasti)
    if (k.attivo && profileId && k.ambito === profileId) out.set(k.tasto, k);
  return out;
}

export function parseKeys(json: string | null): KeysFile {
  if (!json) return emptyKeys();
  const d = JSON.parse(json) as { tasti?: unknown };
  const list = Array.isArray(d?.tasti) ? d.tasti : [];
  const str = (x: unknown) => (typeof x === 'string' ? x : '');
  return {
    versione: 1,
    tasti: list
      .filter((k): k is Record<string, unknown> => !!k && typeof k === 'object')
      .map((k) => ({
        id: str(k.id) || newKeyId(),
        tasto: str(k.tasto),
        comando: str(k.comando),
        ambito: str(k.ambito) || GLOBAL,
        attivo: k.attivo !== false,
      })),
  };
}

export const serializeKeys = (f: KeysFile) => JSON.stringify(f, null, 2);

/** Problemi per id: tasto vuoto, comando vuoto, stesso tasto due volte nello stesso ambito. */
export function keyProblems(list: KeyBind[]): Map<string, string> {
  const out = new Map<string, string>();
  const seen = new Map<string, string>();
  for (const k of list) {
    if (!k.tasto) out.set(k.id, 'premi un tasto');
    else if (!k.comando.trim()) out.set(k.id, 'comando vuoto');
    const key = `${k.ambito}|${k.tasto}`;
    if (k.tasto && seen.has(key)) {
      out.set(k.id, `${keyLabel(k.tasto)} c'è già`);
      out.set(seen.get(key)!, `${keyLabel(k.tasto)} c'è già`);
    } else seen.set(key, k.id);
  }
  return out;
}

/** I tasti del DadoMud: tastierino per i movimenti, F1-F6 armi, F10-F12 assist, `.` sanc. */
export const DADOMUD_KEYS: [string, string][] = [
  ['Numpad8', 'north'],
  ['Numpad2', 'south'],
  ['Numpad6', 'east'],
  ['Numpad4', 'west'],
  ['Numpad5', 'look'],
  ['NumpadSubtract', 'up'],
  ['NumpadAdd', 'down'],
  ['NumpadDecimal', '_sa'],
  ['F1', 'cslash'],
  ['F2', 'cblunt'],
  ['F3', 'cpierce'],
  ['F4', 'ccause'],
  ['F5', 'cdig'],
  ['F6', 'ccut'],
  ['F10', 'assik'],
  ['F11', 'assid'],
  ['F12', 'assibd'],
];

/** Aggiunge i tasti del DadoMud che non ci sono già (per tutti i personaggi). */
export function addDadoMudKeys(list: KeyBind[]): { tasti: KeyBind[]; aggiunti: number } {
  const used = new Set(list.filter((k) => k.ambito === GLOBAL).map((k) => k.tasto));
  const add = DADOMUD_KEYS.filter(([t]) => !used.has(t)).map(([tasto, comando]) => ({
    id: newKeyId(),
    tasto,
    comando,
    ambito: GLOBAL,
    attivo: true,
  }));
  return { tasti: [...list, ...add], aggiunti: add.length };
}
