/*
 * ЭЛЕМЕНТ: ИЛИ-НЕ (NOR) — стрелка Пирса.
 * Инвертированный выход вентиля ИЛИ.
 */
import { createGateDefinition } from '../shared';

export const norDef = createGateDefinition({
  type: 'NOR',
  name: 'ИЛИ-НЕ (NOR)',
  shortLabel: 'NOR',
  description: 'Стрелка Пирса: инвертированный выход вентиля ИЛИ',
  op: 'or',
  inverted: true,
  shape: 'or',
  multiInput: true,
  symbol: 'NOR',
});
