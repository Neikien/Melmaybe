'use client';

import React, { useState, useMemo } from 'react';

// [MỤC NGOÀI TAB] Dữ liệu mẫu & số liệu thực nghiệm (đồng bộ Tateno et al., 1994 & results.json)
const PRESETS = [
  {
    id: 'report5',
    name: '5 loài (L=8) — LBA',
    desc: 'A, B gần nhau; C, D gần nhau; E phân kỳ xa (p = 0.75–1.00) kéo cặp (C, E) lại gần nhau ở Fitch (RF = 2.0).',
    seqs: [
      { id: 'A', seq: 'AAACCCAA' },
      { id: 'B', seq: 'AAACCCAT' },
      { id: 'C', seq: 'TTTCCCGG' },
      { id: 'D', seq: 'TTTCCCGT' },
      { id: 'E', seq: 'GGGGGGGG' },
    ],
  },
  {
    id: 'conflict4',
    name: '4 loài xung đột đối xứng',
    desc: 'Bộ chuỗi A: AAA, B: ACC, C: CAC, D: CCA — Cả 3/3 cây không gốc đều đồng tối ưu với 5 đột biến.',
    seqs: [
      { id: 'A', seq: 'AAA' },
      { id: 'B', seq: 'ACC' },
      { id: 'C', seq: 'CAC' },
      { id: 'D', seq: 'CCA' },
    ],
  },
  {
    id: 'sat4',
    name: '4 loài bão hòa (p = 1.0)',
    desc: 'Mỗi cột 4 nucleotide đều khác nhau (A, C, G, T). JC69 cần chặn trần (jc_cap = 5.0) để tránh lỗi logarit.',
    seqs: [
      { id: 'A', seq: 'ACGTACGT' },
      { id: 'B', seq: 'CGTACGTA' },
      { id: 'C', seq: 'GTACGTAC' },
      { id: 'D', seq: 'TACGTACG' },
    ],
  },
];

const DATA_EQUAL_RATE = {
  A: {
    0.5: { MP: 99.4, NJD: 99.9, NJK: 99.9, 'NJG(0.5)': 100.0, 'NJG(1)': 100.0, 'NJG(2)': 100.0 },
    9:   { MP: 88.2, NJD: 99.4, NJK: 99.9, 'NJG(0.5)': 100.0, 'NJG(1)': 100.0, 'NJG(2)': 100.0 },
    15:  { MP: 81.9, NJD: 98.1, NJK: 99.7, 'NJG(0.5)': 100.0, 'NJG(1)': 100.0, 'NJG(2)': 100.0 },
  },
  B: {
    0.5: { MP: 3.8, NJD: 98.0, NJK: 98.0, 'NJG(0.5)': 100.0, 'NJG(1)': 100.0, 'NJG(2)': 100.0 },
    9:   { MP: 0.1, NJD: 22.7, NJK: 83.6, 'NJG(0.5)': 98.0,  'NJG(1)': 98.2,  'NJG(2)': 97.1 },
    15:  { MP: 0.0, NJD: 11.3, NJK: 84.3, 'NJG(0.5)': 97.8,  'NJG(1)': 98.0,  'NJG(2)': 97.8 },
  },
  C: {
    0.5: { MP: 98.3, NJD: 98.6, NJK: 98.6, 'NJG(0.5)': 99.3, 'NJG(1)': 99.1, 'NJG(2)': 98.6 },
    9:   { MP: 97.9, NJD: 98.8, NJK: 98.8, 'NJG(0.5)': 99.3, 'NJG(1)': 99.0, 'NJG(2)': 99.0 },
    15:  { MP: 97.1, NJD: 97.9, NJK: 98.0, 'NJG(0.5)': 98.5, 'NJG(1)': 98.2, 'NJG(2)': 98.0 },
  },
};

const DATA_GAMMA_RATE = {
  A: {
    '0.5': {
      0.5: { MP: 89.6, NJD: 89.0, NJK: 88.9, 'NJG(0.5)': 99.4, 'NJG(1)': 96.3, 'NJG(2)': 93.5 },
      9:   { MP: 63.1, NJD: 75.1, NJK: 77.8, 'NJG(0.5)': 95.6, 'NJG(1)': 91.0, 'NJG(2)': 85.5 },
      15:  { MP: 57.2, NJD: 71.7, NJK: 75.5, 'NJG(0.5)': 95.0, 'NJG(1)': 88.9, 'NJG(2)': 82.6 },
    },
    '1.0': {
      0.5: { MP: 95.6, NJD: 98.7, NJK: 98.7, 'NJG(0.5)': 100.0, 'NJG(1)': 100.0, 'NJG(2)': 99.7 },
      9:   { MP: 71.6, NJD: 87.6, NJK: 92.0, 'NJG(0.5)': 99.8,  'NJG(1)': 98.7,  'NJG(2)': 96.8 },
      15:  { MP: 66.9, NJD: 85.4, NJK: 90.0, 'NJG(0.5)': 99.1,  'NJG(1)': 97.7,  'NJG(2)': 95.0 },
    },
    '2.0': {
      0.5: { MP: 98.2, NJD: 99.9, NJK: 99.9, 'NJG(0.5)': 100.0, 'NJG(1)': 100.0, 'NJG(2)': 100.0 },
      9:   { MP: 80.6, NJD: 96.2, NJK: 97.7, 'NJG(0.5)': 100.0, 'NJG(1)': 99.9,  'NJG(2)': 99.6 },
      15:  { MP: 75.4, NJD: 92.5, NJK: 96.9, 'NJG(0.5)': 99.9,  'NJG(1)': 99.4,  'NJG(2)': 98.9 },
    },
  },
  B: {
    '0.5': {
      0.5: { MP: 2.2, NJD: 3.0, NJK: 3.1, 'NJG(0.5)': 82.4, 'NJG(1)': 37.6, 'NJG(2)': 14.5 },
      9:   { MP: 0.6, NJD: 3.1, NJK: 6.7, 'NJG(0.5)': 74.9, 'NJG(1)': 43.3, 'NJG(2)': 22.0 },
      15:  { MP: 0.3, NJD: 2.9, NJK: 6.4, 'NJG(0.5)': 71.8, 'NJG(1)': 42.5, 'NJG(2)': 20.3 },
    },
    '1.0': {
      0.5: { MP: 2.6, NJD: 13.4, NJK: 13.3, 'NJG(0.5)': 99.2, 'NJG(1)': 86.7, 'NJG(2)': 55.7 },
      9:   { MP: 0.0, NJD: 5.3,  NJK: 19.2, 'NJG(0.5)': 94.1, 'NJG(1)': 81.0, 'NJG(2)': 56.0 },
      15:  { MP: 0.0, NJD: 3.0,  NJK: 17.3, 'NJG(0.5)': 92.5, 'NJG(1)': 78.7, 'NJG(2)': 53.8 },
    },
    '2.0': {
      0.5: { MP: 2.3, NJD: 53.6, NJK: 54.5, 'NJG(0.5)': 100.0, 'NJG(1)': 99.9, 'NJG(2)': 93.4 },
      9:   { MP: 0.2, NJD: 10.0, NJK: 43.0, 'NJG(0.5)': 95.9,  'NJG(1)': 93.9, 'NJG(2)': 84.2 },
      15:  { MP: 0.0, NJD: 5.9,  NJK: 42.1, 'NJG(0.5)': 96.6,  'NJG(1)': 94.4, 'NJG(2)': 82.8 },
    },
  },
  C: {
    '0.5': {
      0.5: { MP: 96.3, NJD: 96.3, NJK: 96.4, 'NJG(0.5)': 97.2, 'NJG(1)': 96.8, 'NJG(2)': 96.4 },
      9:   { MP: 92.0, NJD: 93.2, NJK: 93.4, 'NJG(0.5)': 94.4, 'NJG(1)': 93.9, 'NJG(2)': 93.6 },
      15:  { MP: 90.7, NJD: 92.8, NJK: 93.0, 'NJG(0.5)': 94.0, 'NJG(1)': 93.6, 'NJG(2)': 93.2 },
    },
    '1.0': {
      0.5: { MP: 96.8, NJD: 97.6, NJK: 97.7, 'NJG(0.5)': 98.1, 'NJG(1)': 98.2, 'NJG(2)': 97.8 },
      9:   { MP: 94.5, NJD: 95.9, NJK: 95.9, 'NJG(0.5)': 96.6, 'NJG(1)': 96.0, 'NJG(2)': 95.9 },
      15:  { MP: 94.5, NJD: 96.4, NJK: 96.5, 'NJG(0.5)': 96.9, 'NJG(1)': 96.7, 'NJG(2)': 96.6 },
    },
    '2.0': {
      0.5: { MP: 98.4, NJD: 98.3, NJK: 98.3, 'NJG(0.5)': 98.6, 'NJG(1)': 98.6, 'NJG(2)': 98.3 },
      9:   { MP: 95.6, NJD: 96.6, NJK: 96.6, 'NJG(0.5)': 97.4, 'NJG(1)': 96.7, 'NJG(2)': 96.6 },
      15:  { MP: 96.0, NJD: 96.9, NJK: 96.8, 'NJG(0.5)': 97.3, 'NJG(1)': 96.9, 'NJG(2)': 96.8 },
    },
  },
};

