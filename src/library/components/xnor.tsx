/*
 * ЭЛЕМЕНТ: ЭКВИВАЛЕНТНОСТЬ (XNOR) — инверсия XOR.
 * Единица при чётном числе единиц (при двух входах — равенство входов).
 */
import { createGateDefinition } from '../shared';

export const xnorDef = createGateDefinition({
  type: 'XNOR',
  name: 'Эквивалентность (XNOR)',
  shortLabel: 'XNOR',
  description: 'Инверсия XOR: чётное число единиц (при 2 входах — равенство)',
  op: 'xor',
  inverted: true,
  shape: 'or',
  doubleCurve: true,
  multiInput: true,
  symbol: 'XNOR',
});
