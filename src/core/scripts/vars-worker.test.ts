import { expect, it } from 'vitest';
import { workerSource } from './bootstrap';

// Fork: nebbie.var / nebbie.haClasse dentro il worker degli script.
type Msg = { t: string; [k: string]: unknown };

it('variabili e classe visibili negli script', () => {
  const posted: Msg[] = [];
  const self: { postMessage: (m: Msg) => void; onmessage?: (e: { data: Msg }) => void } = {
    postMessage: (m) => posted.push(m),
  };
  const code =
    "nebbie.command('prova', () => { nebbie.echo(nebbie.var('slash') + '|' + nebbie.haClasse('MK')); nebbie.var('impugnata', nebbie.var('slash')); nebbie.echo(nebbie.var('impugnata')); });";
  new Function('self', workerSource(code))(self);
  self.onmessage!({
    data: { t: 'vars', vars: { slash: 'spada', impugnata: 'nessuna', classe: 'CL/MK' } },
  });
  self.onmessage!({ data: { t: 'command', word: 'prova', args: '' } });
  expect(posted.filter((m) => m.t === 'echo').map((m) => m.text)).toEqual(['spada|true', 'spada']);
  expect(posted.find((m) => m.t === 'setvar')).toEqual({
    t: 'setvar',
    name: 'impugnata',
    value: 'spada',
  });
});
