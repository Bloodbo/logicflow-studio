import {
  CircuitGraph,
  CircuitNode,
  ICDefinition,
  NodeRuntimeState,
  SimulationResult,
} from '../types/circuit';
import { getNodeGeometry } from './catalog';

const MAX_IC_DEPTH = 8;

function cloneNodeState(state?: NodeRuntimeState): NodeRuntimeState {
  if (!state) return {};
  return {
    value: state.value,
    prevClk: state.prevClk,
    invalid: state.invalid,
    subcircuit: state.subcircuit
      ? {
          nodeStates: Object.fromEntries(
            Object.entries(state.subcircuit.nodeStates).map(([k, v]) => [
              k,
              cloneNodeState(v),
            ])
          ),
          pinOutputs: Object.fromEntries(
            Object.entries(state.subcircuit.pinOutputs).map(([k, v]) => [
              k,
              { ...v },
            ])
          ),
        }
      : undefined,
  };
}

function recordEquals(
  a: Record<string, boolean> | undefined,
  b: Record<string, boolean>
): boolean {
  if (!a) return false;
  const keysB = Object.keys(b);
  if (Object.keys(a).length !== keysB.length) return false;
  for (const k of keysB) {
    if (Boolean(a[k]) !== Boolean(b[k])) return false;
  }
  return true;
}

function evaluateNode(
  node: CircuitNode,
  inputs: Record<string, boolean>,
  state: NodeRuntimeState,
  icMap: Record<string, ICDefinition>,
  depth: number,
  isColdStart: boolean
): Record<string, boolean> {
  const { type, properties } = node;

  switch (type) {
    case 'SWITCH':
    case 'BUTTON':
    case 'CLOCK':
      return { out: Boolean(state.value) };

    case 'CONST_1':
      return { out: true };

    case 'CONST_0':
      return { out: false };

    case 'BUFFER':
      return { out: Boolean(inputs.in0) };

    case 'NOT':
      return { out: !inputs.in0 };

    case 'AND':
    case 'NAND': {
      const count = properties.inputCount ?? 2;
      let acc = true;
      for (let i = 0; i < count; i++) {
        acc = acc && Boolean(inputs[`in${i}`]);
      }
      return { out: type === 'NAND' ? !acc : acc };
    }

    case 'OR':
    case 'NOR': {
      const count = properties.inputCount ?? 2;
      let acc = false;
      for (let i = 0; i < count; i++) {
        acc = acc || Boolean(inputs[`in${i}`]);
      }
      return { out: type === 'NOR' ? !acc : acc };
    }

    case 'XOR':
    case 'XNOR': {
      const count = properties.inputCount ?? 2;
      let ones = 0;
      for (let i = 0; i < count; i++) {
        if (inputs[`in${i}`]) ones++;
      }
      const odd = ones % 2 === 1;
      return { out: type === 'XNOR' ? !odd : odd };
    }

    case 'SR_FF': {
      const s = Boolean(inputs.s);
      const clk = Boolean(inputs.clk);
      const r = Boolean(inputs.r);
      let q = Boolean(state.value);
      let invalid = Boolean(state.invalid);

      if (clk) {
        if (s && r) {
          q = false;
          invalid = true;
        } else if (s) {
          q = true;
          invalid = false;
        } else if (r) {
          q = false;
          invalid = false;
        }
      }
      state.value = q;
      state.invalid = invalid;
      return {
        q,
        nq: invalid ? false : !q,
      };
    }

    case 'D_FF': {
      const d = Boolean(inputs.d);
      const clk = Boolean(inputs.clk);
      const rst = Boolean(inputs.rst);
      let q = Boolean(state.value);
      const prevClk = Boolean(state.prevClk);

      if (rst) {
        q = false;
      } else if (!isColdStart && !prevClk && clk) {
        q = d;
      }

      state.value = q;
      state.prevClk = clk;
      return {
        q,
        nq: !q,
      };
    }

    case 'JK_FF': {
      const j = Boolean(inputs.j);
      const clk = Boolean(inputs.clk);
      const k = Boolean(inputs.k);
      const rst = Boolean(inputs.rst);
      let q = Boolean(state.value);
      const prevClk = Boolean(state.prevClk);

      if (rst) {
        q = false;
      } else if (!isColdStart && !prevClk && clk) {
        if (j && k) {
          q = !q;
        } else if (j) {
          q = true;
        } else if (k) {
          q = false;
        }
      }

      state.value = q;
      state.prevClk = clk;
      return {
        q,
        nq: !q,
      };
    }

    case 'LED':
    case 'SEG7':
    case 'HEX_DISPLAY':
    case 'LABEL':
      return {};

    case 'CUSTOM_IC': {
      const def = node.icId ? icMap[node.icId] : undefined;
      if (!def || depth >= MAX_IC_DEPTH) {
        return {};
      }

      const prevSub = state.subcircuit;
      const subNodes: CircuitNode[] = def.graph.nodes.map((subNode) => {
        const savedNodeState = prevSub?.nodeStates[subNode.id]
          ? cloneNodeState(prevSub.nodeStates[subNode.id])
          : cloneNodeState(subNode.state);
        return {
          ...subNode,
          state: savedNodeState,
        };
      });

      const subNodeById = new Map(subNodes.map((n) => [n.id, n]));
      for (const inp of def.inputs) {
        const target = subNodeById.get(inp.sourceNodeId);
        if (target) {
          target.state = {
            ...target.state,
            value: Boolean(inputs[inp.pinId]),
          };
        }
      }

      const subResult = simulateCircuit(
        { nodes: subNodes, wires: def.graph.wires },
        icMap,
        prevSub?.pinOutputs,
        32,
        depth + 1
      );

      state.subcircuit = {
        nodeStates: subResult.nodeStates,
        pinOutputs: subResult.pinValues,
      };

      const outputs: Record<string, boolean> = {};
      for (const out of def.outputs) {
        outputs[out.pinId] = Boolean(
          subResult.pinValues[out.sourceNodeId]?.in
        );
      }
      return outputs;
    }
  }
}

