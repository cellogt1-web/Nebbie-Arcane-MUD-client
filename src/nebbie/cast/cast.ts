import defaults from './predefiniti.json';

/**
 * Cast con il carattere (fork cellogt1-web, 28/12/2026): `_sa` → `cast 'sanctuary'`. Porta di
 * castSpell 1.01 del DadoMud, con le tipologie decise il 28/12 e ricavate dal codice del server
 * (spell_list.cpp, spell_parser.cpp):
 *
 * - standard: con o senza bersaglio; senza, il server va su chi combatti (o chiede "Su chi?").
 * - self: senza bersaglio il client mette il tuo pg (il server andrebbe su chi prende i colpi);
 *   `1` in fondo = tank impostato, `\` = tank del momento, `2`, `3`… = posizione nel Gruppo.
 * - onlyself: solo su di te (il server lo impone): parte sempre senza bersaglio.
 * - target: un bersaglio obbligatorio (il server legge solo la prima parola).
 * - special: tutto il testo dopo passa così com'è (find familiar <nome>, minor creation <oggetto>).
 *
 * Con il carattere impostato l'abbreviazione da sola non è un cast e va al MUD com'è. Con il
 * carattere vuoto vale l'abbreviazione da sola (come il client originale).
 */

export type CastType = 'standard' | 'self' | 'onlyself' | 'target' | 'special';
export const CAST_TYPES: CastType[] = ['standard', 'self', 'onlyself', 'target', 'special'];

export const CAST_TYPE_HELP: Record<CastType, string> = {
  standard: 'con o senza bersaglio; senza, il server va su chi combatti',
  self: 'senza bersaglio su di te; 1 = tank, \\ = tank del momento, 2, 3… = gruppo',
  onlyself: 'solo su di te: parte sempre senza bersaglio',
  target: 'serve il bersaglio (una parola)',
  special: 'il testo dopo passa così com’è (es. il nome del famiglio)',
};

export interface CastSpell {
  nome: string;
  /** Vuota = nessuna abbreviazione (l'incantesimo resta nell'elenco). */
  abbr: string;
  tipo: CastType;
}

export interface CastFile {
  versione: 1;
  /** Carattere di cast, `_` di partenza; vuoto = abbreviazione da sola. */
  prefisso: string;
  incantesimi: CastSpell[];
}

export const STORAGE_NAME = 'incantesimi';
export const DEFAULT_PREFIX = '_';

export function defaultCastFile(): CastFile {
  return {
    versione: 1,
    prefisso: DEFAULT_PREFIX,
    incantesimi: (defaults.incantesimi as CastSpell[]).map((s) => ({ ...s })),
  };
}

const isType = (x: unknown): x is CastType => CAST_TYPES.includes(x as CastType);

export function parseCastFile(json: string | null): CastFile {
  if (!json) return defaultCastFile();
  const d = JSON.parse(json) as Partial<CastFile>;
  const list = Array.isArray(d.incantesimi) ? d.incantesimi : [];
  return {
    versione: 1,
    prefisso: typeof d.prefisso === 'string' ? d.prefisso.trim() : DEFAULT_PREFIX,
    incantesimi: list
      .filter((s) => s && typeof s.nome === 'string' && s.nome.trim())
      .map((s) => ({
        nome: s.nome.trim().toLowerCase(),
        abbr: typeof s.abbr === 'string' ? s.abbr.trim().toLowerCase() : '',
        tipo: isType(s.tipo) ? s.tipo : 'standard',
      })),
  };
}

export const serializeCastFile = (f: CastFile) => JSON.stringify(f, null, 1);

/** Problemi di un'abbreviazione (vuota va bene). */
export function abbrProblem(abbr: string): string | null {
  if (!abbr) return null;
  if (/\s/.test(abbr)) return 'senza spazi';
  if (/[\d\\]$/.test(abbr)) return 'non può finire con un numero o \\ (servono per tank e gruppo)';
  return null;
}

/** Problemi per nome di incantesimo: abbreviazioni sbagliate o doppie, nomi doppi. */
export function castProblems(list: CastSpell[]): Map<string, string> {
  const out = new Map<string, string>();
  const abbr = new Map<string, string>();
  const names = new Set<string>();
  for (const s of list) {
    if (!s.nome.trim()) out.set(s.nome, 'nome vuoto');
    if (names.has(s.nome)) out.set(s.nome, `"${s.nome}" c'è già`);
    names.add(s.nome);
    const p = abbrProblem(s.abbr);
    if (p) out.set(s.nome, p);
    else if (s.abbr && abbr.has(s.abbr)) {
      out.set(s.nome, `"${s.abbr}" è anche di ${abbr.get(s.abbr)}`);
      out.set(abbr.get(s.abbr)!, `"${s.abbr}" è anche di ${s.nome}`);
    } else if (s.abbr) abbr.set(s.abbr, s.nome);
  }
  return out;
}

