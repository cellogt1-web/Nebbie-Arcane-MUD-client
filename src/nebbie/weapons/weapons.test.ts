import { describe, expect, it } from 'vitest';
import { assist, bersaglioCompleto, cambiaArma, tiraArma } from './weapons';

const vars = (o: Record<string, string>) => ({ get: (n: string) => o[n] ?? 'nessuna' });

describe('armi (porta di ArmiDadoMud 1.02)', () => {
  it('non monaco: ripone la vecchia e impugna la nuova', () => {
    const v = vars({ zaino: 'zaino', slash: 'spada', impugnata: 'mazza' });
    expect(cambiaArma('slash', v, false)).toEqual({
      comandi: [
        'rem zaino',
        'get spada zaino',
        'rem mazza',
        'wield spada',
        'put mazza zaino',
        'wear zaino',
      ],
      impugnata: 'spada',
    });
  });

  it('non monaco senza arma in mano e arma non impostata', () => {
    const v = vars({ zaino: 'zaino', slash: 'spada' });
    expect(cambiaArma('slash', v, false)).toEqual({
      comandi: ['rem zaino', 'get spada zaino', 'wield spada', 'wear zaino'],
      impugnata: 'spada',
    });
    expect(cambiaArma('blunt', v, false)).toEqual({ errore: 'blunt non impostata (setblunt)' });
  });

  it('monaco: andata dall hold, ritorno se già impugnata', () => {
    const v = vars({ zaino: 'zaino', pierce: 'pugnale', holdchange: 'sfera' });
    expect(cambiaArma('pierce', v, true)).toEqual({
      comandi: [
        'rem zaino',
        'get pugnale zaino',
        'rem sfera',
        'wield pugnale',
        'put sfera zaino',
        'wear zaino',
      ],
      impugnata: 'pugnale',
    });
    const dopo = vars({
      zaino: 'zaino',
      pierce: 'pugnale',
      holdchange: 'sfera',
      impugnata: 'pugnale',
    });
    expect(cambiaArma('pierce', dopo, true)).toEqual({
      comandi: [
        'rem zaino',
        'rem pugnale',
        'put pugnale zaino',
        'get sfera zaino',
        'wear zaino',
        'hold sfera',
      ],
      impugnata: 'nessuna',
    });
  });

  it('tira: direzione abbreviata scritta per intero, arma rimessa', () => {
    expect(bersaglioCompleto('no drago')).toBe('north drago');
    expect(bersaglioCompleto('su orco')).toBe('south orco');
    expect(bersaglioCompleto('drago')).toBe('drago');
    const v = vars({ zaino: 'zaino', tiro: 'giavellotto', impugnata: 'spada' });
    expect(tiraArma('no drago', v, false).comandi).toEqual([
      'rem spada',
      'rem zaino',
      'get giavellotto zaino',
      'wear zaino',
      'throw giavellotto north drago',
      'wield spada',
    ]);
    expect(tiraArma('drago', v, true).comandi).toEqual([
      'rem zaino',
      'get giavellotto zaino',
      'wear zaino',
      'throw giavellotto drago',
    ]);
  });

  it('assist al tank', () => {
    expect(assist('assib', 'Montero', false)).toEqual(['assist Montero', 'bash']);
    expect(assist('assibd', 'Montero', true)).toEqual(['assist Montero', 'disarm']);
    expect(assist('assibd', 'Montero', false)).toEqual(['assist Montero', 'bash']);
    expect(assist('assix', 'Montero', false)).toBeUndefined();
  });
});
