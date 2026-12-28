/**
 * Variabili del personaggio (fork cellogt1-web, 27/12/2026): l'equivalente del `config` del
 * DadoMud. Un elenco unico delle variabili (nome, categoria, predefinito, descrizione), uguale per
 * tutti i personaggi, e i valori di ogni personaggio in un file suo.
 *
 * - `{nome}` nei comandi diventa il valore del personaggio collegato;
 * - `set<nome> valore` imposta, `set<nome>` mostra, `var` elenca, `#var nome valore` imposta
 *   da dentro un comando (alias, pulsanti, trigger);
 * - gli script leggono e scrivono con `nebbie.var()` e `nebbie.haClasse()`.
 */

/** Valore di una variabile non impostata. Gli script lo riconoscono (come nel DadoMud). */
export const NESSUNA = 'nessuna';

export interface VarDef {
  /** Identità stabile: resta uguale se la variabile viene rinominata. */
  id: string;
  nome: string;
  categoria: string;
  predefinito: string;
  descrizione: string;
}

export interface VarDefsFile {
  versione: 1;
  variabili: VarDef[];
}

/** Valori di un personaggio: solo quelli impostati (gli altri prendono il predefinito). */
export interface VarValuesFile {
  versione: 1;
  valori: Record<string, string>;
}

export const DEFS_NAME = 'variabili';
/** File dei valori di un profilo (nomi ammessi dal backend: minuscole, cifre e `_`). */
export const valuesName = (profileId: string) => `variabili_${profileId}`;

/** Nomi riservati: `{pg}` è il nome del personaggio, `var` è il comando che le elenca. */
const RISERVATI = new Set(['pg', 'var']);

