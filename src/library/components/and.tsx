/*
 * ЭЛЕМЕНТ: И (AND) — конъюнкция.
 * Единица на выходе только когда ВСЕ входы равны 1.
 */
import { createGateDefinition } from '../shared';

export const andDef = createGateDefinition({
  type: 'AND',
  name: 'И (AND)',
  shortLabel: 'AND',
  description: 'Конъюнкция: выход равен 1 только если все входы равны 1',
  op: 'and',
  shape: 'and',
  multiInput: true,
  symbol: 'AND',
});
