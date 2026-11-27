/*
 * ============================================================================
 *  ЭЛЕМЕНТ: SR-ТРИГГЕР (тактируемый уровнем)
 * ============================================================================
 *  Простейший элемент памяти: пара S (установка) и R (сброс).
 *  Когда CLK = 1: S=1 → Q=1; R=1 → Q=0; S=R=1 — ЗАПРЕЩЁННОЕ состояние
 *  (Invalid), в котором Q̄ приравнен к 0, а на корпусе горит бейдж ERR.
 *  Когда CLK = 0 — состояние хранится (Q не меняется).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';
import { FlipFlopCard, flipFlopColdStartPins } from '../shared';

export const srFfDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'SR_FF',
  name: 'RS-триггер (тактируемый)',
  shortLabel: 'SR-FF',
  category: 'memory',
  description: 'Установка S и сброс R при активном высоком уровне CLK',

  /* 2. ГЕОМЕТРИЯ: входы S, CLK, R слева; выходы Q и Q̄ справа */
  getGeometry: () => ({
    width: 96,
    height: 84,
    pins: [
      { id: 's', label: 'S', direction: 'input', x: 0, y: 18 },
      { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 42, isClock: true },
      { id: 'r', label: 'R', direction: 'input', x: 0, y: 66 },
      { id: 'q', label: 'Q', direction: 'output', x: 96, y: 24 },
      { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 60, inverted: true },
    ],
  }),

  /* 3. ЛОГИКА — таблица переходов SR-триггера (тактируемого уровнем) */
  evaluate: (_node, inputs, state) => {
    const s = Boolean(inputs.s);
    const clk = Boolean(inputs.clk);
    const r = Boolean(inputs.r);
    let q = Boolean(state.value);
    let invalid = Boolean(state.invalid);

    if (clk) {
      if (s && r) {
        // запрещённая комбинация S = R = 1
        q = false;
        invalid = true;
      } else if (s) {
        q = true;
        invalid = false;
      } else if (r) {
        q = false;
        invalid = false;
      }
      // S = R = 0 при активном CLK — хранение предыдущего значения
    }

    state.value = q;
    state.invalid = invalid;
    return {
      q,
      nq: invalid ? false : !q,
    };
  },

  /* при расчёте «с нуля» показываем сохранённое состояние Q */
  coldStartPins: flipFlopColdStartPins,

  /* 6. ФЛАГИ: последовательностный элемент с памятью */
  sequential: true,
  inspector: ['label'],

  /* 4. РЕНДЕР: общий корпус триггера */
  RenderBody: ({ node, pinValues, pins }) => (
    <FlipFlopCard
      title="SR-FF"
      qVal={Boolean(pinValues.q)}
      invalid={Boolean(node.state?.invalid)}
      pins={pins}
    />
  ),
};
