import { describe, expect, it } from 'vitest';
import { FasciaEngine, initialFascia, spellColore, tickColore } from './fascia';
import { parseBarra } from './barraSpell';

const P_COMBAT =
  'Pandora |PF: 780/867||MA: 836/851||MV: 231/268| ( graffiata / ferito ) [STD] -668.895.442 @Pandora@drago@11.051.402@63.650.000@1.068.895.442@[----S-T-D--]@';
const P_PACE =
  'Pandora |PF: 867/867||MA: 851/851||MV: 265/268| ( * / * ) [fTD] -668.895.442 @*@*@11.051.402@63.650.000@1.068.895.442@[---f--T-D--]@';

function engine() {
  let t = 100_000;
  const e = new FasciaEngine(initialFascia(), undefined, () => t);
  return { e, s: e.state, adv: (ms: number) => (t += ms) };
}

describe('barra sotto (fork, dal DadoMud)', () => {
  it('tick: scende di 1 al secondo, a 0 riparte da 75, una scadenza lo rimette a 75', () => {
    const { e, s } = engine();
    e.step();
    e.step();
    expect(s.tick).toBe(73);
    expect(tickColore(73)).toBe('verde');
    expect(tickColore(15)).toBe('arancio');
    expect(tickColore(5)).toBe('rosso');
    e.line('Lo scudo di fuoco che ti proteggeva si dissolve.');
    expect(s.tick).toBe(75);
    e.line("Il sole comincia a sorgere dall'orizzonte.");
    expect(s.tick).toBe(75);
  });

  it('combat dal prompt: nomi dalla parte tecnica, condizioni e livelli', () => {
    const { e, s } = engine();
    e.prompt(P_COMBAT);
    expect(s.combat).toBe(true);
    expect(s.tank).toEqual({ nome: 'Pandora', condizione: 'graffiata', livello: 6 });
    expect(s.mob).toEqual({ nome: 'drago', condizione: 'ferito', livello: 4 });
    e.prompt(P_PACE);
    expect(s.combat).toBe(false);
    expect(s.tank.nome).toBeUndefined();
  });

  it('quadretti: attiva con la durata nota, vacilla, scaduta; i tick scendono a ogni giro', () => {
    const { e, s, adv } = engine();
    e.prompt(P_COMBAT);
    const [sa, fs] = s.spell;
    expect(sa).toMatchObject({ stato: 'attiva', tic: 3 });
    expect(fs.stato).toBe('mai');
    expect(spellColore(fs)).toBe('grigio');
    adv(10_000);
    e.line("Il sole e' esattamente sopra di te.");
    expect(sa.tic).toBe(2);
    adv(1_000);
    e.line("Il sole e' esattamente sopra di te.");
    expect(sa.tic).toBe(2); // stesso scatto (meno di 5 s)
    e.prompt(P_PACE);
    expect(sa.stato).toBe('scaduta');
    expect(spellColore(sa)).toBe('rosso');
    expect(fs).toMatchObject({ stato: 'attiva', vacilla: true });
    e.att([{ nome: 'fireshield', durata: 1 }]);
    expect(fs.tic).toBe(1);
    expect(spellColore(fs)).toBe('giallo');
  });

  it('sotto le barre: fisso sempre (grigio), temporaneo al lancio; rosso un tick, poi grigio o via', () => {
    const { e, s, adv } = engine();
    e.setBarra(
      parseBarra(
        JSON.stringify({
          voci: [
            { nome: 'armor', modo: 'fisso', sigla: 'AR' },
            { nome: 'true sight', modo: 'temporaneo', sigla: 'TS' },
          ],
        }),
      ),
    );
    expect(s.barra.map((q) => [q.corto, spellColore(q)])).toEqual([['AR', 'grigio']]);
    e.line("I tuoi occhi si illuminano d'argento.");
    e.line('Senti scendere su di te una protezione Divina.');
    expect(s.barra.map((q) => [q.corto, spellColore(q), q.tic])).toEqual([
      ['AR', 'verde', 25],
      ['TS', 'verde', 102],
    ]);
    e.line('La tua armatura magica si dissolve.');
    expect(spellColore(s.barra[0])).toBe('rosso');
    adv(10_000);
    e.line("Il sole e' esattamente sopra di te.");
    expect(s.barra.map((q) => [q.corto, spellColore(q)])).toEqual([
      ['AR', 'grigio'],
      ['TS', 'verde'],
    ]);
  });
});
