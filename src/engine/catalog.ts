import {
  CircuitNode,
  ComponentCategory,
  ComponentType,
  ICDefinition,
  PinDef,
} from '../types/circuit';

export interface CatalogItemMeta {
  type: ComponentType;
  name: string;
  shortLabel: string;
  category: ComponentCategory;
  description: string;
  defaultProps?: CircuitNode['properties'];
}

export const COMPONENT_CATALOG: CatalogItemMeta[] = [
  // Ввод
  {
    type: 'SWITCH',
    name: 'Переключатель (Switch)',
    shortLabel: 'SW',
    category: 'inputs',
    description: 'Фиксируемый тумблер логического уровня 0 / 1',
    defaultProps: { label: 'A' },
  },
  {
    type: 'BUTTON',
    name: 'Кнопка (Push Button)',
    shortLabel: 'BTN',
    category: 'inputs',
    description: 'Подаёт логическую 1 пока кнопка удерживается нажатой',
    defaultProps: { label: 'BTN' },
  },
  {
    type: 'CLOCK',
    name: 'Генератор тактов (Clock)',
    shortLabel: 'CLK',
    category: 'inputs',
    description: 'Прямоугольные тактовые импульсы заданной частоты',
    defaultProps: { label: 'CLK', frequencyHz: 1 },
  },
  {
    type: 'CONST_1',
    name: 'Константа 1 (HIGH)',
    shortLabel: '1',
    category: 'inputs',
    description: 'Постоянный высокий уровень сигнала (логическая 1)',
  },
  {
    type: 'CONST_0',
    name: 'Константа 0 (LOW)',
    shortLabel: '0',
    category: 'inputs',
    description: 'Постоянный низкий уровень сигнала (логический 0)',
  },

  // Логические вентили
  {
    type: 'NOT',
    name: 'НЕ (NOT)',
    shortLabel: 'NOT',
    category: 'gates',
    description: 'Инвертор: меняет логический сигнал на противоположный',
  },
  {
    type: 'AND',
    name: 'И (AND)',
    shortLabel: 'AND',
    category: 'gates',
    description: 'Конъюнкция: выход равен 1 только если все входы равны 1',
    defaultProps: { inputCount: 2 },
  },
  {
    type: 'NAND',
    name: 'И-НЕ (NAND)',
    shortLabel: 'NAND',
    category: 'gates',
    description: 'Штрих Шеффера: инвертированный выход вентиля И',
    defaultProps: { inputCount: 2 },
  },
  {
    type: 'OR',
    name: 'ИЛИ (OR)',
    shortLabel: 'OR',
    category: 'gates',
    description: 'Дизъюнкция: выход равен 1 если хотя бы один вход равен 1',
    defaultProps: { inputCount: 2 },
  },
  {
    type: 'NOR',
    name: 'ИЛИ-НЕ (NOR)',
    shortLabel: 'NOR',
    category: 'gates',
    description: 'Стрелка Пирса: инвертированный выход вентиля ИЛИ',
    defaultProps: { inputCount: 2 },
  },
  {
    type: 'XOR',
    name: 'Исключающее ИЛИ (XOR)',
    shortLabel: 'XOR',
    category: 'gates',
    description: 'Сумма по модулю 2: нечётное количество единиц на входах',
    defaultProps: { inputCount: 2 },
  },
  {
    type: 'XNOR',
    name: 'Эквивалентность (XNOR)',
    shortLabel: 'XNOR',
    category: 'gates',
    description: 'Инверсия XOR: чётное число единиц (при 2 входах — равенство)',
    defaultProps: { inputCount: 2 },
  },
  {
    type: 'BUFFER',
    name: 'Буфер (BUFFER)',
    shortLabel: 'BUF',
    category: 'gates',
    description: 'Повторитель логического сигнала без инверсии',
  },

  // Триггеры и память
  {
    type: 'D_FF',
    name: 'D-триггер',
    shortLabel: 'D-FF',
    category: 'memory',
    description: 'Запоминает вход D по переднему фронту CLK, асинхронный сброс RST',
  },
  {
    type: 'JK_FF',
    name: 'JK-триггер',
    shortLabel: 'JK-FF',
    category: 'memory',
    description: 'Универсальный триггер по переднему фронту CLK (при J=1, K=1 — счётный режим)',
  },
  {
    type: 'SR_FF',
    name: 'RS-триггер (тактируемый)',
    shortLabel: 'SR-FF',
    category: 'memory',
    description: 'Установка S и сброс R при активном высоком уровне CLK',
  },

  // Вывод и индикация
  {
    type: 'LED',
    name: 'Светодиод (LED)',
    shortLabel: 'LED',
    category: 'outputs',
    description: 'Световой индикатор логического выхода с выбором цвета',
    defaultProps: { label: 'Y', ledColor: 'blue' },
  },
  {
    type: 'HEX_DISPLAY',
    name: 'HEX-индикатор (4 бита)',
    shortLabel: 'HEX',
    category: 'outputs',
    description: 'Семисегментный индикатор со встроенным дешифратором 0..F (входы 8-4-2-1)',
  },
  {
    type: 'SEG7',
    name: '7-сегментный индикатор',
    shortLabel: '7-SEG',
    category: 'outputs',
    description: 'Прямое управление сегментами A..G и точкой DP',
  },

  // Прочее
  {
    type: 'LABEL',
    name: 'Текстовая метка',
    shortLabel: 'TXT',
    category: 'misc',
    description: 'Комментарий или заголовок блока на холсте схемы',
    defaultProps: { noteText: 'Комментарий к узлу' },
  },
];

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  inputs: 'Источники сигнала',
  gates: 'Логические вентили',
  memory: 'Триггеры и память',
  outputs: 'Индикаторы и вывод',
  custom: 'Мои микросхемы (IC)',
  misc: 'Оформление',
};

