import { CircuitGraph, CircuitNode, ICDefinition } from '../types/circuit';
import { simulateCircuit } from './simulator';

export type FormulaNotation = 'math' | 'eng' | 'code';

export interface AnalyzedPin {
  nodeId: string;
  label: string;
}

export interface TruthTableRow {
  index: number;
  inputs: boolean[];
  outputs: boolean[];
  oscillating: boolean;
}

export interface OutputFormulaSet {
  outputNodeId: string;
  outputLabel: string;
  structural: Record<FormulaNotation, string>;
  sdnf: Record<FormulaNotation, string>;
  sknf: Record<FormulaNotation, string>;
  minimizedDnf: Record<FormulaNotation, string>;
}

export interface CircuitAnalysis {
  canBuildTable: boolean;
  reason?: string;
  hasSequentialElements: boolean;
  inputs: AnalyzedPin[];
  outputs: AnalyzedPin[];
  rows: TruthTableRow[];
  formulas: OutputFormulaSet[];
}

interface Operators {
  not: (expr: string, isAtom: boolean) => string;
  and: string;
  or: string;
  xor: string;
  trueConst: string;
  falseConst: string;
}

const NOTATION_OPS: Record<FormulaNotation, Operators> = {
  math: {
    not: (expr, isAtom) => (isAtom ? `¬${expr}` : `¬(${expr})`),
    and: ' ∧ ',
    or: ' ∨ ',
    xor: ' ⊕ ',
    trueConst: '1',
    falseConst: '0',
  },
  eng: {
    not: (expr, isAtom) => (isAtom ? `!${expr}` : `!(${expr})`),
    and: ' · ',
    or: ' + ',
    xor: ' ⊕ ',
    trueConst: '1',
    falseConst: '0',
  },
  code: {
    not: (expr, isAtom) => (isAtom ? `!${expr}` : `!(${expr})`),
    and: ' & ',
    or: ' | ',
    xor: ' ^ ',
    trueConst: '1',
    falseConst: '0',
  },
};

