import React, { useState, useMemo, useRef, useEffect } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { 
  Undo, Redo, RotateCcw
} from 'lucide-react';

interface Support {
  id: string;
  type: 'pin' | 'roller' | 'fixed';
  x: number; // position from left end (m)
}

interface BeamLoad {
  id: string;
  type: 'point' | 'udl' | 'uvl' | 'moment';
  x: number; // start position (m)
  x2?: number; // end position for UDL/UVL (m)
  magnitude: number; // kN or kN/m or kNm
  magnitude2?: number; // end magnitude for UVL (kN/m)
  angle?: number; // degrees relative to horizontal (default -90 for vertical down)
}


function solveLinearSystem(K: number[][], F: number[]): number[] {
  const n = F.length;
  const A = K.map((row, i) => [...row, F[i]]);
  for (let i = 0; i < n; i++) {
    let maxEl = Math.abs(A[i][i]);
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > maxEl) {
        maxEl = Math.abs(A[k][i]);
        maxRow = k;
      }
    }

    const temp = A[maxRow];
    A[maxRow] = A[i];
    A[i] = temp;

    if (Math.abs(A[i][i]) < 1e-9) {
      throw new Error('Singular matrix');
    }

    for (let k = i + 1; k < n; k++) {
      const c = -A[k][i] / A[i][i];
      for (let j = i; j <= n; j++) {
        if (i === j) {
          A[k][j] = 0;
        } else {
          A[k][j] += c * A[i][j];
        }
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = A[i][n] / A[i][i];
    for (let k = i - 1; k >= 0; k--) {
      A[k][n] -= A[k][i] * x[i];
    }
  }
  return x;
}