export interface NodeGeometry {
  width: number;
  height: number;
  pins: PinDef[];
}

export function getNodeGeometry(
  node: Pick<CircuitNode, 'type' | 'properties' | 'icId'>,
  icMap?: Record<string, ICDefinition>
): NodeGeometry {
  const { type, properties, icId } = node;

  switch (type) {
    case 'SWITCH':
    case 'BUTTON':
      return {
        width: 84,
        height: 48,
        pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 84, y: 24 }],
      };

    case 'CLOCK':
      return {
        width: 88,
        height: 48,
        pins: [{ id: 'out', label: 'CLK', direction: 'output', x: 88, y: 24 }],
      };

    case 'CONST_1':
    case 'CONST_0':
      return {
        width: 64,
        height: 40,
        pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 64, y: 20 }],
      };

    case 'BUFFER':
    case 'NOT':
      return {
        width: 88,
        height: 52,
        pins: [
          { id: 'in0', label: 'IN', direction: 'input', x: 0, y: 26 },
          {
            id: 'out',
            label: 'OUT',
            direction: 'output',
            x: 88,
            y: 26,
            inverted: type === 'NOT',
          },
        ],
      };

    case 'AND':
    case 'NAND':
    case 'OR':
    case 'NOR':
    case 'XOR':
    case 'XNOR': {
      const count = properties.inputCount ?? 2;
      const inverted = type === 'NAND' || type === 'NOR' || type === 'XNOR';
      if (count === 3) {
        return {
          width: 88,
          height: 68,
          pins: [
            { id: 'in0', label: 'IN1', direction: 'input', x: 0, y: 14 },
            { id: 'in1', label: 'IN2', direction: 'input', x: 0, y: 34 },
            { id: 'in2', label: 'IN3', direction: 'input', x: 0, y: 54 },
            { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 34, inverted },
          ],
        };
      }
      if (count === 4) {
        return {
          width: 88,
          height: 84,
          pins: [
            { id: 'in0', label: 'IN1', direction: 'input', x: 0, y: 14 },
            { id: 'in1', label: 'IN2', direction: 'input', x: 0, y: 32 },
            { id: 'in2', label: 'IN3', direction: 'input', x: 0, y: 52 },
            { id: 'in3', label: 'IN4', direction: 'input', x: 0, y: 70 },
            { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 42, inverted },
          ],
        };
      }
      return {
        width: 88,
        height: 56,
        pins: [
          { id: 'in0', label: 'IN1', direction: 'input', x: 0, y: 16 },
          { id: 'in1', label: 'IN2', direction: 'input', x: 0, y: 40 },
          { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 28, inverted },
        ],
      };
    }

    case 'SR_FF':
      return {
        width: 96,
        height: 84,
        pins: [
          { id: 's', label: 'S', direction: 'input', x: 0, y: 18 },
          { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 42, isClock: true },
          { id: 'r', label: 'R', direction: 'input', x: 0, y: 66 },
          { id: 'q', label: 'Q', direction: 'output', x: 96, y: 24 },
          { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 60, inverted: true },
        ],
      };

    case 'D_FF':
      return {
        width: 96,
        height: 84,
        pins: [
          { id: 'd', label: 'D', direction: 'input', x: 0, y: 18 },
          { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 42, isClock: true },
          { id: 'rst', label: 'RST', direction: 'input', x: 0, y: 66 },
          { id: 'q', label: 'Q', direction: 'output', x: 96, y: 24 },
          { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 60, inverted: true },
        ],
      };

    case 'JK_FF':
      return {
        width: 96,
        height: 96,
        pins: [
          { id: 'j', label: 'J', direction: 'input', x: 0, y: 16 },
          { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 38, isClock: true },
          { id: 'k', label: 'K', direction: 'input', x: 0, y: 60 },
          { id: 'rst', label: 'RST', direction: 'input', x: 0, y: 82 },
          { id: 'q', label: 'Q', direction: 'output', x: 96, y: 28 },
          { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 68, inverted: true },
        ],
      };

    case 'LED':
      return {
        width: 76,
        height: 48,
        pins: [{ id: 'in', label: 'IN', direction: 'input', x: 0, y: 24 }],
      };

    case 'HEX_DISPLAY':
      return {
        width: 92,
        height: 112,
        pins: [
          { id: 'd3', label: '8', direction: 'input', x: 0, y: 20 },
          { id: 'd2', label: '4', direction: 'input', x: 0, y: 44 },
          { id: 'd1', label: '2', direction: 'input', x: 0, y: 68 },
          { id: 'd0', label: '1', direction: 'input', x: 0, y: 92 },
        ],
      };

    case 'SEG7':
      return {
        width: 104,
        height: 176,
        pins: [
          { id: 'a', label: 'A', direction: 'input', x: 0, y: 18 },
          { id: 'b', label: 'B', direction: 'input', x: 0, y: 38 },
          { id: 'c', label: 'C', direction: 'input', x: 0, y: 58 },
          { id: 'd', label: 'D', direction: 'input', x: 0, y: 78 },
          { id: 'e', label: 'E', direction: 'input', x: 0, y: 98 },
          { id: 'f', label: 'F', direction: 'input', x: 0, y: 118 },
          { id: 'g', label: 'G', direction: 'input', x: 0, y: 138 },
          { id: 'dp', label: 'DP', direction: 'input', x: 0, y: 158 },
        ],
      };

    case 'LABEL':
      return {
        width: 176,
        height: 42,
        pins: [],
      };

    case 'CUSTOM_IC': {
      const def = icId && icMap ? icMap[icId] : undefined;
      if (!def) {
        return { width: 132, height: 64, pins: [] };
      }
      const maxSides = Math.max(def.inputs.length, def.outputs.length, 1);
      const height = Math.max(64, maxSides * 24 + 28);
      const width = 140;
      const pins: PinDef[] = [];

      def.inputs.forEach((inp, idx) => {
        const spacing = (height - 28) / Math.max(def.inputs.length, 1);
        const y = Math.round(14 + spacing * idx + spacing / 2);
        pins.push({
          id: inp.pinId,
          label: inp.label,
          direction: 'input',
          x: 0,
          y,
        });
      });

      def.outputs.forEach((out, idx) => {
        const spacing = (height - 28) / Math.max(def.outputs.length, 1);
        const y = Math.round(14 + spacing * idx + spacing / 2);
        pins.push({
          id: out.pinId,
          label: out.label,
          direction: 'output',
          x: width,
          y,
        });
      });

      return { width, height, pins };
    }
  }
}
