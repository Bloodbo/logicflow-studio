/*
 * ============================================================================
 *  ЭЛЕМЕНТЫ: КОНСТАНТЫ 1 (HIGH) и 0 (LOW)
 * ============================================================================
 *  Простейшие источники: всегда выдают фиксированный логический уровень.
 *  Удобно, когда на вход схемы нужно подать постоянный 0 или 1
 *  (например, «заземлить» вход сброса триггера).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

/* --- Константа 1: выход всегда true --- */
export const const1Def: ComponentDefinition = {
  type: 'CONST_1',
  name: 'Константа 1 (HIGH)',
  shortLabel: '1',
  category: 'inputs',
  description: 'Постоянный высокий уровень сигнала (логическая 1)',

  getGeometry: () => ({
    width: 64,
    height: 40,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 64, y: 20 }],
  }),

  evaluate: () => ({ out: true }),
  coldStartPins: () => ({ out: true }),

  RenderBody: () => (
    <div className="node-card const-card is-high">
      <span className="const-digit">1</span>
      <span className="const-sub">HIGH</span>
    </div>
  ),
};

/* --- Константа 0: выход всегда false --- */
export const const0Def: ComponentDefinition = {
  type: 'CONST_0',
  name: 'Константа 0 (LOW)',
  shortLabel: '0',
  category: 'inputs',
  description: 'Постоянный низкий уровень сигнала (логический 0)',

  getGeometry: () => ({
    width: 64,
    height: 40,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 64, y: 20 }],
  }),

  evaluate: () => ({ out: false }),
  coldStartPins: () => ({ out: false }),

  RenderBody: () => (
    <div className="node-card const-card">
      <span className="const-digit">0</span>
      <span className="const-sub">LOW</span>
    </div>
  ),
};
