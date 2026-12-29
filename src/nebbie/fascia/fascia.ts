import formati from './formati.json';
import { SpellTracker } from '../spelltrack/spellTracker';
import { defaultBarra, visibili, type BarraFile } from './barraSpell';

/**
 * Motore della barra sotto (fork cellogt1-web, 29/12/2026): tick, combat e incantesimi
 * tracciati. Portato dal DadoMud (Tick_Timer, TickStep, TickReset, TickSpellRidisegna,
 * StatoPG.Condizioni). I formati del MUD stanno in formati.json.
 *
 * Tick (come il DadoMud): un contatore da 75 a 0 che scende di 1 al secondo; a 0 riparte da 75.
 * Ogni scadenza di un incantesimo e ogni messaggio del meteo (arrivano sullo scatto del tick)
 * lo rimettono a 75. A ogni giro (a 0 o rimesso a 75, non più di uno ogni 5 s) i tick residui
 * degli incantesimi tracciati scendono di 1.
 */

export const TICK_MAX = 75;
/** Due giri più vicini di così sono lo stesso scatto del tick (TickEseguiDecrementoSeNecessario). */
const GIRO_MIN_MS = 5_000;

export type SpellStato = 'mai' | 'attiva' | 'scaduta';

export interface SpellQuadretto {
  chiave: string;
  corto: string;
  stato: SpellStato;
  /** Tick residui, se si sanno (da `att` o dalla durata nota). */
  tic?: number;
  /** Lettera minuscola nel prompt: sta per finire. */
  vacilla: boolean;
}

export interface Combattente {
  nome?: string;
  condizione?: string;
  /** 1..7 (7 = eccellente), se la condizione è nota. */
  livello?: number;
}

export interface FasciaState {
  tick: number;
  tank: Combattente;
  mob: Combattente;
  /** C'è un combattimento (tank o mob nel prompt). */
  combat: boolean;
  /** SA e FS, accanto al tick (sempre visibili). */
  spell: SpellQuadretto[];
  /** Incantesimi sotto le barre (scelti per personaggio: fissi e temporanei). */
  barra: SpellQuadretto[];
}

/** Incantesimi nei quadretti, dall'alto (deciso il 29/12: prima il sanc, poi il fs). */
export const QUADRETTI: { chiave: string; corto: string }[] = [
  { chiave: 'sanctuary', corto: 'SA' },
  { chiave: 'fireshield', corto: 'FS' },
];

export function initialFascia(): FasciaState {
  return {
    tick: TICK_MAX,
    tank: {},
    mob: {},
    combat: false,
    spell: QUADRETTI.map((q) => ({ ...q, stato: 'mai', vacilla: false })),
    barra: [],
  };
}

/** Colore del numero del tick (TickAggiornaVisuale): verde >20, arancio >10, rosso. */
export function tickColore(v: number): 'verde' | 'arancio' | 'rosso' {
  return v > 20 ? 'verde' : v > 10 ? 'arancio' : 'rosso';
}

/**
 * Colore di un quadretto (TickSpellRidisegna): attiva verde con 2 o più tick (o durata
 * ignota), gialla a 1, arancio a 0; scaduta rossa; mai lanciata grigia.
 */
export function spellColore(
  q: SpellQuadretto,
): 'verde' | 'giallo' | 'arancio' | 'rosso' | 'grigio' {
  if (q.stato === 'scaduta') return 'rosso';
  if (q.stato === 'mai') return 'grigio';
  if (q.tic === undefined || q.tic >= 2) return q.vacilla ? 'giallo' : 'verde';
  return q.tic === 1 ? 'giallo' : 'arancio';
}

/** Colore di una barra del combat dal livello (StatoPG.Condizioni). */
export function livelloColore(l?: number): 'verde' | 'arancio' | 'rosso' | undefined {
  if (l === undefined) return undefined;
  return l >= 6 ? 'verde' : l >= 4 ? 'arancio' : 'rosso';
}

const re = (p: string) => new RegExp(p, 'u');
const nessuno = (s?: string) => (!s || s.trim() === '*' ? undefined : s.trim());

export class FasciaEngine {
  private readonly resets = [...formati.tickReset, ...formati.tickResetMeteo].map(re);
  private readonly tecnica = re(formati.tecnica);
  private readonly condizioni = re(formati.condizioni);
  private ultimoGiro = 0;
  private barraCfg: BarraFile = defaultBarra();

  constructor(
    readonly state: FasciaState,
    /** Incantesimi tuoi e dei compagni (dai messaggi del MUD). */
    readonly spells: SpellTracker = new SpellTracker(),
    private readonly now: () => number = Date.now,
  ) {
    spells.onChange = () => this.ridisegna();
  }

