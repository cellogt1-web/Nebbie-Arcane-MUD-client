import { describe, expect, it } from 'vitest';
import { castProblems, defaultCastFile, expandCast, parseCastFile } from './cast';

const f = defaultCastFile();
const ctx = {
  pg: 'Pandora',
  tank: 'Montero',
  tankNow: 'Rigel',
  member: (n: number) => (n === 3 ? 'Kira' : undefined),
};
const cmd = (c: string, file = f) => {
  const r = expandCast(c, file, ctx);
  return r === null ? null : r.ok ? r.comando : `ERR ${r.errore}`;
};

describe('cast con il carattere (fork)', () => {
  it('tabella di partenza: 127 abbreviazioni del DadoMud, tipologie dal server', () => {
    expect(f.prefisso).toBe('_');
    expect(f.incantesimi.filter((s) => s.abbr)).toHaveLength(127);
    const tipo = (n: string) => f.incantesimi.find((s) => s.nome === n)?.tipo;
    expect(tipo('sanctuary')).toBe('self');
    expect(tipo('heal')).toBe('self');
    expect(tipo('fireshield')).toBe('onlyself');
    expect(tipo('acid blast')).toBe('standard');
    expect(tipo('portal')).toBe('target');
    expect(tipo('find familiar')).toBe('special');
    expect(castProblems(f.incantesimi).size).toBe(0);
  });

  it('senza carattere non è un cast; abbreviazione che non c è = errore', () => {
    expect(cmd('sa')).toBeNull();
    expect(cmd('look')).toBeNull();
    expect(cmd('_xyz')).toMatch(/^ERR _xyz/);
  });

  it('self: pg, tank, tank del momento, gruppo, bersaglio scritto', () => {
    expect(cmd('_sa')).toBe("cast 'sanctuary' Pandora");
    expect(cmd('_sa1')).toBe("cast 'sanctuary' Montero");
    expect(cmd('_sa\\')).toBe("cast 'sanctuary' Rigel");
    expect(cmd('_sa3')).toBe("cast 'sanctuary' Kira");
    expect(cmd('_sa4')).toMatch(/nessuno in posizione 4/);
    expect(cmd('_sa orco')).toBe("cast 'sanctuary' orco");
  });

  it('standard, onlyself, target, special', () => {
    expect(cmd('_ab')).toBe("cast 'acid blast'");
    expect(cmd('_ab orco')).toBe("cast 'acid blast' orco");
    expect(cmd('_ab3')).toMatch(/solo per gli incantesimi self/);
    const fs = f.incantesimi.find((s) => s.nome === 'fireshield')!.abbr;
    expect(cmd(`_${fs}`)).toBe("cast 'fireshield'");
    expect(cmd(`_${fs} orco`)).toMatch(/solo su di te/);
    const ff = f.incantesimi.find((s) => s.nome === 'find familiar')!.abbr;
    expect(cmd(`_${ff} gatto Micio`)).toBe("cast 'find familiar' gatto Micio");
  });

  it('carattere vuoto: abbreviazione da sola, come il client originale', () => {
    const g = parseCastFile(JSON.stringify({ ...f, prefisso: '' }));
    expect(cmd('sa', g)).toBe("cast 'sanctuary' Pandora");
    expect(cmd('look', g)).toBeNull();
  });
});
