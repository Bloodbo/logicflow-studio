/*
 * ЭЛЕМЕНТ: ИСКЛЮЧАЮЩЕЕ ИЛИ (XOR) — сумма по модулю 2.
 * Единица, когда на входах НЕЧЁТНОЕ число единиц. Это «разряд суммы»
 * без переноса — основа сумматоров.
 */
import { createGateDefinition } from '../shared';

export const xorDef = createGateDefinition({
  type: 'XOR',
  name: 'Исключающее ИЛИ (XOR)',
  shortLabel: 'XOR',
  description: 'Сумма по модулю 2: нечётное количество единиц на входах',
  op: 'xor',
  shape: 'or',
  doubleCurve: true, // вторая дуга слева — отличительный знак XOR
  multiInput: true,
  symbol: 'XOR',
});
