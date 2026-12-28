import { describe, expect, it } from 'vitest';
import {
  addDadoMudKeys,
  comboOf,
  keyLabel,
  keyProblems,
  keysFor,
  parseKeys,
  type KeyBind,
} from './keys';

const ev = (
  code: string,
  m: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>> = {},
) => ({
  code,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  ...m,
});

const k = (tasto: string, comando: string, ambito = 'globale'): KeyBind => ({
  id: `${ambito}${tasto}`,
  tasto,
  comando,
  ambito,
  attivo: true,
});

describe('tasti (fork)', () => {
  it('combinazioni: tastierino e F da soli, lettere solo con Ctrl/Alt/⌘', () => {
    expect(comboOf(ev('Numpad8'))).toBe('Numpad8');
    expect(comboOf(ev('F1', { shiftKey: true }))).toBe('Shift+F1');
    expect(comboOf(ev('KeyK'))).toBeNull();
    expect(comboOf(ev('Digit1'))).toBeNull();
    expect(comboOf(ev('KeyK', { ctrlKey: true, shiftKey: true }))).toBe('Ctrl+Shift+KeyK');
    expect(comboOf(ev('ShiftLeft', { shiftKey: true }))).toBeNull();
  });

  it('nomi leggibili', () => {
    expect(keyLabel('Numpad8')).toBe('Tast. 8');
    expect(keyLabel('NumpadAdd')).toBe('Tast. +');
    expect(keyLabel('Ctrl+KeyK')).toBe('Ctrl+K');
    expect(keyLabel('Alt+Digit1')).toBe('Alt+1');
  });

  it('quelli del profilo vincono sui globali; doppioni segnalati', () => {
    const list = [k('F1', 'cslash'), k('F1', 'cpierce', 'rigel'), k('F2', 'cblunt')];
    const m = keysFor({ versione: 1, tasti: list }, 'rigel');
    expect(m.get('F1')?.comando).toBe('cpierce');
    expect(keysFor({ versione: 1, tasti: list }, 'kira').get('F1')?.comando).toBe('cslash');
    expect(keyProblems([k('F1', 'a'), { ...k('F1', 'b'), id: 'x' }]).size).toBe(2);
  });

  it('tasti del DadoMud aggiunti senza doppioni; file tollerante', () => {
    const { tasti, aggiunti } = addDadoMudKeys([k('F1', 'mio')]);
    expect(aggiunti).toBe(16);
    expect(tasti.filter((t) => t.tasto === 'F1')).toHaveLength(1);
    expect(parseKeys('{"tasti":[{"tasto":"F3","comando":"x"},null]}').tasti[0]).toMatchObject({
      tasto: 'F3',
      ambito: 'globale',
      attivo: true,
    });
  });
});
