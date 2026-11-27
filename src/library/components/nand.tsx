/*
 * ЭЛЕМЕНТ: И-НЕ (NAND) — штрих Шеффера.
 * Инвертированный выход вентиля И: последняя операция булевой алгебры,
 * через которую выражаются все остальные.
 */
import { createGateDefinition } from '../shared';

export const nandDef = createGateDefinition({
  type: 'NAND',
  name: 'И-НЕ (NAND)',
  shortLabel: 'NAND',
  description: 'Штрих Шеффера: инвертированный выход вентиля И',
  op: 'and',
  inverted: true,
  shape: 'and',
  multiInput: true,
  symbol: 'NAND',
});