const BRANCH_LENGTH_A = {
  0.5: {
    b1: { MP: 5.65, NJD: 5.03, NJK: 5.03, 'NJG(0.5)': -1.76,  'NJG(1)': 2.86,  'NJG(2)': 4.16,  trueVal: 5.0 },
    b2: { MP: 19.55, NJD: 25.09, NJK: 25.10, 'NJG(0.5)': 45.07, 'NJG(1)': 33.02, 'NJG(2)': 28.66, trueVal: 25.0 },
    b5: { MP: 4.81, NJD: 4.98, NJK: 4.98, 'NJG(0.5)': 15.98,  'NJG(1)': 8.93,  'NJG(2)': 6.67,  trueVal: 5.0 },
  },
  15: {
    b1: { MP: 6.01, NJD: 5.76, NJK: 4.98, 'NJG(0.5)': -14.91, 'NJG(1)': 0.10,  'NJG(2)': 3.27,  trueVal: 5.0 },
    b2: { MP: 16.94, NJD: 21.70, NJK: 25.14, 'NJG(0.5)': 71.58, 'NJG(1)': 40.58, 'NJG(2)': 31.60, trueVal: 25.0 },
    b5: { MP: 4.44, NJD: 3.48, NJK: 5.06, 'NJG(0.5)': 33.94,  'NJG(1)': 13.30, 'NJG(2)': 8.24,  trueVal: 5.0 },
  },
};

const SCALABILITY_DATA = [
  { n: 4,  exactTime: 0.0011, exactRam: 20.5,    nniTime: 0.0011, nniRam: 20.5,  njTime: 0.0004, njRam: 4.1,  nniRF: 0.0000 },
  { n: 5,  exactTime: 0.0040, exactRam: 102.4,   nniTime: 0.0040, nniRam: 102.4, njTime: 0.0007, njRam: 4.8,  nniRF: 0.0000 },
  { n: 6,  exactTime: 0.0320, exactRam: 860.0,   nniTime: 0.0320, nniRam: 860.0, njTime: 0.0010, njRam: 8.2,  nniRF: 0.0000 },
  { n: 7,  exactTime: 0.4185, exactRam: 10320.0, nniTime: 0.0195, nniRam: 128.0, njTime: 0.0016, njRam: 13.5, nniRF: 0.0156 },
  { n: 8,  exactTime: null,   exactRam: null,    nniTime: 0.0285, nniRam: 135.0, njTime: 0.0017, njRam: 11.8, nniRF: 0.0000 },
  { n: 10, exactTime: null,   exactRam: null,    nniTime: 0.0560, nniRam: 192.0, njTime: 0.0028, njRam: 21.0, nniRF: 0.0000 },
  { n: 12, exactTime: null,   exactRam: null,    nniTime: 0.0980, nniRam: 270.0, njTime: 0.0041, njRam: 21.5, nniRF: 0.0000 },
  { n: 15, exactTime: null,   exactRam: null,    nniTime: 0.2100, nniRam: 410.0, njTime: 0.0070, njRam: 39.2, nniRF: 0.0104 },
  { n: 20, exactTime: null,   exactRam: null,    nniTime: 0.4678, nniRam: 712.5, njTime: 0.0134, njRam: 88.1, nniRF: 0.0000 },
];

// [MỤC NGOÀI TAB] Hàm tính toán thuật toán (học từ neighbor_joining.py & fitch_parsimony.py)
const isTransition = (a, b) =>
  (a === 'A' && b === 'G') || (a === 'G' && b === 'A') ||
  (a === 'C' && b === 'T') || (a === 'T' && b === 'C');

function computePairwiseDistance(s1, s2, model = 'p', jcCap = 5.0) {
  const L = Math.min(s1.length, s2.length);
  if (L === 0) return { dist: 0, saturated: false };
  let P = 0;
  let Q = 0;
  let valid = 0;
  for (let i = 0; i < L; i++) {
    const a = s1[i];
    const b = s2[i];
    if ('ATCG'.includes(a) && 'ATCG'.includes(b)) {
      valid++;
      if (a !== b) {
        if (isTransition(a, b)) P++;
        else Q++;
      }
    }
  }
  if (valid === 0) return { dist: 0, saturated: false };
  const pRatio = P / valid;
  const qRatio = Q / valid;
  const pTotal = pRatio + qRatio;

  if (model === 'p') return { dist: pTotal, saturated: false };
  if (model === 'jc69') {
    const arg = 1.0 - (4.0 / 3.0) * pTotal;
    if (arg <= 1e-9) {
      return { dist: jcCap, saturated: true };
    }
    return { dist: -0.75 * Math.log(arg), saturated: false };
  }
  if (model === 'k2p') {
    const term1 = Math.max(1 - 2 * pRatio - qRatio, 0.001);
    const term2 = Math.max(1 - 2 * qRatio, 0.001);
    return { dist: -0.5 * Math.log(term1) - 0.25 * Math.log(term2), saturated: pTotal >= 0.75 };
  }
  return { dist: pTotal, saturated: false };
}

function runNeighborJoiningSteps(taxa, model = 'p', clampNegative = false) {
  const n = taxa.length;
  let active = taxa.map((t) => ({ id: t.id, label: t.id }));
  let saturatedPairs = 0;

  let D = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i === j) return 0;
      const res = computePairwiseDistance(taxa[i].seq, taxa[j].seq, model);
      if (i < j && res.saturated) saturatedPairs++;
      return res.dist;
    })
  );

  const steps = [];
  let internalIdx = n + 1;

  while (active.length > 2) {
    const r = active.length;
    const rowSums = D.map((row) => row.reduce((a, b) => a + b, 0));
    const Q = Array.from({ length: r }, () => Array(r).fill(0));

    let minQ = Infinity;
    let minI = 0;
    let minJ = 1;

    for (let i = 0; i < r; i++) {
      for (let j = i + 1; j < r; j++) {
        const qVal = (r - 2) * D[i][j] - rowSums[i] - rowSums[j];
        Q[i][j] = qVal;
        Q[j][i] = qVal;
        if (qVal < minQ - 1e-12) {
          minQ = qVal;
          minI = i;
          minJ = j;
        }
      }
    }

    const dij = D[minI][minJ];
    let deltaI = 0.5 * dij + (rowSums[minI] - rowSums[minJ]) / (2 * (r - 2));
    let deltaJ = dij - deltaI;
    if (clampNegative) {
      deltaI = Math.max(0.0, deltaI);
      deltaJ = Math.max(0.0, deltaJ);
    }

    const newNodeName = `U${internalIdx++}`;

    steps.push({
      stepNum: steps.length + 1,
      activeLabels: active.map((a) => a.label),
      D: D.map((row) => [...row]),
      Q,
      pair: [active[minI].label, active[minJ].label],
      newNode: newNodeName,
      qMin: minQ,
      deltaI,
      deltaJ,
    });

    const nextActive = [];
    const oldIndices = [];
    for (let k = 0; k < r; k++) {
      if (k !== minI && k !== minJ) {
        nextActive.push(active[k]);
        oldIndices.push(k);
      }
    }
    nextActive.push({
      id: newNodeName,
      label: newNodeName,
    });

    const m = nextActive.length;
    const nextD = Array.from({ length: m }, () => Array(m).fill(0));
    for (let a = 0; a < m - 1; a++) {
      for (let b = a + 1; b < m - 1; b++) {
        nextD[a][b] = D[oldIndices[a]][oldIndices[b]];
        nextD[b][a] = nextD[a][b];
      }
      const kOld = oldIndices[a];
      const dUk = 0.5 * (D[minI][kOld] + D[minJ][kOld] - dij);
      nextD[a][m - 1] = dUk;
      nextD[m - 1][a] = dUk;
    }

    active = nextActive;
    D = nextD;
  }

  let finalDist = D[0][1];
  if (clampNegative) finalDist = Math.max(0.0, finalDist);

  return {
    steps,
    finalPair: active.map((a) => a.label),
    finalDist,
    saturatedPairs,
    totalPairs: (n * (n - 1)) / 2,
  };
}