export function simulateCircuit(
  graph: CircuitGraph,
  icMap: Record<string, ICDefinition> = {},
  prevPinValues?: Record<string, Record<string, boolean>>,
  maxIterations = 64,
  depth = 0
): SimulationResult {
  const nodeStates: Record<string, NodeRuntimeState> = {};
  const pinValues: Record<string, Record<string, boolean>> = {};

  for (const node of graph.nodes) {
    nodeStates[node.id] = cloneNodeState(node.state);
    if (prevPinValues?.[node.id]) {
      pinValues[node.id] = { ...prevPinValues[node.id] };
    } else {
      const geom = getNodeGeometry(node, icMap);
      const initialPins: Record<string, boolean> = {};
      for (const p of geom.pins) {
        initialPins[p.id] = false;
      }
      // Seed stateful source outputs on cold start so !Q and CONST_1 are valid immediately
      if (node.type === 'CONST_1') initialPins.out = true;
      if (
        node.type === 'SWITCH' ||
        node.type === 'BUTTON' ||
        node.type === 'CLOCK'
      ) {
        initialPins.out = Boolean(node.state?.value);
      }
      if (
        node.type === 'SR_FF' ||
        node.type === 'D_FF' ||
        node.type === 'JK_FF'
      ) {
        const q = Boolean(node.state?.value);
        initialPins.q = q;
        initialPins.nq = node.state?.invalid ? false : !q;
      }
      pinValues[node.id] = initialPins;
    }
  }

  const isColdStart = !prevPinValues;
  let wireValues: Record<string, boolean> = {};
  let oscillating = false;
  const recentChangedWires = new Set<string>();

  for (let iter = 0; iter < maxIterations; iter++) {
    wireValues = {};

    const nodeInputs: Record<string, Record<string, boolean>> = {};
    for (const node of graph.nodes) {
      nodeInputs[node.id] = {};
    }

    for (const wire of graph.wires) {
      const val = Boolean(pinValues[wire.fromNodeId]?.[wire.fromPinId]);
      wireValues[wire.id] = val;
      if (nodeInputs[wire.toNodeId]) {
        nodeInputs[wire.toNodeId][wire.toPinId] = val;
      }
    }

    let changed = false;

    for (const node of graph.nodes) {
      const inputs = nodeInputs[node.id] ?? {};
      const stateBefore = JSON.stringify(nodeStates[node.id]);
      const outputs = evaluateNode(
        node,
        inputs,
        nodeStates[node.id],
        icMap,
        depth,
        isColdStart
      );
      const stateAfter = JSON.stringify(nodeStates[node.id]);

      const mergedPins: Record<string, boolean> = {
        ...inputs,
        ...outputs,
      };

      if (!recordEquals(pinValues[node.id], mergedPins) || stateBefore !== stateAfter) {
        changed = true;
      }
      pinValues[node.id] = mergedPins;
    }

    if (iter >= maxIterations - 8) {
      for (const wire of graph.wires) {
        const afterVal = Boolean(pinValues[wire.fromNodeId]?.[wire.fromPinId]);
        if (wireValues[wire.id] !== afterVal) {
          recentChangedWires.add(wire.id);
        }
      }
    }

    if (!changed) {
      oscillating = false;
      break;
    }

    if (iter === maxIterations - 1) {
      oscillating = true;
    }
  }

  // Final wire sync with settled pin outputs
  for (const wire of graph.wires) {
    wireValues[wire.id] = Boolean(pinValues[wire.fromNodeId]?.[wire.fromPinId]);
  }

  return {
    pinValues,
    wireValues,
    nodeStates,
    oscillating,
    oscillatingWires: oscillating ? recentChangedWires : new Set<string>(),
  };
}

/** Applies updated runtime states back onto circuit nodes */
export function applySimulationStates(
  nodes: CircuitNode[],
  nodeStates: Record<string, NodeRuntimeState>
): CircuitNode[] {
  return nodes.map((node) => ({
    ...node,
    state: nodeStates[node.id] ?? node.state,
  }));
}