// 1D Beam Finite Element Solver supporting hinges and multiple supports
function solveBeam(
  L: number,
  supports: Support[],
  loads: BeamLoad[],
  hinges: number[] = []
) {
  const EI = 10000; // Constant flexural rigidity

  // 1. Gather all nodes (discontinuities along length)
  const xPointsSet = new Set<number>();
  xPointsSet.add(0);
  xPointsSet.add(L);
  supports.forEach(s => xPointsSet.add(s.x));
  loads.forEach(l => {
    xPointsSet.add(l.x);
    if (l.x2 !== undefined) xPointsSet.add(l.x2);
  });
  hinges.forEach(h => xPointsSet.add(h));

  // Sort and remove close coordinates (within 0.005m tolerance)
  const sortedPoints = Array.from(xPointsSet).sort((a, b) => a - b);
  const xNodes: number[] = [];
  sortedPoints.forEach(pt => {
    if (xNodes.length === 0 || pt - xNodes[xNodes.length - 1] > 0.005) {
      xNodes.push(pt);
    }
  });

  const numNodes = xNodes.length;
  const numElements = numNodes - 1;

  if (numNodes < 2) {
    return { isSingular: true, errorMsg: 'Beam must have at least 2 nodes.', ryA: 0, ryB: 0, rxA: 0, Ma: 0, diagramData: [], maxV: 0, minV: 0, maxM: 0, minM: 0, reactions: [] };
  }

  // 2. Assign degrees of freedom (DOFs)
  let dofCount = 0;
  const nodeDOFs = xNodes.map((x, idx) => {
    const dof_v = dofCount++;
    const hasHinge = hinges.some(h => Math.abs(h - x) < 0.01);
    
    let dof_theta_L = -1;
    let dof_theta_R = -1;
    
    if (idx === 0) {
      dof_theta_R = dofCount++;
    } else if (idx === numNodes - 1) {
      dof_theta_L = dofCount++;
    } else {
      if (hasHinge) {
        dof_theta_L = dofCount++;
        dof_theta_R = dofCount++;
      } else {
        const rotDof = dofCount++;
        dof_theta_L = rotDof;
        dof_theta_R = rotDof;
      }
    }
    
    return {
      v: dof_v,
      theta_L: dof_theta_L,
      theta_R: dof_theta_R,
      hasHinge
    };
  });

  const ndof = dofCount;
  const K = Array.from({ length: ndof }, () => new Array(ndof).fill(0));
  const F = new Array(ndof).fill(0);

  // 3. Assemble stiffness and equivalent loads
  const elementLoads = Array.from({ length: numElements }, () => new Array(4).fill(0));

  for (let e = 0; e < numElements; e++) {
    const x1 = xNodes[e];
    const x2 = xNodes[e+1];
    const Le = x2 - x1;
    const Le2 = Le * Le;
    const Le3 = Le2 * Le;

    const k = EI / Le3;
    const ke = [
      [ 12 * k,  6 * Le * k, -12 * k,  6 * Le * k],
      [ 6 * Le * k,  4 * Le2 * k, -6 * Le * k,  2 * Le2 * k],
      [-12 * k, -6 * Le * k,  12 * k, -6 * Le * k],
      [ 6 * Le * k,  2 * Le2 * k, -6 * Le * k,  4 * Le2 * k]
    ];

    const dofs = [
      nodeDOFs[e].v,
      nodeDOFs[e].theta_R,
      nodeDOFs[e+1].v,
      nodeDOFs[e+1].theta_L
    ];

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        K[dofs[r]][dofs[c]] += ke[r][c];
      }
    }

    const fe = new Array(4).fill(0);

    loads.forEach(load => {
      if (load.type === 'point' || load.type === 'moment') {
        const isOnElement = load.x >= x1 - 1e-4 && load.x <= x2 + 1e-4;
        if (isOnElement) {
          const locX = Math.max(0, Math.min(Le, load.x - x1));
          const a = locX;
          const b = Le - a;

          if (load.type === 'point') {
            const rad = ((load.angle ?? -90) * Math.PI) / 180;
            const fy = load.magnitude * Math.sin(rad);
            
            fe[0] += fy * (b * b * (3 * a + b)) / Le3;
            fe[1] += fy * (a * b * b) / Le2;
            fe[2] += fy * (a * a * (a + 3 * b)) / Le3;
            fe[3] += -fy * (a * a * b) / Le2;
          } else if (load.type === 'moment') {
            const M = load.magnitude;
            fe[0] += -M * (6 * a * b) / Le3;
            fe[1] += M * b * (b - 2 * a) / Le2;
            fe[2] += M * (6 * a * b) / Le3;
            fe[3] += M * a * (a - 2 * b) / Le2;
          }
        }
      }

      if (load.type === 'udl' || load.type === 'uvl') {
        const l_x1 = load.x;
        const l_x2 = load.x2 ?? L;
        
        const overlaps = x1 >= l_x1 - 1e-4 && x2 <= l_x2 + 1e-4;
        if (overlaps) {
          if (load.type === 'udl') {
            const w = load.magnitude;
            fe[0] += -w * Le / 2;
            fe[1] += -w * Le2 / 12;
            fe[2] += -w * Le / 2;
            fe[3] += w * Le2 / 12;
          } else if (load.type === 'uvl') {
            const totalLen = l_x2 - l_x1;
            const wStart = load.magnitude;
            const wEnd = load.magnitude2 ?? 0;
            
            const w1 = wStart + (wEnd - wStart) * ((x1 - l_x1) / totalLen);
            const w2 = wStart + (wEnd - wStart) * ((x2 - l_x1) / totalLen);

            fe[0] += -w1 * Le / 2;
            fe[1] += -w1 * Le2 / 12;
            fe[2] += -w1 * Le / 2;
            fe[3] += w1 * Le2 / 12;

            const wTri = w2 - w1;
            fe[0] += -wTri * 3 * Le / 20;
            fe[1] += -wTri * Le2 / 30;
            fe[2] += -wTri * 7 * Le / 20;
            fe[3] += wTri * Le2 / 20;
          }
        }
      }
    });

    for (let r = 0; r < 4; r++) {
      F[dofs[r]] += fe[r];
      elementLoads[e][r] = fe[r];
    }
  }

  const K_orig = K.map(row => [...row]);
  const F_orig = [...F];

  const constrainedDofs = new Set<number>();

  supports.forEach(sup => {
    const nodeIdx = xNodes.findIndex(x => Math.abs(x - sup.x) < 0.01);
    if (nodeIdx === -1) return;

    const dof_v = nodeDOFs[nodeIdx].v;
    constrainedDofs.add(dof_v);

    if (sup.type === 'fixed') {
      const dof_theta_L = nodeDOFs[nodeIdx].theta_L;
      const dof_theta_R = nodeDOFs[nodeIdx].theta_R;
      if (dof_theta_L !== -1) constrainedDofs.add(dof_theta_L);
      if (dof_theta_R !== -1) constrainedDofs.add(dof_theta_R);
    }
  });

  constrainedDofs.forEach(dof => {
    for (let col = 0; col < ndof; col++) {
      K[dof][col] = 0;
    }
    K[dof][dof] = 1;
    F[dof] = 0;
  });

  let displacements = new Array(ndof).fill(0);
  try {
    displacements = solveLinearSystem(K, F);
  } catch (err) {
    return {
      isSingular: true,
      errorMsg: 'The beam is unstable. Verify support anchors.',
      ryA: 0, ryB: 0, rxA: 0, Ma: 0,
      diagramData: [],
      maxV: 0, minV: 0, maxM: 0, minM: 0,
      reactions: []
    };
  }

  const reactions: { x: number; type: string; ry: number; rm: number }[] = [];
  const supportPositions = Array.from(new Set(supports.map(s => s.x))).sort((a, b) => a - b);
  
  supportPositions.forEach(sp => {
    const supsAtX = supports.filter(s => Math.abs(s.x - sp) < 0.01);
    if (supsAtX.length === 0) return;
    const primaryType = supsAtX[0].type;

    const nodeIdx = xNodes.findIndex(x => Math.abs(x - sp) < 0.01);
    if (nodeIdx === -1) return;

    const dof_v = nodeDOFs[nodeIdx].v;
    let ry = 0;
    for (let c = 0; c < ndof; c++) {
      ry += K_orig[dof_v][c] * displacements[c];
    }
    ry = ry - F_orig[dof_v];

    let rm = 0;
    if (primaryType === 'fixed') {
      const dof_theta = nodeDOFs[nodeIdx].theta_R !== -1 ? nodeDOFs[nodeIdx].theta_R : nodeDOFs[nodeIdx].theta_L;
      for (let c = 0; c < ndof; c++) {
        rm += K_orig[dof_theta][c] * displacements[c];
      }
      rm = rm - F_orig[dof_theta];
    }

    reactions.push({
      x: sp,
      type: primaryType,
      ry: parseFloat(ry.toFixed(3)),
      rm: parseFloat(rm.toFixed(3))
    });
  });

  const firstRy = reactions[0] ? reactions[0].ry : 0;
  const secondRy = reactions[1] ? reactions[1].ry : 0;
  const firstFixed = reactions.find(r => r.type === 'fixed');
  const Ma = firstFixed ? firstFixed.rm : 0;

  let rxA = 0;
  loads.forEach(l => {
    if (l.type === 'point' && l.angle !== undefined) {
      const rad = (l.angle * Math.PI) / 180;
      rxA -= l.magnitude * Math.cos(rad);
    }
  });

  const steps = 160;
  const diagramData: { x: number; V: number; M: number }[] = [];
  let maxV = 0, minV = 0, maxM = 0, minM = 0;

  for (let i = 0; i <= steps; i++) {
    const x = (L * i) / steps;
    
    let e = numElements - 1;
    for (let idx = 0; idx < numElements; idx++) {
      if (x >= xNodes[idx] - 1e-4 && x <= xNodes[idx+1] + 1e-4) {
        e = idx;
        break;
      }
    }

    const x1 = xNodes[e];
    const x2 = xNodes[e+1];
    const Le = x2 - x1;

    const dofs = [
      nodeDOFs[e].v,
      nodeDOFs[e].theta_R,
      nodeDOFs[e+1].v,
      nodeDOFs[e+1].theta_L
    ];
    const ue = dofs.map(d => displacements[d]);

    const Le2 = Le * Le;
    const Le3 = Le2 * Le;
    const k = EI / Le3;
    const ke = [
      [ 12 * k,  6 * Le * k, -12 * k,  6 * Le * k],
      [ 6 * Le * k,  4 * Le2 * k, -6 * Le * k,  2 * Le2 * k],
      [-12 * k, -6 * Le * k,  12 * k, -6 * Le * k],
      [ 6 * Le * k,  2 * Le2 * k, -6 * Le * k,  4 * Le2 * k]
    ];

    const Fe = new Array(4).fill(0);
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let c = 0; c < 4; c++) {
        sum += ke[r][c] * ue[c];
      }
      Fe[r] = sum - elementLoads[e][r];
    }

    const V_left = -Fe[0];
    const M_left = -Fe[1];

    const dx = x - x1;
    let vx = V_left;
    let mx = M_left + V_left * dx;

    loads.forEach(load => {
      if (load.type === 'point' && load.x >= x1 - 1e-4 && load.x < x + 1e-4) {
        const rad = ((load.angle ?? -90) * Math.PI) / 180;
        const fy = load.magnitude * Math.sin(rad);
        vx += fy;
        mx += fy * (x - load.x);
      }
      if (load.type === 'moment' && load.x >= x1 - 1e-4 && load.x < x + 1e-4) {
        mx += load.magnitude;
      }
      if (load.type === 'udl') {
        const l_x1 = load.x;
        const l_x2 = load.x2 ?? L;
        const seg_start = Math.max(x1, l_x1);
        const seg_end = Math.min(x, l_x2);
        const activeLen = seg_end - seg_start;
        if (activeLen > 0) {
          const w = load.magnitude;
          const fEq = -w * activeLen;
          const cg = seg_start + activeLen / 2;
          vx += fEq;
          mx += fEq * (x - cg);
        }
      }
      if (load.type === 'uvl') {
        const l_x1 = load.x;
        const l_x2 = load.x2 ?? L;
        const seg_start = Math.max(x1, l_x1);
        const seg_end = Math.min(x, l_x2);
        const activeLen = seg_end - seg_start;
        if (activeLen > 0) {
          const totalLen = l_x2 - l_x1;
          const wStart = load.magnitude;
          const wEnd = load.magnitude2 ?? 0;

          const ws = wStart + (wEnd - wStart) * ((seg_start - l_x1) / totalLen);
          const we = wStart + (wEnd - wStart) * ((seg_end - l_x1) / totalLen);

          const fRect = -ws * activeLen;
          const cgRect = seg_start + activeLen / 2;
          vx += fRect;
          mx += fRect * (x - cgRect);

          const wTri = we - ws;
          const fTri = -0.5 * wTri * activeLen;
          const cgTri = seg_start + (2/3) * activeLen;
          vx += fTri;
          mx += fTri * (x - cgTri);
        }
      }
    });

    maxV = Math.max(maxV, vx);
    minV = Math.min(minV, vx);
    maxM = Math.max(maxM, mx);
    minM = Math.min(minM, mx);

    diagramData.push({
      x: parseFloat(x.toFixed(2)),
      V: parseFloat(vx.toFixed(2)),
      M: parseFloat(mx.toFixed(2))
    });
  }

  return {
    isSingular: false,
    errorMsg: '',
    ryA: firstRy,
    ryB: secondRy,
    rxA,
    Ma,
    diagramData,
    maxV,
    minV,
    maxM,
    minM,
    reactions
  };
}

