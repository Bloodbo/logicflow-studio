import React from 'react';
import { getNodeGeometry } from '../engine/catalog';
import { CircuitNode, ICDefinition, LedColor, PinDef } from '../types/circuit';

const HEX_SEGMENTS: Record<number, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
  0: [true, true, true, true, true, true, false],
  1: [false, true, true, false, false, false, false],
  2: [true, true, false, true, true, false, true],
  3: [true, true, true, true, false, false, true],
  4: [false, true, true, false, false, true, true],
  5: [true, false, true, true, false, true, true],
  6: [true, false, true, true, true, true, true],
  7: [true, true, true, false, false, false, false],
  8: [true, true, true, true, true, true, true],
  9: [true, true, true, true, false, true, true],
  10: [true, true, true, false, true, true, true], // A
  11: [false, false, true, true, true, true, true], // b
  12: [true, false, false, true, true, true, false], // C
  13: [false, true, true, true, true, false, true], // d
  14: [true, false, false, true, true, true, true], // E
  15: [true, false, false, false, true, true, true], // F
};

const LED_PALETTE: Record<LedColor, { on: string; glow: string; core: string }> = {
  blue: { on: '#38bdf8', glow: 'rgba(56, 189, 248, 0.65)', core: '#e0f2fe' },
  emerald: { on: '#34d399', glow: 'rgba(52, 211, 153, 0.65)', core: '#d1fae5' },
  rose: { on: '#fb7185', glow: 'rgba(251, 113, 133, 0.65)', core: '#ffe4e6' },
  amber: { on: '#fbbf24', glow: 'rgba(251, 191, 36, 0.65)', core: '#fef3c7' },
  violet: { on: '#a78bfa', glow: 'rgba(167, 139, 250, 0.65)', core: '#ede9fe' },
};

interface SevenSegFaceProps {
  segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  dp?: boolean;
  scale?: number;
}

const SevenSegFace: React.FC<SevenSegFaceProps> = ({ segments, dp = false }) => {
  const [a, b, c, d, e, f, g] = segments;
  const activeFill = '#38bdf8';
  const inactiveFill = '#1e293b';

  return (
    <svg viewBox="0 0 60 96" className="seg7-svg">
      <rect x="2" y="2" width="56" height="92" rx="7" fill="#090d16" stroke="#334155" strokeWidth="1.5" />
      {/* A - top */}
      <polygon
        points="14,10 44,10 40,16 18,16"
        fill={a ? activeFill : inactiveFill}
        style={a ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* B - top right */}
      <polygon
        points="46,12 46,44 40,41 40,17"
        fill={b ? activeFill : inactiveFill}
        style={b ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* C - bottom right */}
      <polygon
        points="46,50 46,82 40,77 40,53"
        fill={c ? activeFill : inactiveFill}
        style={c ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* D - bottom */}
      <polygon
        points="18,78 40,78 44,84 14,84"
        fill={d ? activeFill : inactiveFill}
        style={d ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* E - bottom left */}
      <polygon
        points="12,50 18,53 18,77 12,82"
        fill={e ? activeFill : inactiveFill}
        style={e ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* F - top left */}
      <polygon
        points="12,12 18,17 18,41 12,44"
        fill={f ? activeFill : inactiveFill}
        style={f ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* G - middle */}
      <polygon
        points="15,47 19,44 39,44 43,47 39,50 19,50"
        fill={g ? activeFill : inactiveFill}
        style={g ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined}
      />
      {/* DP */}
      <circle
        cx="51"
        cy="83"
        r="3.2"
        fill={dp ? '#fbbf24' : inactiveFill}
        style={dp ? { filter: 'drop-shadow(0 0 4px #fbbf24)' } : undefined}
      />
    </svg>
  );
};

interface GateShapeProps {
  node: CircuitNode;
  width: number;
  height: number;
  pins: PinDef[];
  isOutHigh: boolean;
}

