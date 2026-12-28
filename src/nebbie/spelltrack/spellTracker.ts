import messaggi from './messaggi.json';

/**
 * Incantesimi tuoi e dei compagni dai messaggi del MUD (fork cellogt1-web, 29/12/2026). Porta
 * del motore del DadoMud (Spell_On, Spell_Off, SpellAttivaConDurata, SpellSegnaScaduta,
 * SpellTickDecremento, attFinalize) allargato ai compagni con i messaggi "per la stanza" del
 * server: per loro solo sanctuary (deciso il 29/12; gli altri se li lanciano da soli).
 *
 * - lancio: l'incantesimo parte con la sua durata (tick al livello 51, o quella nota);
 * - presto: "sta per finire" (il server lo manda un tick prima della fine);
 * - fine: scaduto per tempo (il server non lo manda mai per un dispel);
 * - dispel: tolto da un dispel (messaggi di magic2.cpp, o lettera sparita dal prompt senza
 *   messaggio di fine);
 * - `att` corregge i tick veri dei tuoi; il giro del tick fa scendere di 1 tutti.
 */

export type SpellEventoTipo = 'lancio' | 'presto' | 'fine' | 'dispel';

export interface SpellEvento {
  /** '' = tu, altrimenti il nome come lo scrive il MUD. */
  chi: string;
  nome: string;
  tipo: SpellEventoTipo;
}

export interface SpellTraccia {
  stato: 'attiva' | 'scaduta';
  /** Tick residui, se si sanno. -1 / undefined = ignoti o permanente. */
  tic?: number;
  vacilla: boolean;
  /** Ultima cosa successa (per la finestra Eventi e i colori). */
  ultimo: SpellEventoTipo;
}

interface Regola {
  re: RegExp;
  nome: string;
  tipo: SpellEventoTipo;
  stanza: boolean;
  durata?: number | null;
}

const compila = (): Regola[] => [
  ...messaggi.lancio.map((m) => ({
    re: new RegExp(m.re, 'u'),
    nome: m.nome,
    tipo: 'lancio' as const,
    stanza: false,
    durata: m.durata,
  })),
  ...messaggi.fine.map((m) => ({
    re: new RegExp(m.re, 'u'),
    nome: m.nome,
    tipo: m.tipo === 'presto' ? ('presto' as const) : ('fine' as const),
    stanza: m.chi === 'stanza',
  })),
  ...messaggi.altri.map((m) => ({
    re: new RegExp(m.re, 'u'),
    nome: m.nome,
    tipo: m.tipo as SpellEventoTipo,
    stanza: m.chi === 'stanza',
  })),
];

export class SpellTracker {
  private readonly regole = compila();
  /** chi ('' = tu, altrimenti nome in minuscolo) → incantesimo → traccia. */
  private readonly tracce = new Map<string, Map<string, SpellTraccia>>();
  /** Nome come lo scrive il MUD, per chiave in minuscolo. */
  private readonly nomi = new Map<string, string>();
  /** Fine per tempo arrivate da poco (per non scambiare per dispel la lettera che sparisce). */
  private fineRecenti = new Set<string>();
  /** Chiamata a ogni cambio (per ridisegnare). */
  onChange?: () => void;
  /** Chiamata per ogni evento (finestra Eventi, suoni). */
  onEvento?: (e: SpellEvento) => void;

  constructor(
    /** Numero di classi del pg (per la durata di haste). */
    private readonly numClassi: () => number = () => 1,
  ) {}

  /** La traccia di un incantesimo ('' = tu). */
  get(chi: string, nome: string): SpellTraccia | undefined {
    return this.tracce.get(chi.toLowerCase())?.get(nome);
  }

  /** Tutte le tracce di qualcuno ('' = tu). */
  di(chi: string): ReadonlyMap<string, SpellTraccia> {
    return this.tracce.get(chi.toLowerCase()) ?? new Map();
  }

  /** Persone (non tu) di cui si sa qualcosa, col nome come lo scrive il MUD. */
  get persone(): string[] {
    return [...this.tracce.keys()].filter((k) => k).map((k) => this.nomi.get(k) ?? k);
  }