export const Beams: React.FC = () => {
  const [L, setL] = useState(8); // beam length, m
  const [supports, setSupports] = useState<Support[]>([
    { id: 's0', type: 'pin', x: 1 },
    { id: 's1', type: 'roller', x: 7 }
  ]);
  const [loads, setLoads] = useState<BeamLoad[]>([
    { id: 'l0', type: 'point', x: 4, magnitude: 30, angle: -90 },
    { id: 'l1', type: 'udl', x: 1, x2: 7, magnitude: 10 }
  ]);
  const [hinges, setHinges] = useState<number[]>([]);

  // Editor states
  const [selectedLoadId, setSelectedLoadId] = useState<string | null>(null);
  const [selectedSupportId, setSelectedSupportId] = useState<string | null>(null);
  const [selectedHingeIndex, setSelectedHingeIndex] = useState<number | null>(null);
  const snapEnabled = true;

  // Undo/Redo stack
  const [history, setHistory] = useState<any[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Dragging support/load state
  const [dragTarget, setDragTarget] = useState<{ id: string; type: 'support' | 'load' } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const baseScale = 45; // pixels per meter on beam

  const pushState = (newL: number, newSups: Support[], newLoads: BeamLoad[], newHinges: number[] = hinges) => {
    const state = {
      L: newL,
      supports: JSON.parse(JSON.stringify(newSups)),
      loads: JSON.parse(JSON.stringify(newLoads)),
      hinges: [...newHinges]
    };
    const newHist = history.slice(0, historyIndex + 1);
    setHistory([...newHist, state]);
    setHistoryIndex(newHist.length);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const idx = historyIndex - 1;
      const state = history[idx];
      setL(state.L);
      setSupports(state.supports);
      setLoads(state.loads);
      setHinges(state.hinges ?? []);
      setHistoryIndex(idx);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const idx = historyIndex + 1;
      const state = history[idx];
      setL(state.L);
      setSupports(state.supports);
      setLoads(state.loads);
      setHinges(state.hinges ?? []);
      setHistoryIndex(idx);
    }
  };

  useEffect(() => {
    pushState(L, supports, loads, hinges);
  }, []);

  const handleReset = () => {
    const defL = 8;
    const defSups: Support[] = [
      { id: 's0', type: 'pin', x: 1 },
      { id: 's1', type: 'roller', x: 7 }
    ];
    const defLoads: BeamLoad[] = [
      { id: 'l0', type: 'point', x: 4, magnitude: 30, angle: -90 },
      { id: 'l1', type: 'udl', x: 1, x2: 7, magnitude: 10 }
    ];
    const defHinges: number[] = [];
    setL(defL);
    setSupports(defSups);
    setLoads(defLoads);
    setHinges(defHinges);
    pushState(defL, defSups, defLoads, defHinges);
  };

  const handleTryExample = () => {
    // Compound beam example with a hinge
    const expL = 8;
    const expSups: Support[] = [
      { id: 's0', type: 'fixed', x: 0 },
      { id: 's1', type: 'roller', x: 6 }
    ];
    const expLoads: BeamLoad[] = [
      { id: 'l0', type: 'point', x: 2, magnitude: 25, angle: -90 },
      { id: 'l1', type: 'udl', x: 4, x2: 8, magnitude: 10 }
    ];
    const expHinges = [3.5];
    setL(expL);
    setSupports(expSups);
    setLoads(expLoads);
    setHinges(expHinges);
    pushState(expL, expSups, expLoads, expHinges);
  };

  const solved = useMemo(() => {
    return solveBeam(L, supports, loads, hinges);
  }, [L, supports, loads, hinges]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - BEAM DIAGRAM & SHEAR/MOMENT SOLVER REPORT\n`;
    text += `==========================================================\n\n`;

    text += `BEAM LENGTH: ${L} m\n\n`;

    text += `SUPPORTS:\n`;
    supports.forEach((s) => {
      text += `- Support ${s.id.toUpperCase()} (${s.type}): Position x = ${s.x} m\n`;
    });

    text += `\nAPPLIED LOADS:\n`;
    loads.forEach((l) => {
      if (l.type === 'point') {
        text += `- Point Load: Magnitude = ${l.magnitude} kN, Position x = ${l.x} m, Angle = ${l.angle ?? -90}°\n`;
      } else if (l.type === 'udl') {
        text += `- UDL Load: Magnitude = ${l.magnitude} kN/m, Span = [${l.x}, ${l.x2 ?? L}] m\n`;
      } else if (l.type === 'uvl') {
        text += `- UVL Load: Start Mag = ${l.magnitude} kN/m, End Mag = ${l.magnitude2 ?? 0} kN/m, Span = [${l.x}, ${l.x2 ?? L}] m\n`;
      } else if (l.type === 'moment') {
        text += `- Applied Moment: Magnitude = ${l.magnitude} kN*m, Position x = ${l.x} m\n`;
      }
    });

    if (solved && !solved.isSingular) {
      text += `\nSOLVER RESULTS:\n`;
      text += `----------------\n`;
      text += `REACTIONS:\n`;
      text += `- Vertical Reaction R_Ay: ${solved.ryA.toFixed(2)} kN\n`;
      text += `- Horizontal Reaction R_Ax: ${solved.rxA.toFixed(2)} kN\n`;
      text += `- Vertical Reaction R_By: ${solved.ryB.toFixed(2)} kN\n`;
      if (Math.abs(solved.Ma) > 0.01) {
        text += `- Cantilever Reaction Moment M_A: ${solved.Ma.toFixed(2)} kN*m\n`;
      }

      text += `\nMAXIMUM VALUES:\n`;
      text += `- Maximum Shear Force: ${solved.maxV.toFixed(2)} kN\n`;
      text += `- Minimum Shear Force: ${solved.minV.toFixed(2)} kN\n`;
      text += `- Maximum Bending Moment: ${solved.maxM.toFixed(2)} kN*m\n`;
      text += `- Minimum Bending Moment: ${solved.minM.toFixed(2)} kN*m\n`;
    } else {
      text += `\nSTATUS: Beam configuration is singular/unstable. ${solved.errorMsg || ''}\n`;
    }

    return text;
  }, [L, supports, loads, solved]);

  // Client to beam coordinate conversion
  const getBeamX = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const offset = 40; // margin left
    const scale = baseScale;
    const x = (clientX - rect.left - offset) / scale;
    const clamped = Math.max(0, Math.min(L, x));
    
    if (snapEnabled) {
      return Math.round(clamped * 2) / 2; // snap to 0.5m
    }
    return Math.round(clamped * 100) / 100;
  };

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    // Check if clicked hinge
    let clickedHingeIdx: number | null = null;
    hinges.forEach((hx, idx) => {
      const hScreenX = 40 + hx * baseScale;
      if (Math.abs(clientX - hScreenX) < 10 && Math.abs(clientY - 101) < 10) {
        clickedHingeIdx = idx;
      }
    });

    if (clickedHingeIdx !== null) {
      setSelectedHingeIndex(clickedHingeIdx);
      setSelectedSupportId(null);
      setSelectedLoadId(null);
      return;
    }

    // Check if clicked support
    let clickedSupId: string | null = null;
    supports.forEach(s => {
      const sx = 40 + s.x * baseScale;
      if (Math.abs(clientX - sx) < 15 && clientY > 90 && clientY < 140) {
        clickedSupId = s.id;
      }
    });

    if (clickedSupId) {
      setSelectedSupportId(clickedSupId);
      setSelectedLoadId(null);
      setSelectedHingeIndex(null);
      setDragTarget({ id: clickedSupId, type: 'support' });
      return;
    }

    // Check if clicked load
    let clickedLoadId: string | null = null;
    loads.forEach(l => {
      const lx = 40 + l.x * baseScale;
      if (Math.abs(clientX - lx) < 15 && clientY < 110) {
        clickedLoadId = l.id;
      }
    });

    if (clickedLoadId) {
      setSelectedLoadId(clickedLoadId);
      setSelectedSupportId(null);
      setSelectedHingeIndex(null);
      setDragTarget({ id: clickedLoadId, type: 'load' });
    } else {
      setSelectedLoadId(null);
      setSelectedSupportId(null);
      setSelectedHingeIndex(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!dragTarget) return;
    const xVal = getBeamX(e.clientX);

    if (dragTarget.type === 'support') {
      const newSups = supports.map(s => {
        if (s.id === dragTarget.id) {
          // Fixed is usually at ends, simple supports can go anywhere
          return { ...s, x: xVal };
        }
        return s;
      });
      setSupports(newSups);
    } else if (dragTarget.type === 'load') {
      const newLoads = loads.map(l => {
        if (l.id === dragTarget.id) {
          if (l.type === 'udl' || l.type === 'uvl') {
            const width = (l.x2 ?? L) - l.x;
            const nextX2 = Math.min(L, xVal + width);
            return { ...l, x: xVal, x2: nextX2 };
          }
          return { ...l, x: xVal };
        }
        return l;
      });
      setLoads(newLoads);
    }
  };

  const handleMouseUp = () => {
    if (dragTarget) {
      setDragTarget(null);
      pushState(L, supports, loads, hinges);
    }
  };

  // Keyboard delete support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedLoadId) {
          const newLoads = loads.filter(l => l.id !== selectedLoadId);
          setLoads(newLoads);
          setSelectedLoadId(null);
          pushState(L, supports, newLoads, hinges);
        } else if (selectedSupportId) {
          const newSups = supports.filter(s => s.id !== selectedSupportId);
          setSupports(newSups);
          setSelectedSupportId(null);
          pushState(L, newSups, loads, hinges);
        } else if (selectedHingeIndex !== null) {
          const nextHinges = hinges.filter((_, idx) => idx !== selectedHingeIndex);
          setHinges(nextHinges);
          setSelectedHingeIndex(null);
          pushState(L, supports, loads, nextHinges);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLoadId, selectedSupportId, selectedHingeIndex, L, supports, loads, hinges]);

  const drawDiagram = () => {
    const beamW = L * baseScale;
    return (
      <div className="relative w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 overflow-hidden shadow-inner">
        {/* Navigation actions bar */}
        <div className="flex items-center justify-between text-xs mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-lg flex-wrap">
            <button onClick={() => {
              const id = 'l' + Date.now();
              const newLoads = [...loads, { id, type: 'point' as const, x: L/2, magnitude: 20, angle: -90 }];
              setLoads(newLoads);
              setSelectedLoadId(id);
              setSelectedSupportId(null);
              setSelectedHingeIndex(null);
              pushState(L, supports, newLoads, hinges);
            }} className="px-2 py-1 font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-350 dark:hover:bg-slate-800 rounded">+ Point Force</button>
            <button onClick={() => {
              const id = 'l' + Date.now();
              const newLoads = [...loads, { id, type: 'udl' as const, x: 2, x2: 6, magnitude: 8 }];
              setLoads(newLoads);
              setSelectedLoadId(id);
              setSelectedSupportId(null);
              setSelectedHingeIndex(null);
              pushState(L, supports, newLoads, hinges);
            }} className="px-2 py-1 font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-350 dark:hover:bg-slate-800 rounded">+ UDL</button>
            <button onClick={() => {
              const id = 'l' + Date.now();
              const newLoads = [...loads, { id, type: 'uvl' as const, x: 2, x2: 6, magnitude: 5, magnitude2: 15 }];
              setLoads(newLoads);
              setSelectedLoadId(id);
              setSelectedSupportId(null);
              setSelectedHingeIndex(null);
              pushState(L, supports, newLoads, hinges);
            }} className="px-2 py-1 font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-350 dark:hover:bg-slate-800 rounded">+ UVL</button>
            <button onClick={() => {
              const id = 'l' + Date.now();
              const newLoads = [...loads, { id, type: 'moment' as const, x: L/2, magnitude: 15 }];
              setLoads(newLoads);
              setSelectedLoadId(id);
              setSelectedSupportId(null);
              setSelectedHingeIndex(null);
              pushState(L, supports, newLoads, hinges);
            }} className="px-2 py-1 font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-350 dark:hover:bg-slate-800 rounded">+ Moment</button>
            <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-750 mx-1"></div>
            <button onClick={() => {
              const id = 's' + Date.now();
              const newSups = [...supports, { id, type: 'pin' as const, x: Math.min(L, 2) }];
              setSupports(newSups);
              setSelectedSupportId(id);
              setSelectedLoadId(null);
              setSelectedHingeIndex(null);
              pushState(L, newSups, loads, hinges);
            }} className="px-2 py-1 font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded">+ Pin Sup</button>
            <button onClick={() => {
              const id = 's' + Date.now();
              const newSups = [...supports, { id, type: 'roller' as const, x: Math.min(L, L - 2) }];
              setSupports(newSups);
              setSelectedSupportId(id);
              setSelectedLoadId(null);
              setSelectedHingeIndex(null);
              pushState(L, newSups, loads, hinges);
            }} className="px-2 py-1 font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded">+ Roller Sup</button>
            <button onClick={() => {
              const id = 's' + Date.now();
              const newSups = [...supports, { id, type: 'fixed' as const, x: 0 }];
              setSupports(newSups);
              setSelectedSupportId(id);
              setSelectedLoadId(null);
              setSelectedHingeIndex(null);
              pushState(L, newSups, loads, hinges);
            }} className="px-2 py-1 font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded">+ Fixed Sup</button>
            <button onClick={() => {
              const nextHinges = [...hinges, L / 2].sort((a, b) => a - b);
              setHinges(nextHinges);
              setSelectedHingeIndex(nextHinges.length - 1);
              setSelectedLoadId(null);
              setSelectedSupportId(null);
              pushState(L, supports, loads, nextHinges);
            }} className="px-2 py-1 font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded">+ Hinge</button>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={handleUndo} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Undo className="w-4 h-4" /></button>
            <button onClick={handleRedo} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Redo className="w-4 h-4" /></button>
            <button onClick={handleReset} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><RotateCcw className="w-4 h-4" /></button>
          </div>
        </div>

        {/* SVG Editor Area */}
        <svg
          ref={svgRef}
          width="100%"
          height="160"
          className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-lg cursor-ew-resize"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Reference baseline grid lines */}
          {Array.from({ length: Math.floor(L) + 1 }).map((_, idx) => {
            const sx = 40 + idx * baseScale;
            return (
              <line key={idx} x1={sx} y1={20} x2={sx} y2={130} stroke="#f1f5f9" strokeWidth="1" className="dark:stroke-slate-800" />
            );
          })}

          {/* Beam outline */}
          <rect x="40" y="96" width={beamW} height="10" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" className="dark:fill-slate-800 dark:stroke-slate-700" />

          {/* Supports rendering */}
          {supports.map(s => {
            const sx = 40 + s.x * baseScale;
            const isSelected = selectedSupportId === s.id;
            const strokeColor = isSelected ? '#f59e0b' : '#475569';

            if (s.type === 'pin') {
              return (
                <polygon key={s.id} points={`${sx},106 ${sx - 10},120 ${sx + 10},120`} fill={strokeColor} stroke="#fff" />
              );
            } else if (s.type === 'roller') {
              return (
                <g key={s.id}>
                  <circle cx={sx} cy="111" r="5" fill={strokeColor} stroke="#fff" />
                  <line x1={sx - 10} y1="117" x2={sx + 10} y2="117" stroke={strokeColor} strokeWidth="2" />
                </g>
              );
            } else if (s.type === 'fixed') {
              return (
                <rect key={s.id} x={sx - 4} y="85" width="8" height="32" fill={strokeColor} stroke="#fff" />
              );
            }
            return null;
          })}

          {/* Hinges rendering */}
          {hinges.map((hx, idx) => {
            const screenX = 40 + hx * baseScale;
            const isSelected = selectedHingeIndex === idx;
            const strokeColor = isSelected ? '#f59e0b' : '#f43f5e';
            return (
              <circle
                key={`hinge-${idx}`}
                cx={screenX}
                cy="101"
                r="6"
                fill="#0f172a"
                stroke={strokeColor}
                strokeWidth="2.5"
                className="cursor-pointer hover:fill-rose-500 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedHingeIndex(idx);
                  setSelectedSupportId(null);
                  setSelectedLoadId(null);
                }}
              >
                <title>Internal Hinge (M = 0)</title>
              </circle>
            );
          })}

          {/* Loads rendering */}
          {loads.map(l => {
            const lx = 40 + l.x * baseScale;
            const isSelected = selectedLoadId === l.id;
            const color = isSelected ? '#f59e0b' : '#ef4444';

            if (l.type === 'point') {
              const rad = ((l.angle ?? -90) * Math.PI) / 180;
              const arrowLen = 35;
              const dx = -arrowLen * Math.cos(rad);
              const dy = arrowLen * Math.sin(rad);
              const rotationAngle = -(l.angle ?? -90) - 90;
              return (
                <g key={l.id} className="cursor-pointer" onClick={(e) => {
                  e.stopPropagation();
                  setSelectedLoadId(l.id);
                  setSelectedSupportId(null);
                  setSelectedHingeIndex(null);
                }}>
                  <line x1={lx + dx} y1={96 + dy} x2={lx} y2={96} stroke={color} strokeWidth="2.5" />
                  <g transform={`translate(${lx}, 96) rotate(${rotationAngle})`}>
                    <polygon points="0,0 -4,-8 4,-8" fill={color} />
                  </g>
                  <text x={lx + dx} y={96 + dy - 6} fontSize="9" className="font-bold fill-slate-700 dark:fill-slate-350" textAnchor="middle">
                    {l.magnitude} kN ({l.angle ?? -90}°)
                  </text>
                </g>
              );
            } else if (l.type === 'udl') {
              const lx2 = 40 + (l.x2 ?? L) * baseScale;
              const w = lx2 - lx;
              return (
                <g key={l.id} className="cursor-pointer" onClick={(e) => {
                  e.stopPropagation();
                  setSelectedLoadId(l.id);
                  setSelectedSupportId(null);
                  setSelectedHingeIndex(null);
                }}>
                  <rect x={lx} y="66" width={w} height="20" fill={color} opacity="0.15" stroke={color} strokeWidth="1" strokeDasharray="2,2" />
                  <text x={lx + w/2} y="56" fontSize="9" className="font-bold fill-slate-700 dark:fill-slate-350" textAnchor="middle">{l.magnitude} kN/m</text>
                </g>
              );
            } else if (l.type === 'uvl') {
              const lx2 = 40 + (l.x2 ?? L) * baseScale;
              const h1 = 15;
              const h2 = 30;
              return (
                <g key={l.id} className="cursor-pointer" onClick={(e) => {
                  e.stopPropagation();
                  setSelectedLoadId(l.id);
                  setSelectedSupportId(null);
                  setSelectedHingeIndex(null);
                }}>
                  <path d={`M ${lx} 96 L ${lx} ${96 - h1} L ${lx2} ${96 - h2} L ${lx2} 96 Z`} fill={color} opacity="0.15" stroke={color} strokeWidth="1" />
                  <text x={lx} y="74" fontSize="8" className="font-bold fill-slate-500" textAnchor="middle">{l.magnitude} kN/m</text>
                  <text x={lx2} y="58" fontSize="8" className="font-bold fill-slate-500" textAnchor="middle">{l.magnitude2} kN/m</text>
                </g>
              );
            } else if (l.type === 'moment') {
              return (
                <g key={l.id} className="cursor-pointer" onClick={(e) => {
                  e.stopPropagation();
                  setSelectedLoadId(l.id);
                  setSelectedSupportId(null);
                  setSelectedHingeIndex(null);
                }}>
                  <path d={`M ${lx - 12} 86 A 12 12 0 1 1 ${lx + 12} 86`} fill="none" stroke={color} strokeWidth="2.5" />
                  <polygon points={`${lx+12},86 ${lx+8},80 ${lx+16},80`} fill={color} />
                  <text x={lx} y="62" fontSize="9" className="font-bold fill-slate-700 dark:fill-slate-350" textAnchor="middle">{l.magnitude} kNm</text>
                </g>
              );
            }
            return null;
          })}

          {/* Reaction Vectors on FBD */}
          {!solved.isSingular && solved.reactions && solved.reactions.map((react, idx) => {
            const rx = 40 + react.x * baseScale;
            const isUp = react.ry >= 0;
            const yStart = isUp ? 136 : 106;
            const yEnd = isUp ? 116 : 126;
            const hasMoment = react.type === 'fixed' && Math.abs(react.rm) > 0.05;

            return (
              <g key={`react-${idx}`} className="opacity-90">
                <line x1={rx} y1={yStart} x2={rx} y2={yEnd} stroke="#10b981" strokeWidth="2" strokeDasharray="1,1" />
                <line x1={rx} y1={yStart} x2={rx} y2={yEnd} stroke="#10b981" strokeWidth="2" />
                <polygon
                  points={isUp ? `${rx},${yEnd} ${rx-4},${yEnd+6} ${rx+4},${yEnd+6}` : `${rx},${yEnd} ${rx-4},${yEnd-6} ${rx+4},${yEnd-6}`}
                  fill="#10b981"
                />
                <text
                  x={rx} y={isUp ? yStart + 8 : yStart - 4}
                  fontSize="8"
                  fontWeight="bold"
                  className="fill-emerald-600 dark:fill-emerald-400 font-mono"
                  textAnchor="middle"
                >
                  {react.ry.toFixed(1)} kN
                </text>

                {hasMoment && (
                  <g>
                    <path
                      d={`M ${rx - 12} 126 A 12 12 0 0 1 ${rx + 12} 126`}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2"
                    />
                    <polygon
                      points={react.rm >= 0 ? `${rx+12},126 ${rx+8},120 ${rx+16},120` : `${rx-12},126 ${rx-16},120 ${rx-8},120`}
                      fill="#10b981"
                    />
                    <text
                      x={rx} y="146"
                      fontSize="8"
                      fontWeight="bold"
                      className="fill-emerald-600 dark:fill-emerald-400 font-mono"
                      textAnchor="middle"
                    >
                      {Math.abs(react.rm).toFixed(1)} kNm
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Reaction overlays */}
        {!solved.isSingular && solved.reactions && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 justify-center text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
            {solved.reactions.map((react, i) => (
              <div key={i} className="bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-900/50">
                {react.type.toUpperCase()} (x={react.x}m): R_y = {react.ry.toFixed(2)} kN
                {react.type === 'fixed' && ` | M_r = ${react.rm.toFixed(2)} kNm`}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const resultUI = (
    <div className="space-y-4">
      {/* SFD / BMD diagrams using Recharts */}
      {solved.isSingular ? (
        <div className="p-6 text-center text-rose-500 font-bold border border-rose-250 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/20 rounded-xl">
          {solved.errorMsg}
        </div>
      ) : (
        <div className="space-y-4">
          {/* SFD */}
          <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="block text-[11px] font-bold text-slate-450 uppercase mb-2">Shear Force Diagram (SFD) (kN)</span>
            <div className="h-[120px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={solved.diagramData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="x" fontSize={9} />
                  <YAxis fontSize={9} />
                  <Tooltip formatter={(value) => [`${value} kN`, 'Shear']} />
                  <ReferenceLine y={0} stroke="#475569" strokeWidth={1} />
                  <Area type="monotone" dataKey="V" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* BMD */}
          <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="block text-[11px] font-bold text-slate-450 uppercase mb-2">Bending Moment Diagram (BMD) (kNm)</span>
            <div className="h-[120px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={solved.diagramData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="x" fontSize={9} />
                  <YAxis fontSize={9} />
                  <Tooltip formatter={(value) => [`${value} kNm`, 'Moment']} />
                  <ReferenceLine y={0} stroke="#475569" strokeWidth={1} />
                  <Area type="monotone" dataKey="M" stroke="#ef4444" fill="#ef4444" fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );  const solutionUI = (
    <div className="space-y-3 text-xs font-mono">
      <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
        <span className="block font-bold text-indigo-500 uppercase tracking-wider text-[10px] mb-2">
          Stiffness Method Formulation (FEA)
        </span>
        <div className="space-y-3">
          {!solved.isSingular ? (
            <>
              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-850 space-y-2 leading-relaxed">
                <span className="block font-bold text-slate-700 dark:text-slate-350">1. Node Discretization:</span>
                <p>
                  Beam length is discretized at boundary nodes, load change points, supports, and internal hinges.
                </p>
                <div className="p-2 bg-slate-50 dark:bg-slate-950 rounded border border-slate-150 dark:border-slate-850 text-[10px]">
                  <strong>Node Coordinates (x):</strong> {solved.reactions ? solved.reactions.map(r => `${r.x}m`).join(', ') : '0m'}
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-850 space-y-2 leading-relaxed">
                <span className="block font-bold text-slate-700 dark:text-slate-350">2. Governing Matrix Equations:</span>
                <p>
                  The element stiffness matrix for each element length \(L_e\) is defined using the Euler-Bernoulli beam theory:
                </p>
                <Latex formula={String.raw`[K_e] = \frac{EI}{L_e^3} \begin{bmatrix} 12 & 6L_e & -12 & 6L_e \\ 6L_e & 4L_e^2 & -6L_e & 2L_e^2 \\ -12 & -6L_e & 12 & -6L_e \\ 6L_e & 2L_e^2 & -6L_e & 4L_e^2 \end{bmatrix}`} block />
                <p>
                  For internal hinges, rotation DOFs are decoupled to satisfy the moment boundary condition:
                </p>
                <Latex formula={String.raw`M(x_{\text{hinge}}) = 0`} block />
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-850 space-y-2 leading-relaxed">
                <span className="block font-bold text-slate-700 dark:text-slate-350">3. Solved Reaction Forces:</span>
                <div className="space-y-1">
                  {solved.reactions && solved.reactions.map((react, i) => (
                    <div key={i} className="flex justify-between border-b border-slate-100 dark:border-slate-850 pb-1">
                      <span className="text-slate-500">Support {i+1} ({react.type} at x={react.x}m)</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        R_y = {react.ry.toFixed(2)} kN
                        {react.type === 'fixed' && ` , M_r = ${react.rm.toFixed(2)} kNm`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-slate-400 p-2 text-center bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800">
              Add supports and loads to generate matrix formulations.
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const theoryUI = (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>
        Beams are structural members that primarily support transverse loads. The internal shear force $V(x)$ and bending moment $M(x)$ along the beam define its bending behavior.
      </p>
      <p>
        <strong>Shear Force $V(x)$</strong> is the summation of transverse forces acting on one side of section cut $x$:
      </p>
      <Latex formula={String.raw`V(x) = \sum R_y - \sum P_y - \int w(x) \, dx`} block />
      <p>
        <strong>Bending Moment $M(x)$</strong> is the integral of the shear force along the span length:
      </p>
      <Latex formula={String.raw`M(x) = \int V(x) \, dx`} block />
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-455 font-semibold mb-1">Relation:</span>
        <Latex formula={String.raw`\frac{dV}{dx} = -w(x), \quad \frac{dM}{dx} = V(x)`} />
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Beams"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={drawDiagram()}
      solution={solutionUI}
      result={resultUI}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.beams?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.beams?.map((app) => (
            <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{app.description}</p>
            </div>
          ))}
        </div>
      }
      onTryExample={handleTryExample}
      onReset={handleReset}
      exportContent={exportContent}
    >
      <div className="space-y-4">
        {/* Editor Inputs Panel */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="block text-[10px] text-slate-500 mb-0.5">Beam Length (L) (m)</label>
            <input
              type="number"
              min="2"
              max="20"
              value={L}
              onChange={(e) => {
                const nextL = Math.max(2, Math.min(20, parseFloat(e.target.value) || 2));
                setL(nextL);
                // check constraints
                const nextSups = supports.map(s => ({ ...s, x: Math.min(nextL, s.x) }));
                setSupports(nextSups);
                const nextLoads = loads.map(l => ({
                  ...l,
                  x: Math.min(nextL, l.x),
                  x2: l.x2 ? Math.min(nextL, l.x2) : undefined
                }));
                setLoads(nextLoads);
                pushState(nextL, nextSups, nextLoads, hinges);
              }}
              className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                // Toggle support types
                const newSups: Support[] = supports.length === 2
                  ? [{ id: 's0', type: 'fixed', x: 0 }]
                  : [{ id: 's0', type: 'pin', x: 1 }, { id: 's1', type: 'roller', x: L - 1 }];
                setSupports(newSups);
                pushState(L, newSups, loads, hinges);
              }}
              className="w-full py-1 px-2 border border-slate-250 hover:bg-slate-50 rounded text-slate-700 text-center font-semibold"
            >
              Toggle Cantilever/SS
            </button>
          </div>
        </div>

        {selectedLoadId && (
          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <span className="block font-bold text-slate-655 uppercase tracking-wider text-[10px]">Edit Selected Load</span>
            {(() => {
              const l = loads.find(load => load.id === selectedLoadId);
              if (!l) return null;

              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-450">Magnitude</label>
                      <input
                        type="number"
                        value={l.magnitude}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          const nextLoads = loads.map(item => item.id === selectedLoadId ? { ...item, magnitude: val } : item);
                          setLoads(nextLoads);
                          pushState(L, supports, nextLoads, hinges);
                        }}
                        className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                      />
                    </div>
                    {l.type === 'uvl' && (
                      <div>
                        <label className="block text-[10px] text-slate-455">End Magnitude</label>
                        <input
                          type="number"
                          value={l.magnitude2 ?? 0}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            const nextLoads = loads.map(item => item.id === selectedLoadId ? { ...item, magnitude2: val } : item);
                            setLoads(nextLoads);
                            pushState(L, supports, nextLoads, hinges);
                          }}
                          className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {(l.type === 'udl' || l.type === 'uvl') && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-455">Start Position (x1)</label>
                        <input
                          type="number"
                          value={l.x}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(L, parseFloat(e.target.value) || 0));
                            const nextLoads = loads.map(item => item.id === selectedLoadId ? { ...item, x: val } : item);
                            setLoads(nextLoads);
                            pushState(L, supports, nextLoads, hinges);
                          }}
                          className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-455">End Position (x2)</label>
                        <input
                          type="number"
                          value={l.x2 ?? L}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(L, parseFloat(e.target.value) || L));
                            const nextLoads = loads.map(item => item.id === selectedLoadId ? { ...item, x2: val } : item);
                            setLoads(nextLoads);
                            pushState(L, supports, nextLoads, hinges);
                          }}
                          className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {l.type === 'point' && (
                    <div>
                      <label className="block text-[10px] text-slate-455">Angle (°)</label>
                      <input
                        type="number"
                        value={l.angle ?? -90}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || -90;
                          const nextLoads = loads.map(item => item.id === selectedLoadId ? { ...item, angle: val } : item);
                          setLoads(nextLoads);
                          pushState(L, supports, nextLoads, hinges);
                        }}
                        className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="flex gap-1.5 pt-2">
                    <button
                      onClick={() => {
                        const nextLoads = loads.filter(item => item.id !== selectedLoadId);
                        setLoads(nextLoads);
                        setSelectedLoadId(null);
                        pushState(L, supports, nextLoads, hinges);
                      }}
                      className="w-full py-1 px-2 border border-rose-250 hover:bg-rose-50 text-rose-600 rounded text-center font-bold"
                    >
                      Delete Load
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
        {selectedSupportId && (
          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <span className="block font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider text-[10px]">Edit Selected Anchor</span>
            {(() => {
              const s = supports.find(sup => sup.id === selectedSupportId);
              if (!s) return null;

              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-450">Type</label>
                      <select
                        value={s.type}
                        onChange={(e) => {
                          const val = e.target.value as 'pin' | 'roller' | 'fixed';
                          const nextSups = supports.map(item => item.id === selectedSupportId ? { ...item, type: val } : item);
                          setSupports(nextSups);
                          pushState(L, nextSups, loads, hinges);
                        }}
                        className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-850 rounded focus:outline-none"
                      >
                        <option value="pin">Pin</option>
                        <option value="roller">Roller</option>
                        <option value="fixed">Fixed</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-455">Position (x)</label>
                      <input
                        type="number"
                        min="0"
                        max={L}
                        step="0.1"
                        value={s.x}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(L, parseFloat(e.target.value) || 0));
                          const nextSups = supports.map(item => item.id === selectedSupportId ? { ...item, x: val } : item);
                          setSupports(nextSups);
                          pushState(L, nextSups, loads, hinges);
                        }}
                        className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-850 rounded focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-1.5 pt-2">
                    <button
                      onClick={() => {
                        const nextSups = supports.filter(item => item.id !== selectedSupportId);
                        setSupports(nextSups);
                        setSelectedSupportId(null);
                        pushState(L, nextSups, loads, hinges);
                      }}
                      className="w-full py-1 px-2 border border-rose-250 hover:bg-rose-50 text-rose-600 rounded text-center font-bold"
                    >
                      Delete Anchor
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {selectedHingeIndex !== null && (
          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <span className="block font-bold text-rose-500 uppercase tracking-wider text-[10px]">Edit Selected Hinge</span>
            {(() => {
              const hx = hinges[selectedHingeIndex];
              if (hx === undefined) return null;

              return (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] text-slate-455">Position (x)</label>
                    <input
                      type="number"
                      min="0.1"
                      max={L - 0.1}
                      step="0.1"
                      value={hx}
                      onChange={(e) => {
                        const val = Math.max(0.1, Math.min(L - 0.1, parseFloat(e.target.value) || 0.1));
                        const nextHinges = [...hinges];
                        nextHinges[selectedHingeIndex] = val;
                        nextHinges.sort((a, b) => a - b);
                        setHinges(nextHinges);
                        pushState(L, supports, loads, nextHinges);
                      }}
                      className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-850 rounded focus:outline-none"
                    />
                  </div>

                  <div className="flex gap-1.5 pt-2">
                    <button
                      onClick={() => {
                        const nextHinges = hinges.filter((_, idx) => idx !== selectedHingeIndex);
                        setHinges(nextHinges);
                        setSelectedHingeIndex(null);
                        pushState(L, supports, loads, nextHinges);
                      }}
                      className="w-full py-1 px-2 border border-rose-250 hover:bg-rose-50 text-rose-600 rounded text-center font-bold"
                    >
                      Delete Hinge
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