const GateShapeSvg: React.FC<GateShapeProps> = ({
  node,
  width,
  height,
  pins,
  isOutHigh,
}) => {
  const { type } = node;
  const strokeColor = isOutHigh ? '#38bdf8' : '#94a3b8';
  const bodyFill = isOutHigh ? '#13283f' : '#162032';
  const midY = height / 2;
  const topY = 6;
  const botY = height - 6;
  const isInverted =
    type === 'NOT' || type === 'NAND' || type === 'NOR' || type === 'XNOR';
  const rightBodyX = isInverted ? width - 20 : width - 12;
  const leftBodyX = type === 'XOR' || type === 'XNOR' ? 18 : 12;

  const inputPins = pins.filter((p) => p.direction === 'input');

  return (
    <svg width={width} height={height} className="gate-svg">
      {/* Input lead stubs */}
      {inputPins.map((p) => (
        <line
          key={p.id}
          x1={0}
          y1={p.y}
          x2={leftBodyX + (type === 'OR' || type === 'NOR' || type === 'XOR' || type === 'XNOR' ? 4 : 0)}
          y2={p.y}
          stroke="#64748b"
          strokeWidth="2.2"
        />
      ))}

      {/* Output lead stub */}
      <line
        x1={isInverted ? rightBodyX + 9 : rightBodyX}
        y1={midY}
        x2={width}
        y2={midY}
        stroke={strokeColor}
        strokeWidth="2.4"
      />

      {/* Gate specific ANSI paths */}
      {(type === 'BUFFER' || type === 'NOT') && (
        <polygon
          points={`${leftBodyX},${topY} ${rightBodyX},${midY} ${leftBodyX},${botY}`}
          fill={bodyFill}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {(type === 'AND' || type === 'NAND') && (
        <path
          d={`M ${leftBodyX} ${topY} L ${(leftBodyX + rightBodyX) / 2} ${topY} A ${
            (rightBodyX - leftBodyX) / 2
          } ${(botY - topY) / 2} 0 0 1 ${(leftBodyX + rightBodyX) / 2} ${botY} L ${leftBodyX} ${botY} Z`}
          fill={bodyFill}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {(type === 'OR' || type === 'NOR' || type === 'XOR' || type === 'XNOR') && (
        <>
          {(type === 'XOR' || type === 'XNOR') && (
            <path
              d={`M ${leftBodyX - 7} ${topY} Q ${leftBodyX + 4} ${midY} ${leftBodyX - 7} ${botY}`}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}
          <path
            d={`M ${leftBodyX} ${topY} C ${leftBodyX + 24} ${topY}, ${rightBodyX - 14} ${
              topY + 4
            }, ${rightBodyX} ${midY} C ${rightBodyX - 14} ${botY - 4}, ${
              leftBodyX + 24
            } ${botY}, ${leftBodyX} ${botY} Q ${leftBodyX + 11} ${midY} ${leftBodyX} ${topY} Z`}
            fill={bodyFill}
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Inversion bubble */}
      {isInverted && (
        <circle
          cx={rightBodyX + 4.5}
          cy={midY}
          r="4.2"
          fill="#0f172a"
          stroke={strokeColor}
          strokeWidth="2.2"
        />
      )}

      {/* Subtle gate label */}
      <text
        x={(leftBodyX + rightBodyX) / 2 - (type === 'NOT' || type === 'BUFFER' ? 6 : 0)}
        y={midY + 3.5}
        textAnchor="middle"
        fill="#cbd5e1"
        fontSize="10"
        fontWeight="700"
        pointerEvents="none"
      >
        {type === 'BUFFER' ? 'BUF' : type}
      </text>
    </svg>
  );
};

export interface NodeRendererProps {
  node: CircuitNode;
  selected: boolean;
  pinValues: Record<string, boolean>;
  icMap: Record<string, ICDefinition>;
  hoveredPinKey: string | null;
  activeWireStart: { nodeId: string; pinId: string; direction: 'input' | 'output' } | null;
  onNodePointerDown: (e: React.PointerEvent, nodeId: string) => void;
  onToggleSwitch: (nodeId: string) => void;
  onButtonPress: (nodeId: string, pressed: boolean) => void;
  onPinPointerDown: (
    e: React.PointerEvent,
    nodeId: string,
    pin: PinDef
  ) => void;
  onPinPointerUp: (
    e: React.PointerEvent,
    nodeId: string,
    pin: PinDef
  ) => void;
  onPinHover: (key: string | null) => void;
  onInspectIC?: (icId: string) => void;
}

export const NodeRenderer: React.FC<NodeRendererProps> = React.memo(
  ({
    node,
    selected,
    pinValues,
    icMap,
    hoveredPinKey,
    activeWireStart,
    onNodePointerDown,
    onToggleSwitch,
    onButtonPress,
    onPinPointerDown,
    onPinPointerUp,
    onPinHover,
    onInspectIC,
  }) => {
    const geom = getNodeGeometry(node, icMap);
    const { width, height, pins } = geom;
    const { type, properties } = node;

    const isGate =
      type === 'BUFFER' ||
      type === 'NOT' ||
      type === 'AND' ||
      type === 'NAND' ||
      type === 'OR' ||
      type === 'NOR' ||
      type === 'XOR' ||
      type === 'XNOR';

    const isFlipFlop = type === 'SR_FF' || type === 'D_FF' || type === 'JK_FF';

    const renderBody = () => {
      if (isGate) {
        return (
          <GateShapeSvg
            node={node}
            width={width}
            height={height}
            pins={pins}
            isOutHigh={Boolean(pinValues.out)}
          />
        );
      }

      if (type === 'SWITCH') {
        const isOn = Boolean(node.state?.value);
        return (
          <div className={`node-card switch-card ${isOn ? 'is-high' : ''}`}>
            <span className="node-top-tag">{properties.label || 'SW'}</span>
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
      }

      if (type === 'BUTTON') {
        const isPressed = Boolean(node.state?.value);
        return (
          <div className={`node-card button-card ${isPressed ? 'is-high' : ''}`}>
            <span className="node-top-tag">{properties.label || 'BTN'}</span>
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
      }

      if (type === 'CLOCK') {
        const high = Boolean(node.state?.value);
        const hz = properties.frequencyHz ?? 1;
        return (
          <div className={`node-card clock-card ${high ? 'is-high' : ''}`}>
            <span className="node-top-tag">{properties.label || 'CLK'}</span>
            <svg width="36" height="20" viewBox="0 0 36 20">
              <polyline
                points="2,15 8,15 8,5 18,5 18,15 28,15 28,5 34,5"
                fill="none"
                stroke={high ? '#38bdf8' : '#64748b'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="clock-hz">{hz} Гц</span>
          </div>
        );
      }

      if (type === 'CONST_1' || type === 'CONST_0') {
        const isOne = type === 'CONST_1';
        return (
          <div className={`node-card const-card ${isOne ? 'is-high' : ''}`}>
            <span className="const-digit">{isOne ? '1' : '0'}</span>
            <span className="const-sub">{isOne ? 'HIGH' : 'LOW'}</span>
          </div>
        );
      }

      if (isFlipFlop) {
        const qVal = Boolean(pinValues.q);
        const invalid = Boolean(node.state?.invalid);
        const title = type.replace('_FF', '');
        return (
          <div className={`node-card ff-card ${qVal ? 'is-high' : ''}`}>
            <div className="ff-header">
              <span>{title}-FF</span>
              <span className={`ff-badge ${invalid ? 'err' : qVal ? 'on' : ''}`}>
                {invalid ? 'ERR' : `Q=${qVal ? 1 : 0}`}
              </span>
            </div>
            {pins.map((p) => (
              <span
                key={p.id}
                className={`internal-pin-lbl ${p.direction}`}
                style={{
                  top: p.y - 7,
                  left: p.direction === 'input' ? 9 : undefined,
                  right: p.direction === 'output' ? 9 : undefined,
                }}
              >
                {p.isClock ? `▸${p.label}` : p.label}
              </span>
            ))}
          </div>
        );
      }

      if (type === 'LED') {
        const isOn = Boolean(pinValues.in);
        const colorKey = properties.ledColor ?? 'blue';
        const palette = LED_PALETTE[colorKey];
        return (
          <div className="node-card led-card">
            <div
              className="led-bulb"
              style={{
                background: isOn
                  ? `radial-gradient(circle at 38% 35%, ${palette.core}, ${palette.on} 65%)`
                  : '#1e293b',
                boxShadow: isOn
                  ? `0 0 18px ${palette.glow}, inset 0 0 6px #ffffff`
                  : 'inset 0 2px 4px rgba(0,0,0,0.6)',
                borderColor: isOn ? palette.on : '#475569',
              }}
            />
            <span className="led-label">{properties.label || 'LED'}</span>
          </div>
        );
      }

      if (type === 'HEX_DISPLAY') {
        const val =
          (pinValues.d3 ? 8 : 0) +
          (pinValues.d2 ? 4 : 0) +
          (pinValues.d1 ? 2 : 0) +
          (pinValues.d0 ? 1 : 0);
        const segs = HEX_SEGMENTS[val] ?? HEX_SEGMENTS[0];
        return (
          <div className="node-card hex-card">
            {pins.map((p) => (
              <span
                key={p.id}
                className="internal-pin-lbl input"
                style={{ top: p.y - 7, left: 7 }}
              >
                {p.label}
              </span>
            ))}
            <div className="hex-screen-wrap">
              <SevenSegFace segments={segs} />
            </div>
          </div>
        );
      }

      if (type === 'SEG7') {
        const segs: [boolean, boolean, boolean, boolean, boolean, boolean, boolean] = [
          Boolean(pinValues.a),
          Boolean(pinValues.b),
          Boolean(pinValues.c),
          Boolean(pinValues.d),
          Boolean(pinValues.e),
          Boolean(pinValues.f),
          Boolean(pinValues.g),
        ];
        return (
          <div className="node-card seg7-card">
            {pins.map((p) => (
              <span
                key={p.id}
                className="internal-pin-lbl input"
                style={{ top: p.y - 7, left: 8 }}
              >
                {p.label}
              </span>
            ))}
            <div className="seg7-screen-wrap">
              <SevenSegFace segments={segs} dp={Boolean(pinValues.dp)} />
            </div>
          </div>
        );
      }

      if (type === 'CUSTOM_IC') {
        const def = node.icId ? icMap[node.icId] : undefined;
        const accent = def?.color || '#0ea5e9';
        return (
          <div
            className="node-card ic-card"
            style={{ borderColor: selected ? '#38bdf8' : accent }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (node.icId && onInspectIC) onInspectIC(node.icId);
            }}
          >
            <div className="ic-header" style={{ background: accent }}>
              <span className="ic-notch" />
              <span className="ic-short">{def?.shortName || 'IC'}</span>
            </div>
            {pins.map((p) => (
              <span
                key={p.id}
                className={`internal-pin-lbl ${p.direction}`}
                style={{
                  top: p.y - 7,
                  left: p.direction === 'input' ? 9 : undefined,
                  right: p.direction === 'output' ? 9 : undefined,
                }}
              >
                {p.label}
              </span>
            ))}
          </div>
        );
      }

      if (type === 'LABEL') {
        return (
          <div className="label-note">
            <span>{properties.noteText || 'Комментарий'}</span>
          </div>
        );
      }

      return null;
    };

    return (
      <div
        className={`circuit-node ${isGate ? 'gate-node' : ''} ${
          type === 'LABEL' ? 'is-label-node' : ''
        } ${selected ? 'selected' : ''}`}
        style={{
          left: node.x,
          top: node.y,
          width: type === 'LABEL' ? 'auto' : width,
          minWidth: type === 'LABEL' ? 160 : undefined,
          maxWidth: type === 'LABEL' ? 460 : undefined,
          height: type === 'LABEL' ? 'auto' : height,
        }}
        onPointerDown={(e) => onNodePointerDown(e, node.id)}
      >
        {renderBody()}

        {/* Pin terminals */}
        {pins.map((pin) => {
          const pinKey = `${node.id}:${pin.id}`;
          const isHigh = Boolean(pinValues[pin.id]);
          const isHovered = hoveredPinKey === pinKey;
          const isCompatibleTarget =
            activeWireStart !== null &&
            activeWireStart.nodeId !== node.id &&
            activeWireStart.direction !== pin.direction;

          return (
            <div
              key={pin.id}
              className={`pin-terminal ${pin.direction} ${isHigh ? 'high' : 'low'} ${
                isHovered ? 'hovered' : ''
              } ${isCompatibleTarget ? 'compatible' : ''}`}
              style={{
                left: pin.x,
                top: pin.y,
              }}
              title={`${pin.label} (${pin.direction === 'input' ? 'Вход' : 'Выход'}: ${
                isHigh ? '1' : '0'
              })`}
              onPointerDown={(e) => onPinPointerDown(e, node.id, pin)}
              onPointerUp={(e) => onPinPointerUp(e, node.id, pin)}
              onPointerEnter={() => onPinHover(pinKey)}
              onPointerLeave={() => onPinHover(null)}
            >
              <span className="pin-dot" />
            </div>
          );
        })}
      </div>
    );
  }
);