  /** Un secondo in più (TickStep). */
  step(): void {
    if (this.state.tick <= 0) {
      this.state.tick = TICK_MAX;
      this.giro();
    } else this.state.tick -= 1;
  }

  /** Una riga del MUD: una scadenza o un messaggio del meteo rimette il tick a 75. */
  line(text: string): void {
    // prima il giro del tick, poi la scadenza: un incantesimo finito su questo scatto resta
    // rosso fino allo scatto dopo
    if (this.resets.some((r) => r.test(text))) {
      this.state.tick = TICK_MAX;
      this.giro();
    }
    this.spells.line(text);
    // la parte tecnica del prompt (e le condizioni) può arrivare come testo dopo il prompt,
    // se la regex del profilo si ferma prima
    if (this.tecnica.test(text)) this.prompt(text);
  }

  /** Il testo del prompt: condizioni, nomi e incantesimi. */
  prompt(text: string): void {
    const c = this.condizioni.exec(text)?.groups;
    if (c) {
      this.state.tank.condizione = nessuno(c.tankCond);
      this.state.mob.condizione = nessuno(c.mobCond);
      this.state.tank.livello = livello(this.state.tank.condizione);
      this.state.mob.livello = livello(this.state.mob.condizione);
    }
    this.tecnicaDa(text);
    this.state.combat = !!(
      this.state.tank.condizione ||
      this.state.mob.condizione ||
      this.state.tank.nome ||
      this.state.mob.nome
    );
  }

  /** `att`: i tick residui veri dei tuoi incantesimi. */
  att(incantesimi: { nome: string; durata: number }[]): void {
    this.spells.att(incantesimi);
  }

  clear(): void {
    Object.assign(this.state, initialFascia());
    this.spells.clear();
  }

  /** Incantesimi sotto le barre per il personaggio collegato. */
  setBarra(f: BarraFile): void {
    this.barraCfg = f;
    this.ridisegna();
  }

  private tecnicaDa(text: string): void {
    const t = this.tecnica.exec(text)?.groups;
    if (!t) return;
    this.state.tank.nome = nessuno(t.tank);
    this.state.mob.nome = nessuno(t.mob);
    this.slot(t.slot ?? '');
  }

  /** Lettere a posto fisso (`[----S-T-D--]`): maiuscola attiva, minuscola vacilla, `-` no. */
  private slot(s: string): void {
    const lettere: Record<string, { attiva: boolean; vacilla: boolean }> = {};
    formati.slot.forEach((nome, i) => {
      const ch = s[i];
      if (ch === undefined) return;
      lettere[nome] = { attiva: ch !== '-', vacilla: ch !== '-' && ch !== ch.toUpperCase() };
    });
    this.spells.prompt(lettere);
  }

  /** Scatto del tick: i tick residui scendono (al massimo uno ogni 5 s). */
  private giro(): void {
    const t = this.now();
    if (t - this.ultimoGiro < GIRO_MIN_MS) return;
    this.ultimoGiro = t;
    this.spells.giro();
  }

  /**
   * Quadretti dai tuoi incantesimi (deciso il 29/12): verde da 2 tick, giallo a 1, arancio a 0,
   * rosso alla scadenza per un tick, poi grigio (SA, FS e fissi) o sparito (temporanei).
   */
  private ridisegna(): void {
    for (const q of this.state.spell) this.aggiorna(q);
    const barra: SpellQuadretto[] = [];
    for (const v of visibili(this.barraCfg)) {
      const old = this.state.barra.find((q) => q.chiave === v.nome);
      const q: SpellQuadretto = old ?? {
        chiave: v.nome,
        corto: v.sigla,
        stato: 'mai',
        vacilla: false,
      };
      q.corto = v.sigla;
      this.aggiorna(q);
      if (v.modo === 'fisso' || q.stato !== 'mai') barra.push(q);
    }
    this.state.barra = barra;
  }

  private aggiorna(q: SpellQuadretto): void {
    const t = this.spells.get('', q.chiave);
    q.stato = t?.stato ?? 'mai';
    q.tic = t?.stato === 'attiva' && t.tic !== undefined && t.tic >= 0 ? t.tic : undefined;
    q.vacilla = t?.stato === 'attiva' && t.vacilla;
  }
}

function livello(cond?: string): number | undefined {
  if (!cond) return undefined;
  const c = cond.toLowerCase();
  return (formati.livelli as [string, number][]).find(([w]) => c.startsWith(w))?.[1];
}
