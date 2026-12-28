import { describe, expect, it } from 'vitest';
import { SpellTracker, type SpellEvento } from './spellTracker';

describe('incantesimi dai messaggi del MUD (fork)', () => {
  it('tuoi: lancio con durata, presto, fine; dispel dal messaggio', () => {
    const t = new SpellTracker();
    const ev: SpellEvento[] = [];
    t.onEvento = (e) => ev.push(e);
    t.line('Inizi a brillare di una luce Divina.');
    expect(t.get('', 'sanctuary')).toMatchObject({ stato: 'attiva', tic: 3 });
    t.giro();
    expect(t.get('', 'sanctuary')?.tic).toBe(2);
    t.line("L'aura bianca che ti circonda inizia a diventare meno intensa.");
    expect(t.get('', 'sanctuary')).toMatchObject({ vacilla: true, tic: 1 });
    t.line("L'aura bianca che ti circondava svanisce.");
    expect(t.get('', 'sanctuary')?.stato).toBe('scaduta');
    t.line('Inizi a brillare di una luce Divina.');
    t.line("Non ti senti piu' cosi' invulnerabile.");
    expect(ev.map((e) => e.tipo)).toEqual(['lancio', 'presto', 'fine', 'lancio', 'dispel']);
  });

  it('compagni: solo il sanc (lancio, presto, fine, dispel), col nome', () => {
    const t = new SpellTracker();
    t.line('Cataclisma viene avvolto da un alone di luce Divina.');
    expect(t.get('cataclisma', 'sanctuary')).toMatchObject({ stato: 'attiva', tic: 3 });
    expect(t.persone).toEqual(['Cataclisma']);
    t.line("L'aura bianca intorno al corpo di Cataclisma perde di intensita'.");
    expect(t.get('Cataclisma', 'sanctuary')?.vacilla).toBe(true);
    t.line("L'aura di luce Divina che avvolge Cataclisma scompare.");
    expect(t.get('Cataclisma', 'sanctuary')).toMatchObject({ stato: 'scaduta', ultimo: 'dispel' });
    expect(t.line('Lo scudo infuocato che avvolgeva Cataclisma svanisce.')).toBeUndefined();
  });

  it('lettere del prompt: accendono e, sparite senza messaggio di fine, sono un dispel', () => {
    const t = new SpellTracker();
    const ev: SpellEvento[] = [];
    t.onEvento = (e) => ev.push(e);
    t.prompt({ sanctuary: { attiva: true, vacilla: false } });
    t.prompt({ sanctuary: { attiva: false, vacilla: false } });
    expect(ev.map((e) => e.tipo)).toEqual(['lancio', 'dispel']);
    t.prompt({ sanctuary: { attiva: true, vacilla: false } });
    t.line("L'aura bianca che ti circondava svanisce.");
    t.prompt({ sanctuary: { attiva: false, vacilla: false } });
    expect(ev.map((e) => e.tipo).slice(2)).toEqual(['lancio', 'fine']);
  });
});