function solveFitchTree(treeNode, charMap) {
  if (typeof treeNode === 'string') {
    const ch = charMap[treeNode] || 'A';
    return {
      label: treeNode,
      isLeaf: true,
      set: [ch],
      op: 'Lá',
      cost: 0,
      subtreeCost: 0,
      finalChar: ch,
      hasTie: false,
      children: [],
    };
  }

  const left = solveFitchTree(treeNode[0], charMap);
  const right = solveFitchTree(treeNode[1], charMap);

  const inter = left.set.filter((x) => right.set.includes(x));
  const isInter = inter.length > 0;
  const set = isInter ? inter : Array.from(new Set([...left.set, ...right.set]));
  const cost = isInter ? 0 : 1;

  return {
    label: `${left.label}+${right.label}`,
    isLeaf: false,
    set,
    op: isInter ? 'Giao (∩)' : 'Hợp (∪)',
    cost,
    subtreeCost: left.subtreeCost + right.subtreeCost + cost,
    finalChar: set[0],
    hasTie: set.length > 1 || left.hasTie || right.hasTie,
    children: [left, right],
  };
}

function assignDownPass(node, parentChar = null) {
  const chosen =
    parentChar && node.set.includes(parentChar) ? parentChar : node.set[0];
  const mutated = parentChar !== null && chosen !== parentChar;

  return {
    ...node,
    finalChar: chosen,
    mutatedFromParent: mutated,
    children: node.children.map((ch) => assignDownPass(ch, chosen)),
  };
}