function deduplicateLabels(
  nodes: CircuitNode[],
  fallbackPrefix: string
): AnalyzedPin[] {
  const used = new Set<string>();
  return nodes.map((node, idx) => {
    const raw = (node.properties.label?.trim() || `${fallbackPrefix}${idx + 1}`).replace(
      /\s+/g,
      '_'
    );
    let candidate = raw;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${raw}_${suffix++}`;
    }
    used.add(candidate);
    return { nodeId: node.id, label: candidate };
  });
}

function graphHasSequential(
  graph: CircuitGraph,
  icMap: Record<string, ICDefinition>,
  depth = 0
): boolean {
  if (depth > 8) return false;
  for (const n of graph.nodes) {
    if (
      n.type === 'CLOCK' ||
      n.type === 'SR_FF' ||
      n.type === 'D_FF' ||
      n.type === 'JK_FF'
    ) {
      return true;
    }
    if (n.type === 'CUSTOM_IC' && n.icId && icMap[n.icId]) {
      if (graphHasSequential(icMap[n.icId].graph, icMap, depth + 1)) {
        return true;
      }
    }
  }
  return false;
}

interface ExprAst {
  kind: 'const' | 'var' | 'not' | 'and' | 'or' | 'xor' | 'state';
  value?: boolean;
  name?: string;
  args?: ExprAst[];
}

function formatAst(ast: ExprAst, notation: FormulaNotation, parentKind?: string): string {
  const ops = NOTATION_OPS[notation];
  switch (ast.kind) {
    case 'const':
      return ast.value ? ops.trueConst : ops.falseConst;
    case 'var':
    case 'state':
      return ast.name ?? '?';
    case 'not': {
      const inner = ast.args![0];
      const isAtom = inner.kind === 'var' || inner.kind === 'const' || inner.kind === 'state';
      return ops.not(formatAst(inner, notation), isAtom);
    }
    case 'and':
    case 'or':
    case 'xor': {
      const sep =
        ast.kind === 'and' ? ops.and : ast.kind === 'or' ? ops.or : ops.xor;
      const parts = (ast.args ?? []).map((child) =>
        formatAst(child, notation, ast.kind)
      );
      const joined = parts.join(sep);
      if (parentKind && parentKind !== ast.kind) {
        return `(${joined})`;
      }
      return joined;
    }
  }
}

function buildStructuralAst(
  graph: CircuitGraph,
  targetNodeId: string,
  targetPinId: string,
  inputLabelMap: Map<string, string>,
  icMap: Record<string, ICDefinition>,
  visited: Set<string>,
  depth = 0
): ExprAst {
  const wire = graph.wires.find(
    (w) => w.toNodeId === targetNodeId && w.toPinId === targetPinId
  );
  if (!wire) {
    return { kind: 'const', value: false };
  }

  const visitKey = `${depth}:${wire.fromNodeId}:${wire.fromPinId}`;
  if (visited.has(visitKey)) {
    return { kind: 'state', name: '[ОС]' };
  }

  const nextVisited = new Set(visited);
  nextVisited.add(visitKey);

  const srcNode = graph.nodes.find((n) => n.id === wire.fromNodeId);
  if (!srcNode) {
    return { kind: 'const', value: false };
  }

  switch (srcNode.type) {
    case 'SWITCH':
    case 'BUTTON':
      return {
        kind: 'var',
        name: inputLabelMap.get(srcNode.id) ?? srcNode.properties.label ?? 'X',
      };
    case 'CONST_1':
      return { kind: 'const', value: true };
    case 'CONST_0':
      return { kind: 'const', value: false };
    case 'CLOCK':
      return { kind: 'state', name: srcNode.properties.label || 'CLK' };
    case 'SR_FF':
    case 'D_FF':
    case 'JK_FF': {
      const base = `${srcNode.type.replace('_FF', '')}(${wire.fromPinId === 'nq' ? 'Q̄' : 'Q'})`;
      return { kind: 'state', name: base };
    }
    case 'BUFFER':
      return buildStructuralAst(
        graph,
        srcNode.id,
        'in0',
        inputLabelMap,
        icMap,
        nextVisited,
        depth
      );
    case 'NOT':
      return {
        kind: 'not',
        args: [
          buildStructuralAst(
            graph,
            srcNode.id,
            'in0',
            inputLabelMap,
            icMap,
            nextVisited,
            depth
          ),
        ],
      };
    case 'AND':
    case 'NAND':
    case 'OR':
    case 'NOR':
    case 'XOR':
    case 'XNOR': {
      const count = srcNode.properties.inputCount ?? 2;
      const children: ExprAst[] = [];
      for (let i = 0; i < count; i++) {
        children.push(
          buildStructuralAst(
            graph,
            srcNode.id,
            `in${i}`,
            inputLabelMap,
            icMap,
            nextVisited,
            depth
          )
        );
      }
      const baseKind =
        srcNode.type === 'AND' || srcNode.type === 'NAND'
          ? 'and'
          : srcNode.type === 'OR' || srcNode.type === 'NOR'
            ? 'or'
            : 'xor';
      const core: ExprAst = { kind: baseKind, args: children };
      if (
        srcNode.type === 'NAND' ||
        srcNode.type === 'NOR' ||
        srcNode.type === 'XNOR'
      ) {
        return { kind: 'not', args: [core] };
      }
      return core;
    }
    case 'CUSTOM_IC': {
      const def = srcNode.icId ? icMap[srcNode.icId] : undefined;
      if (!def || depth >= 6) {
        return { kind: 'state', name: def?.shortName ?? 'IC' };
      }
      const outPin = def.outputs.find((o) => o.pinId === wire.fromPinId);
      if (!outPin) {
        return { kind: 'const', value: false };
      }
      // Build AST inside IC, then substitute IC's input variables with parent ASTs
      const subInputLabels = new Map<string, string>();
      const subAstByPlaceholder = new Map<string, ExprAst>();
      def.inputs.forEach((inp, idx) => {
        const placeholder = `__ICIN_${depth}_${idx}__`;
        subInputLabels.set(inp.sourceNodeId, placeholder);
        subAstByPlaceholder.set(
          placeholder,
          buildStructuralAst(
            graph,
            srcNode.id,
            inp.pinId,
            inputLabelMap,
            icMap,
            nextVisited,
            depth
          )
        );
      });

      const innerAst = buildStructuralAst(
        def.graph,
        outPin.sourceNodeId,
        'in',
        subInputLabels,
        icMap,
        new Set(),
        depth + 1
      );

      const substitute = (nodeAst: ExprAst): ExprAst => {
        if (nodeAst.kind === 'var' && nodeAst.name && subAstByPlaceholder.has(nodeAst.name)) {
          return subAstByPlaceholder.get(nodeAst.name)!;
        }
        if (nodeAst.args) {
          return { ...nodeAst, args: nodeAst.args.map(substitute) };
        }
        return nodeAst;
      };
      return substitute(innerAst);
    }
    default:
      return { kind: 'const', value: false };
  }
}

// ---------------- Quine-McCluskey Boolean Minimization ----------------

interface Implicant {
  mask: string; // e.g. "1-01"
  minterms: Set<number>;
}

function countOnesInMask(mask: string): number {
  let c = 0;
  for (const ch of mask) {
    if (ch === '1') c++;
  }
  return c;
}

function combineMasks(a: string, b: string): string | null {
  let diffs = 0;
  let res = '';
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) {
      res += a[i];
    } else if (a[i] !== '-' && b[i] !== '-') {
      diffs++;
      if (diffs > 1) return null;
      res += '-';
    } else {
      return null;
    }
  }
  return diffs === 1 ? res : null;
}

function literalCount(mask: string): number {
  let c = 0;
  for (const ch of mask) {
    if (ch !== '-') c++;
  }
  return c;
}

export function minimizeQuineMcCluskey(
  numVars: number,
  minterms: number[]
): string[] | 'ZERO' | 'ONE' {
  const totalRows = 1 << numVars;
  if (minterms.length === 0) return 'ZERO';
  if (minterms.length === totalRows) return 'ONE';

  let currentGroup: Map<string, Implicant> = new Map();
  for (const m of minterms) {
    const bin = m.toString(2).padStart(numVars, '0');
    currentGroup.set(bin, { mask: bin, minterms: new Set([m]) });
  }

  const primeImplicants: Map<string, Implicant> = new Map();

  while (currentGroup.size > 0) {
    const buckets: Implicant[][] = Array.from({ length: numVars + 1 }, () => []);
    for (const imp of currentGroup.values()) {
      buckets[countOnesInMask(imp.mask)].push(imp);
    }

    const usedMasks = new Set<string>();
    const nextGroup: Map<string, Implicant> = new Map();

    for (let g = 0; g < numVars; g++) {
      for (const impA of buckets[g]) {
        for (const impB of buckets[g + 1]) {
          const merged = combineMasks(impA.mask, impB.mask);
          if (merged !== null) {
            usedMasks.add(impA.mask);
            usedMasks.add(impB.mask);
            const existing = nextGroup.get(merged);
            if (existing) {
              for (const m of impA.minterms) existing.minterms.add(m);
              for (const m of impB.minterms) existing.minterms.add(m);
            } else {
              nextGroup.set(merged, {
                mask: merged,
                minterms: new Set([...impA.minterms, ...impB.minterms]),
              });
            }
          }
        }
      }
    }

    for (const imp of currentGroup.values()) {
      if (!usedMasks.has(imp.mask)) {
        primeImplicants.set(imp.mask, imp);
      }
    }

    currentGroup = nextGroup;
  }

  const primes = Array.from(primeImplicants.values());
  const uncovered = new Set<number>(minterms);
  const selectedMasks: string[] = [];
  const selectedSet = new Set<string>();

  // 1. Essential prime implicants
  for (const m of minterms) {
    const covering = primes.filter((p) => p.minterms.has(m));
    if (covering.length === 1) {
      const essential = covering[0];
      if (!selectedSet.has(essential.mask)) {
        selectedSet.add(essential.mask);
        selectedMasks.push(essential.mask);
        for (const coveredM of essential.minterms) {
          uncovered.delete(coveredM);
        }
      }
    }
  }

  // 2. Cover remaining minterms choosing most coverage & fewest literals
  while (uncovered.size > 0) {
    let best: Implicant | null = null;
    let bestCoverCount = -1;
    let bestLiterals = Infinity;

    for (const p of primes) {
      if (selectedSet.has(p.mask)) continue;
      let count = 0;
      for (const m of p.minterms) {
        if (uncovered.has(m)) count++;
      }
      if (count === 0) continue;
      const lits = literalCount(p.mask);
      if (
        count > bestCoverCount ||
        (count === bestCoverCount && lits < bestLiterals)
      ) {
        best = p;
        bestCoverCount = count;
        bestLiterals = lits;
      }
    }

    if (!best) break;
    selectedSet.add(best.mask);
    selectedMasks.push(best.mask);
    for (const coveredM of best.minterms) {
      uncovered.delete(coveredM);
    }
  }

  return selectedMasks;
}

function formatImplicantMask(
  mask: string,
  varNames: string[],
  notation: FormulaNotation,
  wrapIfComposite: boolean
): string {
  const ops = NOTATION_OPS[notation];
  const literals: string[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === '1') {
      literals.push(varNames[i]);
    } else if (mask[i] === '0') {
      literals.push(ops.not(varNames[i], true));
    }
  }
  if (literals.length === 0) return ops.trueConst;
  if (literals.length === 1) return literals[0];
  const term = literals.join(ops.and);
  return wrapIfComposite ? `(${term})` : term;
}

function buildCanonicalSdnf(
  minterms: number[],
  varNames: string[],
  notation: FormulaNotation
): string {
  const ops = NOTATION_OPS[notation];
  if (minterms.length === 0) return ops.falseConst;
  const n = varNames.length;
  const terms = minterms.map((m) => {
    const bin = m.toString(2).padStart(n, '0');
    return formatImplicantMask(bin, varNames, notation, minterms.length > 1);
  });
  return terms.join(ops.or);
}

function buildCanonicalSknf(
  maxterms: number[],
  varNames: string[],
  notation: FormulaNotation
): string {
  const ops = NOTATION_OPS[notation];
  if (maxterms.length === 0) return ops.trueConst;
  const n = varNames.length;
  const clauses = maxterms.map((m) => {
    const bin = m.toString(2).padStart(n, '0');
    const lits: string[] = [];
    for (let i = 0; i < n; i++) {
      if (bin[i] === '0') {
        lits.push(varNames[i]);
      } else {
        lits.push(ops.not(varNames[i], true));
      }
    }
    if (lits.length === 1) return lits[0];
    const clause = lits.join(ops.or);
    return maxterms.length > 1 ? `(${clause})` : clause;
  });
  return clauses.join(ops.and);
}

export function analyzeCircuit(
  graph: CircuitGraph,
  icMap: Record<string, ICDefinition> = {}
): CircuitAnalysis {
  const inputNodes = graph.nodes
    .filter((n) => n.type === 'SWITCH' || n.type === 'BUTTON')
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const outputNodes = graph.nodes
    .filter((n) => n.type === 'LED')
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const inputs = deduplicateLabels(inputNodes, 'X');
  const outputs = deduplicateLabels(outputNodes, 'Y');
  const hasSequentialElements = graphHasSequential(graph, icMap);

  if (inputs.length === 0) {
    return {
      canBuildTable: false,
      reason:
        'На схеме нет входных переключателей («Switch» или «Button»). Добавьте входы для построения таблицы истинности.',
      hasSequentialElements,
      inputs,
      outputs,
      rows: [],
      formulas: [],
    };
  }

  if (outputs.length === 0) {
    return {
      canBuildTable: false,
      reason:
        'На схеме нет выходных индикаторов («Светодиод / LED»). Подключите хотя бы один LED для анализа выходов.',
      hasSequentialElements,
      inputs,
      outputs,
      rows: [],
      formulas: [],
    };
  }

  if (inputs.length > 8) {
    return {
      canBuildTable: false,
      reason: `Схема содержит ${inputs.length} входов (${1 << inputs.length} комбинаций). Автоматическая генерация таблицы истинности ограничена 8 входами (256 строк).`,
      hasSequentialElements,
      inputs,
      outputs,
      rows: [],
      formulas: [],
    };
  }

  const inputLabelMap = new Map(inputs.map((inp) => [inp.nodeId, inp.label]));
  const varNames = inputs.map((i) => i.label);
  const numInputs = inputs.length;
  const totalRows = 1 << numInputs;
  const rows: TruthTableRow[] = [];

  for (let mask = 0; mask < totalRows; mask++) {
    const inputCombo: boolean[] = [];
    for (let bit = 0; bit < numInputs; bit++) {
      const isOne = Boolean((mask >> (numInputs - 1 - bit)) & 1);
      inputCombo.push(isOne);
    }

    const comboByNodeId = new Map<string, boolean>();
    inputs.forEach((inp, idx) => {
      comboByNodeId.set(inp.nodeId, inputCombo[idx]);
    });

    const testNodes: CircuitNode[] = graph.nodes.map((node) => ({
      ...node,
      state: comboByNodeId.has(node.id)
        ? { value: comboByNodeId.get(node.id)! }
        : { value: false, prevClk: false, invalid: false },
    }));

    const sim = simulateCircuit(
      { nodes: testNodes, wires: graph.wires },
      icMap,
      undefined,
      64
    );

    const outputValues = outputs.map((out) =>
      Boolean(sim.pinValues[out.nodeId]?.in)
    );

    rows.push({
      index: mask,
      inputs: inputCombo,
      outputs: outputValues,
      oscillating: sim.oscillating,
    });
  }

  const notations: FormulaNotation[] = ['math', 'eng', 'code'];
  const formulas: OutputFormulaSet[] = outputs.map((out, outIdx) => {
    const ast = buildStructuralAst(
      graph,
      out.nodeId,
      'in',
      inputLabelMap,
      icMap,
      new Set()
    );

    const minterms: number[] = [];
    const maxterms: number[] = [];
    for (const row of rows) {
      if (row.outputs[outIdx]) {
        minterms.push(row.index);
      } else {
        maxterms.push(row.index);
      }
    }

    const qmResult = minimizeQuineMcCluskey(numInputs, minterms);

    const structural = {} as Record<FormulaNotation, string>;
    const sdnf = {} as Record<FormulaNotation, string>;
    const sknf = {} as Record<FormulaNotation, string>;
    const minimizedDnf = {} as Record<FormulaNotation, string>;

    for (const notation of notations) {
      const ops = NOTATION_OPS[notation];
      structural[notation] = formatAst(ast, notation);
      sdnf[notation] = buildCanonicalSdnf(minterms, varNames, notation);
      sknf[notation] = buildCanonicalSknf(maxterms, varNames, notation);

      if (qmResult === 'ZERO') {
        minimizedDnf[notation] = ops.falseConst;
      } else if (qmResult === 'ONE') {
        minimizedDnf[notation] = ops.trueConst;
      } else {
        minimizedDnf[notation] = qmResult
          .map((implicant) =>
            formatImplicantMask(
              implicant,
              varNames,
              notation,
              qmResult.length > 1 && notation === 'code'
            )
          )
          .join(ops.or);
      }
    }

    return {
      outputNodeId: out.nodeId,
      outputLabel: out.label,
      structural,
      sdnf,
      sknf,
      minimizedDnf,
    };
  });

  return {
    canBuildTable: true,
    hasSequentialElements,
    inputs,
    outputs,
    rows,
    formulas,
  };
}
