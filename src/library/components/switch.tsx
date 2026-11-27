/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ПЕРЕКЛЮЧАТЕЛЬ (Switch)
 * ============================================================================
 *  Источник сигнала: фиксируемый тумблер логического уровня 0 / 1.
 *  Значение хранится в node.state.value — его переключает клик на холсте
 *  (обработчик onToggleSwitch в App.tsx). Сам элемент «вычисляет» выход
 *  тривиально: out = state.value.
 *
 *  Файл-образец: если добавляете новый источник сигнала — скопируйте
 *  структуру отсюда (метаданные → геометрия → логика → рендер → флаги).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const switchDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'SWITCH',
  name: 'Переключатель (Switch)',
  shortLabel: 'SW',
  category: 'inputs',
  description: 'Фиксируемый тумблер логического уровня 0 / 1',
  defaultProps: { label: 'A' },

  /* 2. ГЕОМЕТРИЯ: один выход справа посередине */
  getGeometry: () => ({
    width: 84,
    height: 48,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 84, y: 24 }],
  }),

  /* 3. ЛОГИКА: выход = текущее положение тумблера */
  evaluate: (_node, _inputs, state) => ({ out: Boolean(state.value) }),
  coldStartPins: (_node, state) => ({ out: Boolean(state.value) }),

  /* 6. ФЛАГИ: это вход схемы; при добавлении получает букву A, B, C... */
  isInputSource: true,
  autoLabel: 'input',
  inspector: ['label'],

  /* 4. РЕНДЕР: карточка с качающейся кнопкой-«рокером» */
  RenderBody: ({ node, onToggleSwitch }) => {
    const isOn = Boolean(node.state?.value);
    return (
      <div className={`node-card switch-card ${isOn ? 'is-high' : ''}`}>
        <span className="node-top-tag">{node.properties.label || 'SW'}</span>
        <button
          type="button"
          className={`rocker-btn ${isOn ? 'on' : 'off'}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch(node.id);
          }}
          title="Нажмите для переключения 0 / 1"
        >
          <span className="rocker-thumb" />
          <span className="rocker-val">{isOn ? '1' : '0'}</span>
        </button>
      </div>
    );
  },
};
