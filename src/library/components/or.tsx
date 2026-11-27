/*
 * ЭЛЕМЕНТ: ИЛИ (OR) — дизъюнкция.
 * Единица на выходе, если ХОТЯ БЫ один вход равен 1.
 */
import { createGateDefinition } from '../shared';

export const orDef = createGateDefinition({
  type: 'OR',
  name: 'ИЛИ (OR)',
  shortLabel: 'OR',
  description: 'Дизъюнкция: выход равен 1 если хотя бы один вход равен 1',
  op: 'or',
  shape: 'or',
  multiInput: true,
  symbol: 'OR',
});
