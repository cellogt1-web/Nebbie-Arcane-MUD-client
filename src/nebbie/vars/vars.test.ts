import { describe, expect, it } from 'vitest';
import {
  defaultDefs,
  hasClass,
  nameProblem,
  NESSUNA,
  parseDefs,
  parseValues,
  placeholders,
  serializeDefs,
  substitute,
  valuesName,
  VarsStore,
  type VarsIo,
} from './vars';

function memIo(): VarsIo & { files: Map<string, string> } {
  const files = new Map<string, string>();
  return {
    files,
    read: async (n) => files.get(n) ?? null,
    write: async (n, c) => void files.set(n, c),
  };
}

describe('variabili del personaggio', () => {
  it('elenco di partenza: le dodici variabili decise, tutte "nessuna"', () => {
    const d = defaultDefs();
    expect(d.map((v) => v.nome)).toEqual([
      'classe',
      'slash',
      'blunt',
      'pierce',
      'cause',
      'tiro',
      'impugnata',
      'holdchange',
      'zaino',
      'bevanda',
      'cut',
      'dig',
    ]);
    expect(d.every((v) => v.predefinito === NESSUNA)).toBe(true);
    expect(d.find((v) => v.nome === 'holdchange')?.categoria).toBe('Hold');
  });

  it('nomi: minuscole e numeri, niente riservati', () => {
    expect(nameProblem('slash')).toBeNull();
    expect(nameProblem('arma2')).toBeNull();
    expect(nameProblem('Slash')).not.toBeNull();
    expect(nameProblem('due parole')).not.toBeNull();
    expect(nameProblem('2arma')).not.toBeNull();
    expect(nameProblem('pg')).not.toBeNull();
    expect(nameProblem('')).not.toBeNull();
  });

  it('lettura tollerante: senza file il predefinito, doppioni e nomi sbagliati scartati', () => {
    expect(parseDefs(null)).toEqual(defaultDefs());
    expect(parseDefs('rotto')).toEqual(defaultDefs());
    const d = parseDefs(
      JSON.stringify({
        variabili: [
          { nome: 'slash', categoria: 'Armi' },
          { nome: 'slash', categoria: 'Doppia' },
          { nome: 'Con Spazi' },
          { nome: 'luce' },
        ],
      }),
    );
    expect(d.map((v) => v.nome)).toEqual(['slash', 'luce']);
    expect(d[1].categoria).toBe('Altro');
    expect(d[1].predefinito).toBe(NESSUNA);
    expect(parseValues('{"valori":{"slash":"spada","x":3}}')).toEqual({ slash: 'spada' });
  });

  it('segnaposto: sostituiti, {pg} lasciato, mancanti segnalati', () => {
    const vals: Record<string, string> = { slash: 'spada', impugnata: 'mazza' };
    const r = substitute('rem {impugnata};wield {slash};tell {pg} ok', (n) => vals[n]);
    expect(r.text).toBe('rem mazza;wield spada;tell {pg} ok');
    expect(r.mancanti).toEqual([]);
    expect(substitute('wield {slsh}', (n) => vals[n]).mancanti).toEqual(['slsh']);
    expect(placeholders('wield {slash};#var impugnata {slash};say {pg}')).toEqual(['slash']);
  });

  it('classi come haClasse del DadoMud', () => {
    expect(hasClass('CL/MK', 'MK')).toBe(true);
    expect(hasClass('CL/MK', 'mk')).toBe(true);
    expect(hasClass('CL/MK', 'M')).toBe(false);
    expect(hasClass(NESSUNA, 'MK')).toBe(false);
    expect(hasClass(undefined, 'MK')).toBe(false);
  });

  it('valori per personaggio: predefinito, set, salvataggio, cambio di personaggio', async () => {
    const io = memIo();
    const s = new VarsStore(io);
    await s.loadDefs();
    await s.useProfile('pandora1');
    expect(s.get('slash')).toBe(NESSUNA);
    expect(s.get('inesistente')).toBeUndefined();
    const changes: string[] = [];
    s.onChange = (n, v) => n && changes.push(`${n}=${v}`);
    expect(s.set('slash', 'spada')).toBe(true);
    expect(s.set('nonce', 'x')).toBe(false);
    expect(s.get('slash')).toBe('spada');
    expect(changes).toEqual(['slash=spada']);
    await Promise.resolve();
    expect(JSON.parse(io.files.get(valuesName('pandora1'))!).valori).toEqual({ slash: 'spada' });
    // un altro personaggio non vede i valori di Pandora
    await s.useProfile('knorr1');
    expect(s.get('slash')).toBe(NESSUNA);
    await s.useProfile('pandora1');
    expect(s.get('slash')).toBe('spada');
    // vuoto = torna al predefinito
    s.set('slash', '');
    expect(s.isSet('slash')).toBe(false);
    expect(s.get('slash')).toBe(NESSUNA);
  });

  it("l'elenco salvato si rilegge uguale", async () => {
    const io = memIo();
    const s = new VarsStore(io);
    const defs = [
      ...defaultDefs(),
      { ...defaultDefs()[0], id: 'vx', nome: 'luce', categoria: 'Hold' },
    ];
    await s.saveDefs(defs);
    expect(parseDefs(io.files.get('variabili')!)).toEqual(defs);
    expect(serializeDefs(defs)).toContain('"luce"');
  });
});
