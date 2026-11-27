/*
 * ЭЛЕМЕНТ: БУФЕР (BUFFER) — повторитель сигнала без инверсии.
 * Собран по общему шаблону вентилей (createGateDefinition в shared.tsx).
 */
import { createGateDefinition } from '../shared';

export const bufferDef = createGateDefinition({
  type: 'BUFFER',
  name: 'Буфер (BUFFER)',
  shortLabel: 'BUF',
  description: 'Повторитель логического сигнала без инверсии',
  op: 'buffer', // подставить вход как есть
  shape: 'triangle',
  symbol: 'BUF',
});
