import buff from '../spelltrack/buff.json';

/**
 * Incantesimi nella barra sotto, per personaggio (fork cellogt1-web, 29/12/2026): ogni buff
 * può essere nascosto, fisso (sempre visibile, grigio quando non c'è) o temporaneo (compare al
 * lancio e sparisce un tick dopo la scadenza). La stessa logica servirà alla finestra Effetti.
 */

export type BarraModo = 'nascosto' | 'fisso' | 'temporaneo';
export const BARRA_MODI: BarraModo[] = ['nascosto', 'fisso', 'temporaneo'];

export interface BarraVoce {
  nome: string;
  modo: BarraModo;
  sigla: string;
}

export interface BarraFile {
  versione: 1;
  voci: BarraVoce[];
}

export const barraName = (profileId: string) => `barra_${profileId}`;

export interface BarraCategoria {
  nome: string;
  incantesimi: { nome: string; sigla: string }[];
}

/** Le categorie dei buff (SA e FS esclusi: stanno nei quadretti accanto al tick). */
export const CATEGORIE: BarraCategoria[] = buff.categorie.map((c) => ({
  nome: c.nome,
  incantesimi: c.incantesimi.filter((s) => s.nome !== 'sanctuary' && s.nome !== 'fireshield'),
}));

/** Tutte le voci, nell'ordine dell'elenco, nascoste e con la sigla di partenza. */
export function defaultBarra(): BarraFile {
  return {
    versione: 1,
    voci: CATEGORIE.flatMap((c) =>
      c.incantesimi.map((s) => ({ nome: s.nome, modo: 'nascosto' as BarraModo, sigla: s.sigla })),
    ),
  };
}

/** Legge il file del personaggio: le voci mancanti prendono quelle di partenza. */
export function parseBarra(json: string | null): BarraFile {
  const def = defaultBarra();
  if (!json) return def;
  const d = JSON.parse(json) as Partial<BarraFile>;
  const saved = new Map((Array.isArray(d.voci) ? d.voci : []).map((v) => [v?.nome, v]));
  return {
    versione: 1,
    voci: def.voci.map((v) => {
      const s = saved.get(v.nome);
      return {
        nome: v.nome,
        modo: BARRA_MODI.includes(s?.modo as BarraModo) ? (s!.modo as BarraModo) : v.modo,
        sigla: typeof s?.sigla === 'string' && s.sigla.trim() ? s.sigla.trim() : v.sigla,
      };
    }),
  };
}

export const serializeBarra = (f: BarraFile) => JSON.stringify(f, null, 1);

/** Fissi prima, poi temporanei, ognuno nell'ordine dell'elenco. */
export function visibili(f: BarraFile): BarraVoce[] {
  return [
    ...f.voci.filter((v) => v.modo === 'fisso'),
    ...f.voci.filter((v) => v.modo === 'temporaneo'),
  ];
}