  /** Una riga del MUD. Restituisce l'evento riconosciuto, se c'è. */
  line(text: string): SpellEvento | undefined {
    for (const r of this.regole) {
      const m = r.re.exec(text);
      if (!m) continue;
      const chi = r.stanza ? (m[1] ?? '').trim() : '';
      if (r.stanza && !chi) continue;
      const e = { chi, nome: r.nome, tipo: r.tipo };
      this.applica(e, r.durata);
      return e;
    }
    return undefined;
  }

  /**
   * Le tue lettere del prompt (incantesimo → attivo/vacilla, undefined = spento): conferma e
   * dispel. Una lettera che compare senza messaggio accende l'incantesimo con la durata nota;
   * una che sparisce senza il messaggio di fine è un dispel.
   */
  prompt(lettere: Record<string, { attiva: boolean; vacilla: boolean }>): void {
    let cambiato = false;
    for (const [nome, l] of Object.entries(lettere)) {
      const t = this.get('', nome);
      if (l.attiva) {
        if (!t || t.stato !== 'attiva') this.applica({ chi: '', nome, tipo: 'lancio' }, undefined);
        const u = this.get('', nome);
        if (u && l.vacilla && !u.vacilla) {
          u.vacilla = true;
          cambiato = true;
        }
      } else if (t?.stato === 'attiva') {
        const tipo = this.fineRecenti.has(nome) ? 'fine' : 'dispel';
        this.applica({ chi: '', nome, tipo }, undefined);
      }
    }
    this.fineRecenti.clear();
    if (cambiato) this.onChange?.();
  }

  /** `att`: i tick veri dei tuoi incantesimi (quelli assenti sono finiti). */
  att(incantesimi: { nome: string; durata: number }[]): void {
    const mie = this.mappa('');
    const nuovi = new Map(incantesimi.map((s) => [s.nome.toLowerCase(), s.durata]));
    for (const [nome, t] of mie) if (t.stato === 'attiva' && !nuovi.has(nome)) t.stato = 'scaduta';
    for (const [nome, d] of nuovi) {
      const t = mie.get(nome);
      mie.set(nome, {
        stato: 'attiva',
        tic: d < 0 ? undefined : d,
        vacilla: t?.vacilla ?? false,
        ultimo: t?.ultimo ?? 'lancio',
      });
    }
    this.onChange?.();
  }

  /** Scatto del tick: i tick residui scendono di 1; gli scaduti da due giri si dimenticano. */
  giro(): void {
    for (const mappa of this.tracce.values())
      for (const [nome, t] of mappa) {
        if (t.stato === 'attiva' && t.tic !== undefined && t.tic > 0) t.tic -= 1;
        else if (t.stato === 'scaduta') mappa.delete(nome);
      }
    this.onChange?.();
  }

  clear(): void {
    this.tracce.clear();
    this.nomi.clear();
    this.onChange?.();
  }

  private mappa(chi: string): Map<string, SpellTraccia> {
    const k = chi.toLowerCase();
    if (chi) this.nomi.set(k, chi);
    let m = this.tracce.get(k);
    if (!m) this.tracce.set(k, (m = new Map()));
    return m;
  }

  private applica(e: SpellEvento, durata: number | null | undefined): void {
    const m = this.mappa(e.chi);
    const t = m.get(e.nome);
    if (e.tipo === 'lancio') {
      const d =
        durata === null
          ? Math.floor(51 / Math.max(1, this.numClassi())) // haste
          : (durata ?? (messaggi.durataNota as Record<string, number>)[e.nome]);
      m.set(e.nome, { stato: 'attiva', tic: d, vacilla: false, ultimo: 'lancio' });
    } else if (e.tipo === 'presto') {
      m.set(e.nome, {
        stato: 'attiva',
        tic: t?.tic === undefined ? 1 : Math.min(t.tic, 1),
        vacilla: true,
        ultimo: 'presto',
      });
    } else {
      if (e.tipo === 'fine' && !e.chi) this.fineRecenti.add(e.nome);
      m.set(e.nome, { stato: 'scaduta', vacilla: false, ultimo: e.tipo });
    }
    this.onEvento?.(e);
    this.onChange?.();
  }
}
