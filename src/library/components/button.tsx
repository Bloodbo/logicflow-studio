/*
 * ============================================================================
 *  ЭЛЕМЕНТ: КНОПКА БЕЗ ФИКСАЦИИ (Push Button)
 * ============================================================================
 *  Источник сигнала: подаёт логическую 1, пока кнопка удерживается нажатой
 *  (pointer down / up на холсте). Считается входом схемы, как и Switch,
 *  но автоподпись не назначает — у кнопки фиксированная метка BTN.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const buttonDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'BUTTON',
  name: 'Кнопка (Push Button)',
  shortLabel: 'BTN',
  category: 'inputs',
  description: 'Подаёт логическую 1 пока кнопка удерживается нажатой',
  defaultProps: { label: 'BTN' },

  /* 2. ГЕОМЕТРИЯ: один выход справа посередине */
  getGeometry: () => ({
    width: 84,
    height: 48,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 84, y: 24 }],
  }),

  /* 3. ЛОГИКА: выход = нажата ли кнопка сейчас */
  evaluate: (_node, _inputs, state) => ({ out: Boolean(state.value) }),
  coldStartPins: (_node, state) => ({ out: Boolean(state.value) }),

  /* 6. ФЛАГИ: тоже вход схемы (участвует в таблице истинности) */
  isInputSource: true,
  inspector: ['label'],

  /* 4. РЕНДЕР: моментальная кнопка, гаснет при отпускании */
  RenderBody: ({ node, onButtonPress }) => {
    const isPressed = Boolean(node.state?.value);
    return (
      <div className={`node-card button-card ${isPressed ? 'is-high' : ''}`}>
        <span className="node-top-tag">{node.properties.label || 'BTN'}</span>
        <button
          type="button"
          className={`momentary-btn ${isPressed ? 'pressed' : ''}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            onButtonPress(node.id, true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onButtonPress(node.id, false);
          }}
          onPointerLeave={() => {
            if (isPressed) onButtonPress(node.id, false);
          }}
          title="Удерживайте для подачи логической 1"
        >
          <span className="momentary-cap" />
        </button>
      </div>
    );
  },
};
