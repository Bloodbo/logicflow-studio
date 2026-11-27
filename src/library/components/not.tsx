/*
 * ЭЛЕМЕНТ: НЕ (NOT) — инвертор.
 * Собран по общему шаблону вентилей (createGateDefinition в shared.tsx):
 * отличается только операцией и формой корпуса.
 */
import { createGateDefinition } from '../shared';

export const notDef = createGateDefinition({
  type: 'NOT',
  name: 'НЕ (NOT)',
  shortLabel: 'NOT',
  description: 'Инвертор: меняет логический сигнал на противоположный',
  op: 'buffer', // «прозрачно подставить вход»...
  inverted: true, // ...и инвертировать — так анализатор строит ¬x
  shape: 'triangle',
  symbol: 'NOT',
});