export function newVarId(): string {
  return `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Le variabili di partenza (decise il 27/12/2026, dai nomi del DadoMud). */
export function defaultDefs(): VarDef[] {
  const d = (nome: string, categoria: string, descrizione: string): VarDef => ({
    id: `v_${nome}`,
    nome,
    categoria,
    predefinito: NESSUNA,
    descrizione,
  });
  return [
    d('classe', 'Personaggio', 'classi del personaggio, separate da / (es. CL/MK)'),
    d('slash', 'Armi', 'arma da taglio'),
    d('blunt', 'Armi', 'arma contundente'),
    d('pierce', 'Armi', 'arma da punta'),
    d('cause', 'Armi', 'arma per il cause'),
    d('tiro', 'Armi', 'arma da lancio'),
    d('impugnata', 'Armi', 'arma che hai in mano ora (cambia mentre giochi)'),
    d('holdchange', 'Hold', "hold da togliere per impugnare un'arma quando usi due hold"),
    d('zaino', 'Contenitori', 'dove riponi armi e oggetti'),
    d('bevanda', 'Consumabili', 'da cosa bevi'),
    d('cut', 'Attrezzi', 'attrezzo per tagliare'),
    d('dig', 'Attrezzi', 'attrezzo per scavare'),
  ];
}

/** Errore nel nome di una variabile, o null se va bene. */
export function nameProblem(nome: string): string | null {
  if (!nome) return 'nome vuoto';
  if (!/^[a-z][a-z0-9]*$/.test(nome))
    return 'solo lettere minuscole e numeri, senza spazi, e deve cominciare con una lettera';
  if (nome.length > 24) return 'al massimo 24 caratteri';
  if (RISERVATI.has(nome)) return `"${nome}" è riservato`;
  return null;
}

const str = (v: unknown, def = '') => (typeof v === 'string' ? v : def);

/** Lettura tollerante dell'elenco; senza file (o vuoto) si parte da quello predefinito. */
export function parseDefs(json: string | null): VarDef[] {
  if (!json) return defaultDefs();
  let d: Partial<VarDefsFile>;
  try {
    d = JSON.parse(json) as Partial<VarDefsFile>;
  } catch {
    return defaultDefs();
  }
  const out: VarDef[] = [];
  const seen = new Set<string>();
  for (const v of Array.isArray(d.variabili) ? d.variabili : []) {
    const nome = str(v?.nome).trim().toLowerCase();
    if (nameProblem(nome) || seen.has(nome)) continue;
    seen.add(nome);
    out.push({
      id: str(v.id) || newVarId(),
      nome,
      categoria: str(v.categoria).trim() || 'Altro',
      predefinito: str(v.predefinito, NESSUNA),
      descrizione: str(v.descrizione).trim(),
    });
  }
  return out;
}

export function parseValues(json: string | null): Record<string, string> {
  if (!json) return {};
  try {
    const d = JSON.parse(json) as Partial<VarValuesFile>;
    const out: Record<string, string> = {};
    if (d.valori && typeof d.valori === 'object')
      for (const [k, v] of Object.entries(d.valori)) if (typeof v === 'string') out[k] = v;
    return out;
  } catch {
    return {};
  }
}

export const serializeDefs = (defs: VarDef[]) =>
  JSON.stringify({ versione: 1, variabili: defs } satisfies VarDefsFile, null, 2);
export const serializeValues = (valori: Record<string, string>) =>
  JSON.stringify({ versione: 1, valori } satisfies VarValuesFile, null, 2);

/** Segnaposto `{nome}` in un testo. */
const PLACEHOLDER = /\{([a-z][a-z0-9]*)\}/g;

/** Nomi dei segnaposto usati in un testo (senza `{pg}`). */
export function placeholders(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(PLACEHOLDER)) if (m[1] !== 'pg') out.add(m[1]);
  return [...out];
}

/**
 * Sostituisce i segnaposto `{nome}` con i valori; `{pg}` resta (lo mette la sessione).
 * Restituisce anche le variabili che non esistono.
 */
export function substitute(
  text: string,
  value: (nome: string) => string | undefined,
): { text: string; mancanti: string[] } {
  const mancanti: string[] = [];
  const out = text.replace(PLACEHOLDER, (all, nome: string) => {
    if (nome === 'pg') return all;
    const v = value(nome);
    if (v === undefined) {
      if (!mancanti.includes(nome)) mancanti.push(nome);
      return all;
    }
    return v;
  });
  return { text: out, mancanti };
}

/** La classe `c` è tra quelle scritte in `classi` (separate da `/`), come `haClasse` del DadoMud. */
export function hasClass(classi: string | undefined, c: string): boolean {
  if (!classi) return false;
  const want = c.trim().toLowerCase();
  return classi
    .split('/')
    .map((x) => x.trim().toLowerCase())
    .some((x) => x === want);
}

/** Una variabile come pulsantino nei campi comando: nome, categoria e valore attuale. */
export interface VarChip {
  nome: string;
  categoria: string;
  valore: string;
}

export interface VarsIo {
  read(nome: string): Promise<string | null>;
  write(nome: string, contenuto: string): Promise<void>;
}

/**
 * Variabili in uso: l'elenco e i valori del personaggio collegato. La lettura e la scrittura dei
 * file passano da `io` (nell'app il backend, nei test una mappa).
 */
export class VarsStore {
  defs: VarDef[] = defaultDefs();
  private valori: Record<string, string> = {};
  private profileId: string | undefined;
  /** Chiamata quando cambia un valore del personaggio collegato (o tutto, con nome vuoto). */
  onChange?: (nome: string, valore: string) => void;
  onError?: (testo: string) => void;

  constructor(private io?: VarsIo) {}

  setIo(io: VarsIo): void {
    this.io = io;
  }

  async loadDefs(): Promise<void> {
    if (!this.io) return;
    try {
      this.defs = parseDefs(await this.io.read(DEFS_NAME));
    } catch (e) {
      this.onError?.(`elenco delle variabili non leggibile: ${String(e)}`);
      this.defs = defaultDefs();
    }
    this.onChange?.('', '');
  }

  async saveDefs(defs: VarDef[]): Promise<void> {
    this.defs = defs;
    await this.io?.write(DEFS_NAME, serializeDefs(defs));
    this.onChange?.('', '');
  }

  /** Il personaggio collegato: carica i suoi valori. */
  async useProfile(profileId: string | undefined): Promise<void> {
    this.profileId = profileId;
    this.valori = profileId ? await this.loadValues(profileId) : {};
    this.onChange?.('', '');
  }

  get activeProfile(): string | undefined {
    return this.profileId;
  }

  async loadValues(profileId: string): Promise<Record<string, string>> {
    if (!this.io) return {};
    try {
      return parseValues(await this.io.read(valuesName(profileId)));
    } catch (e) {
      this.onError?.(`variabili del personaggio non leggibili: ${String(e)}`);
      return {};
    }
  }

  async saveValues(profileId: string, valori: Record<string, string>): Promise<void> {
    await this.io?.write(valuesName(profileId), serializeValues(valori));
    if (profileId === this.profileId) {
      this.valori = { ...valori };
      this.onChange?.('', '');
    }
  }

  def(nome: string): VarDef | undefined {
    return this.defs.find((d) => d.nome === nome.toLowerCase());
  }

  /** Valore per il personaggio collegato; undefined se la variabile non esiste. */
  get(nome: string): string | undefined {
    const d = this.def(nome);
    if (!d) return undefined;
    return this.valori[d.nome] ?? d.predefinito;
  }

  /** Tutte le variabili col loro valore (per gli script). */
  all(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.defs) out[d.nome] = this.valori[d.nome] ?? d.predefinito;
    return out;
  }

  /** Imposta un valore del personaggio collegato e lo salva. false se la variabile non c'è. */
  set(nome: string, valore: string): boolean {
    const d = this.def(nome);
    if (!d) return false;
    const v = valore.trim();
    // vuoto o uguale al predefinito: torna "non impostata"
    if (!v || v === d.predefinito) delete this.valori[d.nome];
    else this.valori[d.nome] = v;
    if (this.profileId && this.io)
      this.io
        .write(valuesName(this.profileId), serializeValues(this.valori))
        .catch((e) => this.onError?.(`variabile non salvata: ${String(e)}`));
    this.onChange?.(d.nome, this.get(d.nome) ?? '');
    return true;
  }

  /** Le variabili per i pulsantini dei campi comando, in ordine di elenco. */
  chips(): VarChip[] {
    const all = this.all();
    return this.defs.map((d) => ({ nome: d.nome, categoria: d.categoria, valore: all[d.nome] }));
  }

  /** Impostata dal personaggio (non presa dal predefinito). */
  isSet(nome: string): boolean {
    return nome.toLowerCase() in this.valori;
  }
}