export interface CastContext {
  /** Il tuo personaggio. */
  pg: string;
  /** Tank impostato (`settank`, di partenza il tuo pg). */
  tank: string;
  /** Tank del momento (dal prompt), se si sa. */
  tankNow?: string;
  /** Compagno in posizione n (dal Gruppo; non ancora nel client). */
  member?: (n: number) => string | undefined;
}

export type CastResult =
  { ok: true; comando: string; tipo: CastType; nome: string } | { ok: false; errore: string };

/**
 * Trasforma un comando in un cast. null = non è un cast (va avanti com'è). Con un errore il
 * comando non va mandato.
 */
export function expandCast(command: string, file: CastFile, ctx: CastContext): CastResult | null {
  const m = /^(\S+)(?:\s+(.*))?$/.exec(command.trim());
  if (!m) return null;
  let word = m[1].toLowerCase();
  const arg = (m[2] ?? '').trim();
  const pre = file.prefisso;
  if (pre) {
    if (!word.startsWith(pre) || word.length === pre.length) return null;
    word = word.slice(pre.length);
  }
  const byAbbr = (a: string) => (a ? file.incantesimi.find((s) => s.abbr === a) : undefined);
  let spell = byAbbr(word);
  let suffix = '';
  if (!spell) {
    const s = /^(.+?)(\d+|\\)$/.exec(word);
    if (s) {
      spell = byAbbr(s[1]);
      suffix = s[2];
    }
  }
  if (!spell) {
    // senza carattere un comando qualunque non è un errore: va al MUD
    if (!pre) return null;
    return {
      ok: false,
      errore: `${pre}${word}: abbreviazione che non c'è (Abbreviazioni incantesimi…)`,
    };
  }
  const cast = (t?: string) => ({
    ok: true as const,
    comando: `cast '${spell.nome}'${t ? ` ${t}` : ''}`,
    tipo: spell.tipo,
    nome: spell.nome,
  });
  const fail = (errore: string) => ({ ok: false as const, errore: `${spell.nome}: ${errore}` });

  if (suffix && spell.tipo !== 'self')
    return fail('il numero o \\ in fondo vale solo per gli incantesimi self');
  if (spell.tipo === 'onlyself')
    return arg ? fail('si lancia solo su di te, senza bersaglio') : cast();
  if (arg) {
    if (suffix) return fail('o il numero o il bersaglio, non tutti e due');
    return cast(arg);
  }
  if (spell.tipo === 'self') {
    if (!suffix) return ctx.pg ? cast(ctx.pg) : fail('non so il nome del tuo personaggio');
    if (suffix === '1') return cast(ctx.tank);
    if (suffix === '\\') return cast(ctx.tankNow ?? ctx.tank);
    const who = ctx.member?.(Number(suffix));
    return who
      ? cast(who)
      : fail(`nessuno in posizione ${suffix} (le posizioni arrivano con il Gruppo)`);
  }
  return cast();
}

/** Tutti i nomi (per gli elenchi, es. Mantieni attivi). */
export const castNames = (f: CastFile) => f.incantesimi.map((s) => s.nome).sort();

/** Aggiunge gli incantesimi che mancano (es. dall'elenco ALL), senza abbreviazione. */
export function addMissing(f: CastFile, nomi: string[]): { file: CastFile; aggiunti: string[] } {
  const have = new Set(f.incantesimi.map((s) => s.nome));
  const aggiunti = [...new Set(nomi.map((n) => n.trim().toLowerCase()))].filter(
    (n) => n && !have.has(n),
  );
  return {
    file: {
      ...f,
      incantesimi: [
        ...f.incantesimi,
        ...aggiunti.map((nome) => ({ nome, abbr: '', tipo: 'standard' as CastType })),
      ],
    },
    aggiunti,
  };
}

/**
 * La tabella originale del client (abbreviazione → incantesimo) come tabella dei cast senza
 * carattere: abbreviazione da sola, tipologia standard. Per chi vuole il funzionamento di prima.
 */
export function fromLegacyTable(
  t: Readonly<Record<string, { nome: string; diretto?: boolean }>>,
): CastFile {
  return {
    versione: 1,
    prefisso: '',
    incantesimi: Object.entries(t)
      .filter(([, v]) => !v.diretto)
      .map(([abbr, v]) => ({ nome: v.nome, abbr, tipo: 'standard' as CastType })),
  };
}