// [MỤC NGOÀI TAB] Component chính & State
export default function BioPhylogenyApp() {
  const [activeTab, setActiveTab] = useState('visualizer');

  const [presetId, setPresetId] = useState('report5');
  const [taxa, setTaxa] = useState(PRESETS[0].seqs);
  const [algoMode, setAlgoMode] = useState('fitch');
  const [selectedSite, setSelectedSite] = useState(0);
  const [fitchStep, setFitchStep] = useState(0);
  const [fitchTopologyIdx, setFitchTopologyIdx] = useState(0);
  const [njModel, setNjModel] = useState('p');
  const [clampNegative, setClampNegative] = useState(false);
  const [njStepIdx, setNjStepIdx] = useState(0);
  const [inputWarning, setInputWarning] = useState('');
  const [showFastBox, setShowFastBox] = useState(false);
  const [rawText, setRawText] = useState(
    PRESETS[0].seqs.map((t) => `${t.id}: ${t.seq}`).join('\n')
  );

  const [modelTree, setModelTree] = useState('B');
  const [rateType, setRateType] = useState('equal');
  const [gammaA, setGammaA] = useState('0.5');
  const [ratioR, setRatioR] = useState(15);
  const [branchR, setBranchR] = useState(15);

  const [benchMetric, setBenchMetric] = useState('time');
  const [liveN, setLiveN] = useState(12);
  const [liveResult, setLiveResult] = useState(null);

  const [condLowDiv, setCondLowDiv] = useState(false);
  const [condLBA, setCondLBA] = useState(true);
  const [condHighR, setCondHighR] = useState(true);
  const [condGamma, setCondGamma] = useState(false);

  const syncTaxaAndReset = (nextTaxa) => {
    setTaxa(nextTaxa);
    setRawText(nextTaxa.map((t) => `${t.id}: ${t.seq}`).join('\n'));
    setSelectedSite(0);
    setFitchStep(0);
    setNjStepIdx(0);
  };

  const handleSelectPreset = (p) => {
    setPresetId(p.id);
    setFitchTopologyIdx(0);
    setInputWarning('');
    syncTaxaAndReset(p.seqs.map((item) => ({ ...item })));
  };

  const handleSeqEdit = (idx, rawVal) => {
    const upper = rawVal.toUpperCase();
    if (/[^ATCG]/.test(upper)) {
      setInputWarning('Chỉ nhận ký tự A, T, C, G (tối đa 16 cột).');
    } else {
      setInputWarning('');
    }
    const cleaned = upper.replace(/[^ATCG]/g, '').slice(0, 16);
    const next = taxa.map((t, i) => (i === idx ? { ...t, seq: cleaned } : t));
    syncTaxaAndReset(next);
  };

  const handleApplyRawText = () => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = [];
    let curId = null;
    let buf = [];

    for (const ln of lines) {
      if (ln.startsWith('>')) {
        if (curId) parsed.push({ id: curId, seq: buf.join('').replace(/[^ATCG]/gi, '').toUpperCase().slice(0, 16) });
        curId = ln.slice(1).trim().split(/\s+/)[0] || `T${parsed.length + 1}`;
        buf = [];
      } else if (curId) {
        buf.push(ln);
      } else {
        const sep = ln.includes(':') ? ':' : null;
        if (sep) {
          const [k, v] = ln.split(':');
          parsed.push({ id: k.trim() || `T${parsed.length + 1}`, seq: (v || '').replace(/[^ATCG]/gi, '').toUpperCase().slice(0, 16) });
        } else {
          const parts = ln.split(/\s+/);
          if (parts.length >= 2) {
            parsed.push({ id: parts[0], seq: parts.slice(1).join('').replace(/[^ATCG]/gi, '').toUpperCase().slice(0, 16) });
          }
        }
      }
    }
    if (curId) {
      parsed.push({ id: curId, seq: buf.join('').replace(/[^ATCG]/gi, '').toUpperCase().slice(0, 16) });
    }

    if (parsed.length < 3 || parsed.length > 6) {
      setInputWarning('Vui lòng nhập từ 3 đến 6 trình tự (FASTA hoặc Tên: Chuỗi).');
      return;
    }
    setInputWarning('');
    setPresetId('custom');
    setFitchTopologyIdx(0);
    syncTaxaAndReset(parsed);
    setShowFastBox(false);
  };

  const handleSelectSite = (cIdx) => {
    setSelectedSite(cIdx);
    setFitchStep(0);
  };

  const handleToggleTopology = () => {
    const maxTopos = taxa.length === 5 ? 2 : 3;
    setFitchTopologyIdx((prev) => (prev + 1) % maxTopos);
    setFitchStep(0);
  };

  const seqLen = Math.max(1, ...taxa.map((t) => t.seq.length));

  const activeTreeStruct = useMemo(() => {
    if (taxa.length === 5) {
      return fitchTopologyIdx === 0
        ? ['A', ['B', [['C', 'E'], 'D']]]
        : [['A', 'B'], ['E', ['C', 'D']]];
    }
    const ids = taxa.map((t) => t.id);
    if (taxa.length === 3) return [ids[0], [ids[1], ids[2]]];
    if (taxa.length >= 6) {
      return [[ids[0], ids[1]], [[ids[2], ids[3]], [ids[4], ids[5]]]];
    }
    if (fitchTopologyIdx === 0) return [[ids[0], ids[1]], [ids[2], ids[3]]];
    if (fitchTopologyIdx === 1) return [[ids[0], ids[2]], [ids[1], ids[3]]];
    return [[ids[0], ids[3]], [ids[1], ids[2]]];
  }, [taxa, fitchTopologyIdx]);

  const fitchAllSites = useMemo(() => {
    const res = [];
    for (let col = 0; col < seqLen; col++) {
      const charMap = {};
      taxa.forEach((t) => {
        charMap[t.id] = t.seq[col] || 'A';
      });
      const upTree = solveFitchTree(activeTreeStruct, charMap);
      const fullTree = assignDownPass(upTree, null);
      res.push(fullTree);
    }
    return res;
  }, [taxa, seqLen, activeTreeStruct]);

  const totalFitchScore = fitchAllSites.reduce((sum, t) => sum + t.subtreeCost, 0);
  const ambiguousSitesCount = fitchAllSites.filter((t) => t.hasTie).length;
  const currentFitchTree = fitchAllSites[selectedSite] || fitchAllSites[0];

  const njComputation = useMemo(
    () => runNeighborJoiningSteps(taxa, njModel, clampNegative),
    [taxa, njModel, clampNegative]
  );
  const safeNjStepIdx = Math.min(njStepIdx, Math.max(0, njComputation.steps.length - 1));
  const currentNjStep = njComputation.steps[safeNjStepIdx];

  const currentTatenoChart = useMemo(() => {
    if (rateType === 'equal') {
      return DATA_EQUAL_RATE[modelTree][ratioR];
    }
    const treeBlock = DATA_GAMMA_RATE[modelTree];
    const aBlock = treeBlock[gammaA] || treeBlock['0.5'];
    return aBlock[ratioR] || aBlock[15];
  }, [modelTree, rateType, gammaA, ratioR]);

  const handleRunLiveRace = () => {
    const bases = ['A', 'C', 'G', 'T'];
    const L = 300;
    const simTaxa = Array.from({ length: liveN }, (_, i) => ({
      id: `S${i + 1}`,
      seq: Array.from({ length: L }, () => bases[Math.floor(Math.random() * 4)]).join(''),
    }));

    const t0 = performance.now();
    runNeighborJoiningSteps(simTaxa, 'k2p', clampNegative);
    const njMs = Math.max(0.05, performance.now() - t0);

    const t1 = performance.now();
    const numEvalTrees = liveN <= 7 ? [1, 1, 1, 3, 15, 105, 945][liveN - 1] : liveN * 12;
    for (let k = 0; k < numEvalTrees; k++) {
      let tree = simTaxa[0].id;
      for (let i = 1; i < liveN; i++) tree = [tree, simTaxa[i].id];
      for (let col = 0; col < 40; col++) {
        const cm = {};
        simTaxa.forEach((t) => { cm[t.id] = t.seq[col]; });
        solveFitchTree(tree, cm);
      }
    }
    const fitchMs = Math.max(0.1, performance.now() - t1);

    setLiveResult({
      n: liveN,
      njMs: njMs.toFixed(2),
      fitchMs: fitchMs.toFixed(2),
      speedup: (fitchMs / njMs).toFixed(1),
      modeLabel: liveN <= 7 ? `Vét cạn (${numEvalTrees} cây)` : `Heuristic NNI (${numEvalTrees} bước)`,
    });
  };

  const recommendation = useMemo(() => {
    if (condLowDiv) {
      return {
        title: 'Ưu tiên Neighbor-Joining (NJD / NJK) — Tốc độ O(n³)',
        badge: 'Phân kỳ thấp (< 5%)',
        color: '#0284c7',
        detail:
          'Trên Model Tree C, cả Fitch MP và NJ đều đạt độ chính xác 97.1%–99.3%. Nên chọn NJ vì thuật toán đơn giản, cho cây duy nhất (tránh đa nghiệm của MP) và chạy cực nhanh.',
      };
    }
    if (condLBA && condGamma) {
      return {
        title: 'Bắt buộc dùng Neighbor-Joining với khoảng cách Gamma (NJG)',
        badge: 'Vùng Felsenstein + Biến thiên Gamma',
        color: '#7c3aed',
        detail:
          'Khi có nhánh dài bất đối xứng (Tree B) và hệ số Gamma nhỏ (a = 0.5), Fitch MP sụp đổ về 0% do LBA, còn NJD/NJK cũng tụt xuống 2.9%–6.7%. Chỉ có NJG giữ được 71.8%–82.4%. Lưu ý: độ dài nhánh ước lượng từ NJG có thể bị lệch nếu chọn sai tham số a.',
      };
    }
    if (condLBA || condHighR) {
      return {
        title: 'Dùng Neighbor-Joining với mô hình Kimura 2-parameter (NJK)',
        badge: 'Kháng nhiễu LBA & Thiên lệch Transition/Transversion',
        color: '#059669',
        detail:
          'Fitch MP không hiệu chỉnh đột biến lặp nên dễ bị Long-Branch Attraction khi R cao hoặc nhánh dài bất đối xứng. NJK hiệu chỉnh tỷ lệ R = s/v giúp duy trì tỷ lệ tái dựng đúng 83.6%–99.9% và ước lượng độ dài nhánh chuẩn xác nhất.',
      };
    }
    return {
      title: 'Fitch Parsimony (kết hợp NNI nếu n > 7) hoặc NJK',
      badge: 'Điều kiện lý tưởng (Tốc độ đồng đều, R thấp)',
      color: '#2563eb',
      detail:
        'Khi tốc độ thay thế đồng đều và R ≈ 0.5, Fitch MP đạt 99.4% trên Tree A và phù hợp nếu mục tiêu là suy luận trạng thái tổ tiên tại từng vị trí nucleotide. Nếu số loài n lớn, chuyển sang NJ để đảm bảo hiệu năng.',
    };
  }, [condLowDiv, condLBA, condHighR, condGamma]);

  // [MỤC NGOÀI TAB] Styles
  const styles = {
    page: {
      minHeight: '100vh',
      backgroundColor: '#f1f5f9',
      color: '#0f172a',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '20px 16px 44px',
    },
    container: {
      maxWidth: '1320px',
      margin: '0 auto',
    },
    header: {
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#f8fafc',
      borderRadius: '14px',
      padding: '20px 24px',
      marginBottom: '16px',
      boxShadow: '0 8px 20px -5px rgba(15, 23, 42, 0.14)',
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '12px',
    },
    navBar: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '8px',
      backgroundColor: '#e2e8f0',
      padding: '6px',
      borderRadius: '12px',
      marginBottom: '18px',
    },
    navBtn: (active) => ({
      flex: '1 1 200px',
      padding: '10px 14px',
      borderRadius: '9px',
      border: 'none',
      fontWeight: 600,
      fontSize: '14px',
      cursor: 'pointer',
      transition: 'all 0.15s ease',
      backgroundColor: active ? '#ffffff' : 'transparent',
      color: active ? '#0f172a' : '#475569',
      boxShadow: active ? '0 2px 6px rgba(15,23,22,0.08)' : 'none',
    }),
    card: {
      backgroundColor: '#ffffff',
      borderRadius: '14px',
      padding: '18px 20px',
      border: '1px solid #e2e8f0',
      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
    },
    darkCard: {
      backgroundColor: '#0f172a',
      color: '#f8fafc',
      borderRadius: '14px',
      padding: '22px 24px',
      boxShadow: '0 10px 25px rgba(15, 23, 42, 0.16)',
    },
    pillBtn: (active, color = '#2563eb') => ({
      padding: '6px 13px',
      borderRadius: '999px',
      border: active ? `1.5px solid ${color}` : '1px solid #cbd5e1',
      backgroundColor: active ? color : '#ffffff',
      color: active ? '#ffffff' : '#334155',
      fontSize: '12.5px',
      fontWeight: 600,
      cursor: 'pointer',
    }),
  };

  // [MỤC NGOÀI TAB] Hàm vẽ SVG cây Fitch cho Tab 1
  const renderFitchSVG = () => {
    const tree = currentFitchTree;
    let leafCounter = 0;
    const totalLeaves = taxa.length;
    const svgHeight = Math.max(460, totalLeaves * 105);
    const leafAreaHeight = svgHeight - 110;
    const leafX = 965;
    const stepX = 215;

    function computeDepth(node) {
      if (node.isLeaf) return 0;
      return 1 + Math.max(...node.children.map(computeDepth));
    }

    function layout(node, currentDepthFromRoot = 0) {
      if (node.isLeaf) {
        const y = 55 + (leafCounter * leafAreaHeight) / Math.max(1, totalLeaves - 1);
        leafCounter++;
        return { ...node, x: leafX, y, depthFromRoot: currentDepthFromRoot };
      }
      const leftL = layout(node.children[0], currentDepthFromRoot + 1);
      const rightL = layout(node.children[1], currentDepthFromRoot + 1);
      const childDepth = computeDepth(node);
      const x = leafX - childDepth * stepX;
      const y = (leftL.y + rightL.y) / 2;
      return {
        ...node,
        x,
        y,
        depthFromRoot: currentDepthFromRoot,
        children: [leftL, rightL],
      };
    }

    const laidOut = layout(tree, 0);

    const edges = [];
    const nodes = [];
    function collect(n, isRoot = true) {
      nodes.push({ ...n, isRoot });
      n.children.forEach((ch) => {
        edges.push({ from: n, to: ch });
        collect(ch, false);
      });
    }
    collect(laidOut, true);

    return (
      <svg
        viewBox={`0 0 1140 ${svgHeight}`}
        style={{
          width: '100%',
          minHeight: '460px',
          maxHeight: '680px',
          height: 'auto',
          backgroundColor: '#1e293b',
          borderRadius: '12px',
          display: 'block',
        }}
      >
        {edges.map((e, idx) => {
          const showMutation = fitchStep >= 4 && e.to.mutatedFromParent;
          const strokeColor = showMutation ? '#f43f5e' : fitchStep >= 1 ? '#38bdf8' : '#475569';
          const elbowX = e.from.x;
          const horizMidX = elbowX + (e.to.x - elbowX) * 0.52;
          const labelY = e.to.y < e.from.y ? e.to.y - 20 : e.to.y + 24;

          return (
            <g key={idx}>
              <path
                d={`M ${e.from.x} ${e.from.y} L ${elbowX} ${e.to.y} L ${e.to.x} ${e.to.y}`}
                fill="none"
                stroke={strokeColor}
                strokeWidth={showMutation ? 3.5 : 2.8}
              />
              {showMutation && (
                <g transform={`translate(${horizMidX}, ${labelY})`}>
                  <rect
                    x="-42"
                    y="-12"
                    width="84"
                    height="24"
                    rx="6"
                    fill="#be123c"
                    stroke="#fda4af"
                    strokeWidth="1.2"
                  />
                  <text
                    x="0"
                    y="4.5"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontWeight="bold"
                  >
                    {e.from.finalChar} → {e.to.finalChar}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {nodes.map((n, idx) => {
          if (n.isLeaf) {
            return (
              <g key={idx} transform={`translate(${n.x}, ${n.y})`}>
                <rect
                  x="0"
                  y="-22"
                  width="126"
                  height="44"
                  rx="10"
                  fill="#0f172a"
                  stroke="#94a3b8"
                  strokeWidth="2"
                />
                <text x="30" y="5" textAnchor="middle" fill="#cbd5e1" fontSize="14" fontWeight="bold">
                  {n.label}:
                </text>
                <text x="86" y="6" textAnchor="middle" fill="#38bdf8" fontSize="18" fontWeight="bold">
                  {n.finalChar}
                </text>
              </g>
            );
          }

          const visibleUp = (n.isRoot && fitchStep >= 2) || (!n.isRoot && fitchStep >= 1);
          const visibleDown = (n.isRoot && fitchStep >= 3) || (!n.isRoot && fitchStep >= 4);

          return (
            <g key={idx} transform={`translate(${n.x}, ${n.y})`}>
              <rect
                x="-70"
                y="-28"
                width="140"
                height="56"
                rx="11"
                fill={visibleDown ? '#0369a1' : visibleUp ? '#334155' : '#0f172a'}
                stroke={n.cost > 0 && visibleUp ? '#fbbf24' : '#38bdf8'}
                strokeWidth="2.5"
              />
              <text x="0" y="-7" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="bold">
                {n.isRoot ? 'GỐC' : n.op} {visibleUp && n.cost > 0 ? '(+1)' : ''}
              </text>
              <text x="0" y="15" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="bold">
                {!visibleUp
                  ? '?'
                  : visibleDown
                  ? `Chốt: ${n.finalChar}`
                  : `{${n.set.join(',')}}`}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  // [MỤC NGOÀI TAB] Khung ngoài: Header & Thanh chọn 4 Tab
  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.header}>
          <div>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1.2px', color: '#38bdf8', fontWeight: 700 }}>
              VNU-HUS • Nhập môn Tin sinh học (2026–2027)
            </div>
            <h1 style={{ margin: '4px 0 2px', fontSize: '22px', fontWeight: 800 }}>
              So sánh Fitch Parsimony & Neighbor-Joining trong Tái dựng Cây Phát sinh Chủng loại
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ backgroundColor: '#1e293b', border: '1px solid #334155', padding: '5px 11px', borderRadius: '8px', fontSize: '12px' }}>
              Fitch MP: <strong>O(n·L)</strong>
            </span>
            <span style={{ backgroundColor: '#1e293b', border: '1px solid #334155', padding: '5px 11px', borderRadius: '8px', fontSize: '12px' }}>
              NJ: <strong>O(n³)</strong>
            </span>
          </div>
        </div>

        <div style={styles.navBar}>
          <button style={styles.navBtn(activeTab === 'visualizer')} onClick={() => setActiveTab('visualizer')}>
            1. Mô phỏng Fitch & Neighbor-Joining
          </button>
          <button style={styles.navBtn(activeTab === 'tateno')} onClick={() => setActiveTab('tateno')}>
            2. Thí nghiệm Tateno (1994) & LBA
          </button>
          <button style={styles.navBtn(activeTab === 'benchmark')} onClick={() => setActiveTab('benchmark')}>
            3. Hiệu năng & Mở rộng số loài (n)
          </button>
          <button style={styles.navBtn(activeTab === 'guide')} onClick={() => setActiveTab('guide')}>
            4. Kết luận & Chọn phương pháp
          </button>
        </div>

        {/* ==================== TAB 1 ==================== */}
        {activeTab === 'visualizer' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={styles.card}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569' }}>MẪU NHANH:</span>
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      style={styles.pillBtn(presetId === p.id, '#0f172a')}
                      onClick={() => handleSelectPreset(p)}
                    >
                      {p.name}
                    </button>
                  ))}
                  <button
                    style={styles.pillBtn(showFastBox, '#475569')}
                    onClick={() => setShowFastBox((v) => !v)}
                  >
                    {showFastBox ? 'Đóng FASTA' : 'Nhập FASTA / Chuỗi'}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    style={styles.pillBtn(algoMode === 'fitch', '#2563eb')}
                    onClick={() => { setAlgoMode('fitch'); setFitchStep(0); }}
                  >
                    Fitch Parsimony
                  </button>
                  <button
                    style={styles.pillBtn(algoMode === 'nj', '#059669')}
                    onClick={() => { setAlgoMode('nj'); setNjStepIdx(0); }}
                  >
                    Neighbor-Joining
                  </button>
                </div>
              </div>

              {showFastBox && (
                <div style={{ marginBottom: '12px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Dán chuỗi dạng FASTA (&gt;A) hoặc Tên: Chuỗi (3–6 loài, tối đa 16 nt):
                  </div>
                  <textarea
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    rows={4}
                    style={{ width: '100%', fontFamily: 'monospace', fontSize: '12.5px', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', marginBottom: '8px' }}
                  />
                  <button
                    onClick={handleApplyRawText}
                    style={{ padding: '6px 14px', borderRadius: '7px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Nạp chuỗi vào mô phỏng
                  </button>
                </div>
              )}

              {inputWarning && (
                <div style={{ backgroundColor: '#fef2f2', color: '#b91c1c', padding: '6px 12px', borderRadius: '8px', fontSize: '12.5px', marginBottom: '10px', border: '1px solid #fecaca' }}>
                  {inputWarning}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', marginBottom: '12px' }}>
                {taxa.map((item, idx) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#f8fafc', padding: '6px 10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontWeight: 700, color: '#2563eb', fontSize: '13.5px', minWidth: '22px' }}>
                      {item.id}
                    </span>
                    <input
                      type="text"
                      value={item.seq}
                      onChange={(e) => handleSeqEdit(idx, e.target.value)}
                      style={{
                        width: '100%',
                        padding: '5px 8px',
                        fontFamily: 'monospace',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        letterSpacing: '2px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                      }}
                    />
                  </div>
                ))}
              </div>

              {algoMode === 'fitch' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginRight: '4px' }}>CỘT:</span>
                    {fitchAllSites.map((siteTree, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handleSelectSite(cIdx)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '8px',
                          border: selectedSite === cIdx ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: selectedSite === cIdx ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          lineHeight: 1.2,
                        }}
                      >
                        <div style={{ fontSize: '10.5px', color: '#64748b' }}>#{cIdx + 1}</div>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '12px' }}>
                          {taxa.map((t) => t.seq[cIdx] || '-').join('')}
                        </div>
                        <div style={{ fontSize: '10.5px', fontWeight: 700, color: siteTree.subtreeCost > 0 ? '#dc2626' : '#16a34a' }}>
                          +{siteTree.subtreeCost}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div style={{ backgroundColor: '#0f172a', color: '#fff', padding: '8px 14px', borderRadius: '10px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ color: '#94a3b8' }}>Tổng điểm: </span>
                      <strong style={{ fontSize: '18px', color: '#38bdf8' }}>{totalFitchScore}</strong>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#fbbf24' }}>
                      Cột đa nghiệm tổ tiên: <strong>{ambiguousSitesCount}/{seqLen}</strong>
                    </div>
                    <span style={{ fontSize: '11.5px', color: '#cbd5e1' }}>
                      {taxa.length === 5
                        ? fitchTopologyIdx === 0
                          ? '(A, (B, ((C,E), D)))'
                          : '((A,B), (E, (C,D)))'
                        : `Cây #${fitchTopologyIdx + 1}`}
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>KHOẢNG CÁCH:</span>
                    {[
                      { id: 'p', label: 'p-distance' },
                      { id: 'jc69', label: 'JC69' },
                      { id: 'k2p', label: 'K2P' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        style={styles.pillBtn(njModel === m.id, '#059669')}
                        onClick={() => { setNjModel(m.id); setNjStepIdx(0); }}
                      >
                        {m.label}
                      </button>
                    ))}
                    <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#334155', marginLeft: '6px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={clampNegative}
                        onChange={(e) => { setClampNegative(e.target.checked); setNjStepIdx(0); }}
                      />
                      Chặn nhánh âm ≥ 0
                    </label>
                  </div>
                  <div style={{ fontSize: '12.5px', color: njComputation.saturatedPairs > 0 ? '#b45309' : '#065f46', fontWeight: 600 }}>
                    {njModel === 'jc69'
                      ? `Cặp bão hòa (p ≥ 0.75, trần 5.0): ${njComputation.saturatedPairs}/${njComputation.totalPairs}`
                      : taxa.length === 5
                      ? 'NJ khớp Biopython (RF = 0.0), tránh LBA ở cặp (C, E).'
                      : 'Gom cụm theo Q(i, j) nhỏ nhất.'}
                  </div>
                </div>
              )}
            </div>

            <div style={styles.darkCard}>
              {algoMode === 'fitch' ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <h3 style={{ margin: 0, fontSize: '17px', color: '#38bdf8' }}>
                      Fitch Parsimony — Cột #{selectedSite + 1} ({taxa.map((t) => t.seq[selectedSite] || '-').join('')})
                    </h3>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        onClick={handleToggleTopology}
                        style={{ padding: '7px 12px', borderRadius: '7px', border: '1px solid #475569', backgroundColor: '#1e293b', color: '#fbbf24', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Đổi cây ({fitchTopologyIdx === 0 ? 'Tối ưu' : 'Đối chứng'})
                      </button>
                      <button
                        onClick={() => setFitchStep(0)}
                        style={{ padding: '7px 12px', borderRadius: '7px', border: 'none', backgroundColor: '#334155', color: '#fff', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Đặt lại (Bước 0)
                      </button>
                      <button
                        onClick={() => setFitchStep((s) => Math.min(4, s + 1))}
                        disabled={fitchStep >= 4}
                        style={{ padding: '7px 14px', borderRadius: '7px', border: 'none', backgroundColor: fitchStep >= 4 ? '#475569' : '#2563eb', color: '#fff', fontSize: '12.5px', fontWeight: 700, cursor: fitchStep >= 4 ? 'not-allowed' : 'pointer' }}
                      >
                        Bước tiếp ({fitchStep}/4) →
                      </button>
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#1e293b', padding: '11px 15px', borderRadius: '8px', borderLeft: '4px solid #38bdf8', fontSize: '13.5px', marginBottom: '14px', color: '#e2e8f0' }}>
                    {[
                      'Bước 0: Khởi tạo tập trạng thái đơn phần tử {c(v)} tại các nút lá.',
                      'Bước 1 (Up-pass nút trong): Tính S(l) ∩ S(r); nếu rỗng thì lấy S(l) ∪ S(r) và cộng +1 điểm tiết kiệm.',
                      'Bước 2 (Up-pass nút gốc): Hoàn tất tính tập trạng thái ứng viên tại gốc cây.',
                      'Bước 3 (Down-pass gốc): Chọn ký tự tổ tiên c(root) ∈ S(root).',
                      'Bước 4 (Down-pass hoàn tất): Kế thừa ký tự tổ tiên xuống các nhánh; nhãn đỏ thể hiện đột biến trên nhánh.',
                    ][fitchStep]}
                  </div>

                  {renderFitchSVG()}
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <h3 style={{ margin: 0, fontSize: '17px', color: '#34d399' }}>
                      Neighbor-Joining — Vòng lặp {safeNjStepIdx + 1} / {njComputation.steps.length}
                    </h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => setNjStepIdx(0)}
                        style={{ padding: '7px 12px', borderRadius: '7px', border: 'none', backgroundColor: '#334155', color: '#fff', fontSize: '12px', cursor: 'pointer' }}
                      >
                        Đặt lại
                      </button>
                      <button
                        onClick={() => setNjStepIdx((s) => Math.max(0, s - 1))}
                        disabled={safeNjStepIdx === 0}
                        style={{ padding: '7px 12px', borderRadius: '7px', border: 'none', backgroundColor: '#334155', color: '#fff', fontSize: '12px', cursor: 'pointer' }}
                      >
                        ← Trước
                      </button>
                      <button
                        onClick={() => setNjStepIdx((s) => Math.min(njComputation.steps.length - 1, s + 1))}
                        disabled={safeNjStepIdx >= njComputation.steps.length - 1}
                        style={{ padding: '7px 14px', borderRadius: '7px', border: 'none', backgroundColor: '#059669', color: '#fff', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Gom cụm tiếp →
                      </button>
                    </div>
                  </div>

                  {currentNjStep && (
                    <div>
                      <div style={{ backgroundColor: '#1e293b', padding: '12px 15px', borderRadius: '8px', borderLeft: '4px solid #34d399', fontSize: '13.5px', marginBottom: '14px' }}>
                        Gộp cặp <strong>({currentNjStep.pair[0]}, {currentNjStep.pair[1]}) → {currentNjStep.newNode}</strong> với{' '}
                        <span style={{ color: '#fbbf24', fontWeight: 700 }}>Q_min = {currentNjStep.qMin.toFixed(4)}</span>.
                        Độ dài nhánh: δ({currentNjStep.pair[0]}, {currentNjStep.newNode}) = <strong>{currentNjStep.deltaI.toFixed(4)}</strong>,{' '}
                        δ({currentNjStep.pair[1]}, {currentNjStep.newNode}) = <strong>{currentNjStep.deltaJ.toFixed(4)}</strong>.
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
                        <div style={{ backgroundColor: '#1e293b', padding: '14px', borderRadius: '10px', overflowX: 'auto' }}>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#94a3b8', marginBottom: '8px' }}>
                            Ma trận khoảng cách D ({njModel.toUpperCase()})
                          </div>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', fontFamily: 'monospace' }}>
                            <thead>
                              <tr>
                                <th style={{ padding: '6px', textAlign: 'left', color: '#64748b' }}></th>
                                {currentNjStep.activeLabels.map((lbl) => (
                                  <th key={lbl} style={{ padding: '6px', color: '#38bdf8' }}>{lbl}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {currentNjStep.D.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  <td style={{ padding: '6px', fontWeight: 700, color: '#38bdf8' }}>{currentNjStep.activeLabels[rIdx]}</td>
                                  {row.map((val, cIdx) => (
                                    <td key={cIdx} style={{ padding: '6px', textAlign: 'center', color: rIdx === cIdx ? '#475569' : '#e2e8f0' }}>
                                      {val.toFixed(3)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div style={{ backgroundColor: '#1e293b', padding: '14px', borderRadius: '10px', overflowX: 'auto' }}>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#94a3b8', marginBottom: '8px' }}>
                            Ma trận tiêu chuẩn Q(i, j)
                          </div>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', fontFamily: 'monospace' }}>
                            <thead>
                              <tr>
                                <th style={{ padding: '6px', textAlign: 'left', color: '#64748b' }}></th>
                                {currentNjStep.activeLabels.map((lbl) => (
                                  <th key={lbl} style={{ padding: '6px', color: '#34d399' }}>{lbl}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {currentNjStep.Q.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  <td style={{ padding: '6px', fontWeight: 700, color: '#34d399' }}>{currentNjStep.activeLabels[rIdx]}</td>
                                  {row.map((val, cIdx) => {
                                    const isMin = rIdx !== cIdx && Math.abs(val - currentNjStep.qMin) < 1e-6;
                                    return (
                                      <td
                                        key={cIdx}
                                        style={{
                                          padding: '6px',
                                          textAlign: 'center',
                                          backgroundColor: isMin ? '#065f46' : 'transparent',
                                          color: isMin ? '#fbbf24' : rIdx === cIdx ? '#475569' : '#e2e8f0',
                                          fontWeight: isMin ? 800 : 400,
                                          borderRadius: '4px',
                                        }}
                                      >
                                        {rIdx === cIdx ? '—' : val.toFixed(3)}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div style={{ marginTop: '14px', padding: '10px 14px', backgroundColor: '#1e293b', borderRadius: '8px', fontSize: '12.5px', color: '#cbd5e1' }}>
                        Cặp cuối cùng còn lại: <strong>{njComputation.finalPair.join(' — ')}</strong> (khoảng cách: {njComputation.finalDist.toFixed(4)}).
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2 ==================== */}
        {activeTab === 'tateno' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '22px' }}>
            <div style={styles.card}>
              <h3 style={{ margin: '0 0 6px', fontSize: '18px' }}>
                Tỷ lệ tái dựng đúng cấu trúc P(%) — L = 1.000 nt, 1.000 lần lặp
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
                Thay đổi cây mô hình, tỷ lệ R và phân bố tốc độ để quan sát hiện tượng Long-Branch Attraction (LBA).
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px', backgroundColor: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    1. Cây mô hình 4 loài ((1,2),(3,4)):
                  </span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'A', label: 'Tree A (0.05 / 0.25)' },
                      { id: 'B', label: 'Tree B — Vùng Felsenstein (0.05 / 0.50)' },
                      { id: 'C', label: 'Tree C — Phân kỳ thấp (0.005 / 0.025)' },
                    ].map((t) => (
                      <button key={t.id} style={styles.pillBtn(modelTree === t.id, '#0f172a')} onClick={() => setModelTree(t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>
                      2. Biến thiên tốc độ theo vị trí:
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button style={styles.pillBtn(rateType === 'equal', '#2563eb')} onClick={() => setRateType('equal')}>
                        Đồng đều (Equal Rate)
                      </button>
                      <button style={styles.pillBtn(rateType === 'gamma', '#7c3aed')} onClick={() => setRateType('gamma')}>
                        Phân bố Gamma
                      </button>
                    </div>
                  </div>

                  {rateType === 'gamma' && (
                    <div>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>
                        Tham số hình dạng a:
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {['0.5', '1.0', '2.0'].map((aVal) => (
                          <button
                            key={aVal}
                            style={styles.pillBtn(gammaA === aVal, '#7c3aed')}
                            onClick={() => setGammaA(aVal)}
                          >
                            a = {aVal}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>
                      3. Tỷ lệ R = s/v:
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {[0.5, 9, 15].map((rVal) => (
                        <button
                          key={rVal}
                          style={styles.pillBtn(ratioR === rVal, '#059669')}
                          onClick={() => setRatioR(rVal)}
                        >
                          R = {rVal}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <svg viewBox="0 0 540 270" style={{ width: '100%', height: 'auto' }}>
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = 220 - (tick * 180) / 100;
                  return (
                    <g key={tick}>
                      <line x1="48" y1={y} x2="520" y2={y} stroke="#e2e8f0" strokeDasharray={tick === 0 ? '0' : '4,4'} />
                      <text x="40" y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {Object.entries(currentTatenoChart).map(([method, val], idx) => {
                  const barW = 46;
                  const gap = 28;
                  const x = 68 + idx * (barW + gap);
                  const h = (val * 180) / 100;
                  const y = 220 - h;
                  const color =
                    method === 'MP' ? '#ef4444' :
                    method === 'NJD' ? '#f59e0b' :
                    method === 'NJK' ? '#10b981' : '#3b82f6';

                  return (
                    <g key={method}>
                      <rect x={x} y={y} width={barW} height={Math.max(2, h)} rx="6" fill={color} />
                      <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0f172a">
                        {val.toFixed(1)}%
                      </text>
                      <text x={x + barW / 2} y="242" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#334155">
                        {method}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div style={{ marginTop: '10px', padding: '12px', backgroundColor: modelTree === 'B' ? '#fef2f2' : '#f0f9ff', borderRadius: '8px', fontSize: '13px', color: modelTree === 'B' ? '#991b1b' : '#075985' }}>
                {modelTree === 'B'
                  ? `Cảnh báo vùng Felsenstein (Tree B): Hai nhánh dài b2 = b4 = 0.50 tích lũy nhiều đột biến song song khiến MP sụp đổ chỉ còn ${currentTatenoChart.MP}% (LBA kéo loài 2 và 4 lại gần nhau).`
                  : modelTree === 'A'
                  ? `Trên Tree A: Khi R tăng lên ${ratioR}, MP giảm còn ${currentTatenoChart.MP}% do đột biến transition lặp, trong khi NJK và NJG giữ mức cao.`
                  : 'Trên Tree C (phân kỳ ≤ 5%): Tất cả các phương pháp đều đạt 90.7%–99.3%, không có sự khác biệt đáng kể.'}
              </div>
            </div>

            <div style={styles.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <h3 style={{ margin: 0, fontSize: '18px' }}>
                  Ước lượng độ dài nhánh b₂ (×10⁻²) trên Tree A
                </h3>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[0.5, 15].map((r) => (
                    <button key={r} style={styles.pillBtn(branchR === r, '#0f172a')} onClick={() => setBranchR(r)}>
                      R = {r}
                    </button>
                  ))}
                </div>
              </div>
              <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
                Giá trị thực của nhánh dài b₂ = 25.0 (đường nét đứt đỏ). Cho thấy sự tách biệt giữa dựng đúng cấu trúc và ước lượng đúng độ dài nhánh.
              </p>

              <svg viewBox="0 0 540 270" style={{ width: '100%', height: 'auto' }}>
                {[0, 20, 40, 60, 80].map((tick) => {
                  const y = 220 - (tick * 180) / 80;
                  return (
                    <g key={tick}>
                      <line x1="48" y1={y} x2="520" y2={y} stroke="#e2e8f0" />
                      <text x="40" y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {(() => {
                  const trueY = 220 - (25.0 * 180) / 80;
                  return (
                    <g>
                      <line x1="48" y1={trueY} x2="520" y2={trueY} stroke="#dc2626" strokeWidth="2" strokeDasharray="6,4" />
                      <text x="516" y={trueY - 6} textAnchor="end" fontSize="11" fontWeight="bold" fill="#dc2626">
                        Giá trị thực b₂ = 25.0
                      </text>
                    </g>
                  );
                })()}

                {['MP', 'NJD', 'NJK', 'NJG(0.5)', 'NJG(1)', 'NJG(2)'].map((m, idx) => {
                  const val = BRANCH_LENGTH_A[branchR].b2[m];
                  const barW = 46;
                  const gap = 28;
                  const x = 68 + idx * (barW + gap);
                  const h = (val * 180) / 80;
                  const y = 220 - h;
                  const color = m === 'NJK' ? '#10b981' : m === 'MP' ? '#ef4444' : m.startsWith('NJG') ? '#6366f1' : '#f59e0b';

                  return (
                    <g key={m}>
                      <rect x={x} y={y} width={barW} height={h} rx="6" fill={color} />
                      <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0f172a">
                        {val.toFixed(2)}
                      </text>
                      <text x={x + barW / 2} y="242" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#334155">
                        {m}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div style={{ marginTop: '12px', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'center' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', color: '#334155' }}>
                      <th style={{ padding: '8px', textAlign: 'left' }}>Nhánh (Thực)</th>
                      <th>MP</th>
                      <th>NJD</th>
                      <th>NJK</th>
                      <th>NJG(0.5)</th>
                      <th>NJG(1)</th>
                      <th>NJG(2)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {['b1', 'b2', 'b5'].map((bKey) => {
                      const row = BRANCH_LENGTH_A[branchR][bKey];
                      return (
                        <tr key={bKey} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '7px 8px', textAlign: 'left', fontWeight: 700 }}>
                            {bKey} ({row.trueVal.toFixed(1)})
                          </td>
                          <td>{row.MP.toFixed(2)}</td>
                          <td>{row.NJD.toFixed(2)}</td>
                          <td style={{ fontWeight: 700, color: '#059669' }}>{row.NJK.toFixed(2)}</td>
                          <td style={{ fontWeight: 700, color: row['NJG(0.5)'] < 0 ? '#dc2626' : '#4f46e5' }}>
                            {row['NJG(0.5)'].toFixed(2)}
                          </td>
                          <td>{row['NJG(1)'].toFixed(2)}</td>
                          <td>{row['NJG(2)'].toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3 ==================== */}
        {activeTab === 'benchmark' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '22px' }}>
            <div style={styles.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '18px' }}>
                  Khảo sát mở rộng n = 4 → 20 (L = 300, μ = 0.08)
                </h3>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { id: 'time', label: 'Thời gian (s)' },
                    { id: 'ram', label: 'RAM đỉnh (KB)' },
                    { id: 'nrf', label: 'Sai số nRF' },
                  ].map((m) => (
                    <button key={m.id} style={styles.pillBtn(benchMetric === m.id, '#2563eb')} onClick={() => setBenchMetric(m.id)}>
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#64748b' }}>
                So sánh trực tiếp Fitch Exact (dừng tại n = 7 do (2n−5)!! = 945 cây), Fitch Heuristic (NNI) và Neighbor-Joining.
              </p>

              {(() => {
                const maxVal =
                  benchMetric === 'time' ? 0.50 :
                  benchMetric === 'ram' ? 11000 : 0.020;

                const getCoords = (getter) =>
                  SCALABILITY_DATA
                    .map((d, idx) => {
                      const v = getter(d);
                      if (v === null || v === undefined) return null;
                      const x = 60 + (idx * 440) / (SCALABILITY_DATA.length - 1);
                      const y = 220 - (v * 180) / maxVal;
                      return { x, y, val: v, n: d.n };
                    })
                    .filter(Boolean);

                const exactPts = benchMetric !== 'nrf' ? getCoords((d) => (benchMetric === 'time' ? d.exactTime : d.exactRam)) : [];
                const nniPts = getCoords((d) => (benchMetric === 'time' ? d.nniTime : benchMetric === 'ram' ? d.nniRam : d.nniRF));
                const njPts = getCoords((d) => (benchMetric === 'time' ? d.njTime : benchMetric === 'ram' ? d.njRam : 0));

                const toPath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

                return (
                  <svg viewBox="0 0 540 270" style={{ width: '100%', height: 'auto' }}>
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                      const val = maxVal * ratio;
                      const y = 220 - ratio * 180;
                      return (
                        <g key={idx}>
                          <line x1="60" y1={y} x2="510" y2={y} stroke="#e2e8f0" />
                          <text x="52" y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                            {benchMetric === 'ram' ? Math.round(val) : val.toFixed(3)}
                          </text>
                        </g>
                      );
                    })}

                    {SCALABILITY_DATA.map((d, idx) => {
                      const x = 60 + (idx * 440) / (SCALABILITY_DATA.length - 1);
                      return (
                        <text key={d.n} x={x} y="242" textAnchor="middle" fontSize="11" fill="#334155" fontWeight="bold">
                          {d.n}
                        </text>
                      );
                    })}

                    {exactPts.length > 0 && (
                      <>
                        <path d={toPath(exactPts)} fill="none" stroke="#2563eb" strokeWidth="3" />
                        {exactPts.map((p) => <circle key={p.n} cx={p.x} cy={p.y} r="4.5" fill="#2563eb" />)}
                      </>
                    )}
                    <path d={toPath(nniPts)} fill="none" stroke="#f97316" strokeWidth="3" strokeDasharray="6,4" />
                    {nniPts.map((p) => <circle key={p.n} cx={p.x} cy={p.y} r="4.5" fill="#f97316" />)}

                    <path d={toPath(njPts)} fill="none" stroke="#10b981" strokeWidth="3" />
                    {njPts.map((p) => <circle key={p.n} cx={p.x} cy={p.y} r="4.5" fill="#10b981" />)}
                  </svg>
                );
              })()}

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '12px', marginTop: '6px' }}>
                {benchMetric !== 'nrf' && (
                  <span style={{ color: '#2563eb', fontWeight: 700 }}>● Fitch Exact (n ≤ 7)</span>
                )}
                <span style={{ color: '#f97316', fontWeight: 700 }}>● Fitch NNI (Heuristic)</span>
                <span style={{ color: '#10b981', fontWeight: 700 }}>● Neighbor-Joining (JC69/K2P)</span>
              </div>

              <div style={{ marginTop: '14px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                Tại <strong>n = 20 loài</strong>: Fitch NNI mất <strong>0.4678 s</strong> và <strong>712.5 KB RAM</strong>, trong khi NJ chỉ mất{' '}
                <strong>0.0134 s</strong> (nhanh hơn <strong>35×</strong>) và <strong>88.1 KB RAM</strong> (tiết kiệm <strong>8×</strong> bộ nhớ) với sai số nRF = 0.0000.
              </div>
            </div>

            <div style={styles.darkCard}>
              <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: '#38bdf8' }}>
                Chạy đua trực tiếp trên trình duyệt (Live Benchmark)
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#94a3b8' }}>
                Sinh ngẫu nhiên bộ dữ liệu n loài (L = 300 nt) và đo thời gian thực thi thật bằng JavaScript ngay lúc thuyết trình.
              </p>

              <div style={{ backgroundColor: '#1e293b', padding: '16px', borderRadius: '10px', marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
                  <span>Số lượng loài (n):</span>
                  <strong style={{ color: '#38bdf8', fontSize: '16px' }}>{liveN} loài</strong>
                </div>
                <input
                  type="range"
                  min={4}
                  max={28}
                  value={liveN}
                  onChange={(e) => setLiveN(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                  <span>4 loài (Vét cạn 3 cây)</span>
                  <span>7 loài (945 cây)</span>
                  <span>28 loài (Heuristic NNI vs NJ)</span>
                </div>

                <button
                  onClick={handleRunLiveRace}
                  style={{
                    marginTop: '16px',
                    width: '100%',
                    padding: '11px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  Chạy đo tốc độ thực tế (n = {liveN})
                </button>
              </div>

              {liveResult ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ backgroundColor: '#1e293b', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>Neighbor-Joining (O(n³))</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#34d399', margin: '4px 0' }}>
                      {liveResult.njMs} ms
                    </div>
                    <div style={{ fontSize: '12px', color: '#cbd5e1' }}>Gom cụm đa thức duy nhất</div>
                  </div>
                  <div style={{ backgroundColor: '#1e293b', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>Fitch Parsimony</div>
                    <div style={{ fontSize: '24px', fontWeight: 800, color: '#fbbf24', margin: '4px 0' }}>
                      {liveResult.fitchMs} ms
                    </div>
                    <div style={{ fontSize: '12px', color: '#cbd5e1' }}>{liveResult.modeLabel}</div>
                  </div>
                  <div style={{ gridColumn: '1 / -1', backgroundColor: '#064e3b', padding: '12px 14px', borderRadius: '8px', fontSize: '13px', color: '#a7f3d0' }}>
                    Với <strong>n = {liveResult.n} loài</strong>, Neighbor-Joining nhanh gấp <strong>{liveResult.speedup}×</strong> so với duyệt tìm cây Parsimony.
                  </div>
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', border: '1px dashed #334155', borderRadius: '10px', fontSize: '13px' }}>
                  Kéo thanh trượt chọn số loài n và bấm nút chạy để xem chênh lệch tốc độ thực tế.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 4 ==================== */}
        {activeTab === 'guide' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '22px' }}>
            <div style={styles.card}>
              <h3 style={{ margin: '0 0 8px', fontSize: '18px' }}>
                Công cụ chọn thuật toán theo đặc điểm dữ liệu
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
                Tích chọn các điều kiện sinh học của tập trình tự đầu vào để xem khuyến nghị rút ra từ Chương 3:
              </p>

              {[
                { state: condLowDiv, setter: setCondLowDiv, label: 'Mức phân kỳ trình tự nhỏ (≤ 5%, tương tự Model Tree C)' },
                { state: condLBA, setter: setCondLBA, label: 'Tồn tại nhánh dài bất đối xứng (nguy cơ Long-Branch Attraction — Tree B)' },
                { state: condHighR, setter: setCondHighR, label: 'Tỷ lệ transition / transversion cao (R = 9 hoặc R = 15)' },
                { state: condGamma, setter: setCondGamma, label: 'Tốc độ thay thế biến thiên mạnh giữa các vị trí (Gamma a nhỏ, a = 0.5)' },
              ].map((item, idx) => (
                <label
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    marginBottom: '10px',
                    cursor: 'pointer',
                    backgroundColor: item.state ? '#f8fafc' : '#ffffff',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={item.state}
                    onChange={(e) => item.setter(e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span style={{ fontSize: '14px', fontWeight: 500 }}>{item.label}</span>
                </label>
              ))}
            </div>

            <div style={styles.card}>
              <div style={{ display: 'inline-block', padding: '5px 12px', borderRadius: '999px', backgroundColor: recommendation.color, color: '#fff', fontSize: '12px', fontWeight: 700, marginBottom: '12px' }}>
                {recommendation.badge}
              </div>
              <h3 style={{ margin: '0 0 10px', fontSize: '20px', color: '#0f172a' }}>
                {recommendation.title}
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: '14px', lineHeight: 1.6, color: '#334155' }}>
                {recommendation.detail}
              </p>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                  4 kết luận cốt lõi từ báo cáo của nhóm:
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
                  <li><strong>Phân kỳ nhỏ (&lt; 5%):</strong> Fitch MP và NJ đạt 97.1%–99.3%; ưu tiên NJ vì đơn giản và nhanh nhất.</li>
                  <li><strong>Nhánh dài bất đối xứng & R cao:</strong> Fitch MP sụp đổ về 0% do LBA; NJ kết hợp K2P/Gamma duy trì độ chính xác cao.</li>
                  <li><strong>Biến thiên Gamma (a = 0.5):</strong> NJD và NJK giảm mạnh trên Tree B (2.9%–6.7%), trong khi NJG(0.5) giữ được 71.8%–82.4%.</li>
                  <li><strong>Tách biệt cấu trúc & độ dài nhánh:</strong> MP ước lượng thấp nhánh dài; NJG có thể làm sai lệch hoặc sinh nhánh âm nếu sai tham số a.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
