import React, { useState, useMemo, useRef, useEffect } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { 
  Undo, Redo, ZoomIn, ZoomOut, RotateCcw, HelpCircle
} from 'lucide-react';

interface Joint {
  id: string;
  name: string;
  x: number; // m
  y: number; // m
}

interface Member {
  id: string;
  jointAId: string;
  jointBId: string;
}

interface Support {
  jointId: string;
  type: 'pin' | 'roller';
}

interface TrussLoad {
  jointId: string;
  fx: number; // kN
  fy: number; // kN
}


// Standard 2D stiffness system solver
function solveTruss(
  joints: Joint[],
  members: Member[],
  supports: Support[],
  loads: TrussLoad[]
) {
  const N = joints.length;
  if (N < 2) return { success: false, error: 'Add at least 2 joints.' };

  // DOF indexing: joint i -> DOF 2*i (X), 2*i+1 (Y)
  const ndof = 2 * N;
  const K = Array.from({ length: ndof }, () => new Array(ndof).fill(0));
  const F = new Array(ndof).fill(0);

  // Set up loads
  loads.forEach(load => {
    const idx = joints.findIndex(j => j.id === load.jointId);
    if (idx !== -1) {
      F[2 * idx] += load.fx;
      F[2 * idx + 1] += load.fy;
    }
  });

  // Assemble stiffness matrix (constant AE = 200000 kN)
  const AE = 200000;
  
  for (let m = 0; m < members.length; m++) {
    const mem = members[m];
    const idxA = joints.findIndex(j => j.id === mem.jointAId);
    const idxB = joints.findIndex(j => j.id === mem.jointBId);
    if (idxA === -1 || idxB === -1) continue;

    const jA = joints[idxA];
    const jB = joints[idxB];

    const dx = jB.x - jA.x;
    const dy = jB.y - jA.y;
    const L = Math.sqrt(dx * dx + dy * dy);
    if (L < 0.05) continue;

    const c = dx / L;
    const s = dy / L;

    // Element stiffness coefficients
    const kCoeff = AE / L;
    const kElement = [
      [c * c, c * s, -c * c, -c * s],
      [c * s, s * s, -c * s, -s * s],
      [-c * c, -c * s, c * c, c * s],
      [-c * s, -s * s, c * s, s * s]
    ];

    const dofs = [2 * idxA, 2 * idxA + 1, 2 * idxB, 2 * idxB + 1];

    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        K[dofs[r]][dofs[col]] += kCoeff * kElement[r][col];
      }
    }
  }

  // Backup K and F for reaction calculations later
  const K_orig = K.map(row => [...row]);

  // Boundary conditions
  const constrainedDofs: number[] = [];
  supports.forEach(sup => {
    const idx = joints.findIndex(j => j.id === sup.jointId);
    if (idx === -1) return;

    if (sup.type === 'pin') {
      constrainedDofs.push(2 * idx);
      constrainedDofs.push(2 * idx + 1);
    } else if (sup.type === 'roller') {
      // Roller on horizontal floor constraints vertical Y DOF
      constrainedDofs.push(2 * idx + 1);
    }
  });

  // Apply constraints (Penalty or row modification)
  constrainedDofs.forEach(dof => {
    for (let c = 0; c < ndof; c++) {
      K[dof][c] = 0;
    }
    K[dof][dof] = 1;
    F[dof] = 0;
  });

  // Solve system K * u = F
  let displacements = new Array(ndof).fill(0);
  try {
    displacements = solveLinearSystem(K, F);
  } catch (err) {
    return { success: false, error: 'The truss is kinematically unstable. Check constraint layout.' };
  }

  // Calculate member forces
  const memberForces = members.map(mem => {
    const idxA = joints.findIndex(j => j.id === mem.jointAId);
    const idxB = joints.findIndex(j => j.id === mem.jointBId);
    const jA = joints[idxA];
    const jB = joints[idxB];
    const dx = jB.x - jA.x;
    const dy = jB.y - jA.y;
    const L = Math.sqrt(dx * dx + dy * dy);

    if (L < 0.05) return { force: 0, type: 'Zero-Force', len: L };

    const c = dx / L;
    const s = dy / L;

    const uA_x = displacements[2 * idxA];
    const uA_y = displacements[2 * idxA + 1];
    const uB_x = displacements[2 * idxB];
    const uB_y = displacements[2 * idxB + 1];

    // Force = (AE/L) * ((uB_x - uA_x)*c + (uB_y - uA_y)*s)
    const force = (AE / L) * ((uB_x - uA_x) * c + (uB_y - uA_y) * s);
    const type = force > 0.05 ? 'Tension' : force < -0.05 ? 'Compression' : 'Zero-Force';

    return {
      force: Math.abs(force),
      rawForce: force,
      type,
      len: L
    };
  });

  // Calculate reactions R = K_orig * u - F_orig
  const reactions = new Array(ndof).fill(0);
  for (let r = 0; r < ndof; r++) {
    let sum = 0;
    for (let c = 0; c < ndof; c++) {
      sum += K_orig[r][c] * displacements[c];
    }
    // original loads
    let origLoad = 0;
    const jointIdx = Math.floor(r / 2);
    const isY = r % 2 === 1;
    const loadObj = loads.find(l => l.jointId === joints[jointIdx].id);
    if (loadObj) {
      origLoad = isY ? loadObj.fy : loadObj.fx;
    }
    reactions[r] = sum - origLoad;
  }

  const reactionResults = joints.map((j, idx) => {
    const rx = reactions[2 * idx];
    const ry = reactions[2 * idx + 1];
    return {
      jointId: j.id,
      rx: Math.abs(rx) > 0.01 ? rx : 0,
      ry: Math.abs(ry) > 0.01 ? ry : 0
    };
  });

  return {
    success: true,
    memberForces,
    reactionResults,
    displacements
  };
}

function solveLinearSystem(K: number[][], F: number[]): number[] {
  const n = F.length;
  const A = K.map((row, i) => [...row, F[i]]);
  for (let i = 0; i < n; i++) {
    // find pivot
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

function lineIntersection(
  p1x: number, p1y: number, p2x: number, p2y: number,
  q1x: number, q1y: number, q2x: number, q2y: number
) {
  const d = (p2x - p1x) * (q2y - q1y) - (p2y - p1y) * (q2x - q1x);
  if (Math.abs(d) < 1e-9) return null;
  
  const u = ((q1x - p1x) * (p2y - p1y) - (q1y - p1y) * (p2x - p1x)) / d;
  const t = ((q1x - p1x) * (q2y - q1y) - (q1y - p1y) * (q2x - q1x)) / d;
  
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return {
      x: p1x + t * (p2x - p1x),
      y: p1y + t * (p2y - p1y)
    };
  }
  return null;
}

export const Trusses: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'solver' | 'catalog'>('solver');
  
  // Truss elements
  const [joints, setJoints] = useState<Joint[]>([
    { id: 'j0', name: 'A', x: 0, y: 0 },
    { id: 'j1', name: 'B', x: 4, y: 0 },
    { id: 'j2', name: 'C', x: 8, y: 0 },
    { id: 'j3', name: 'D', x: 2, y: 3.46 },
    { id: 'j4', name: 'E', x: 6, y: 3.46 }
  ]);
  const [members, setMembers] = useState<Member[]>([
    { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
    { id: 'm1', jointAId: 'j1', jointBId: 'j2' },
    { id: 'm2', jointAId: 'j3', jointBId: 'j4' },
    { id: 'm3', jointAId: 'j0', jointBId: 'j3' },
    { id: 'm4', jointAId: 'j3', jointBId: 'j1' },
    { id: 'm5', jointAId: 'j1', jointBId: 'j4' },
    { id: 'm6', jointAId: 'j4', jointBId: 'j2' }
  ]);
  const [supports, setSupports] = useState<Support[]>([
    { jointId: 'j0', type: 'pin' },
    { jointId: 'j2', type: 'roller' }
  ]);
  const [loads, setLoads] = useState<TrussLoad[]>([
    { jointId: 'j1', fx: 0, fy: -40 }
  ]);

  // Selected elements
  const [selectedJointId, setSelectedJointId] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  
  // Toolbar states
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [toolMode, setToolMode] = useState<'select' | 'joint' | 'member' | 'pin' | 'roller' | 'cut'>('select');
  const [cutLine, setCutLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [drawCutStart, setDrawCutStart] = useState<{ x: number; y: number } | null>(null);
  const [drawCutEnd, setDrawCutEnd] = useState<{ x: number; y: number } | null>(null);

  // Input states for sidebar
  const [loadInputX, setLoadInputX] = useState<string>('0');
  const [loadInputY, setLoadInputY] = useState<string>('-40');

  // Undo/Redo stack
  const [history, setHistory] = useState<any[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Zoom/Pan states
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 40, y: 150 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Dragging joints states
  const [draggedJointId, setDraggedJointId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const baseScale = 30; // 30px per meter

  // Save current state for undo/redo
  const pushState = (
    newJoints: Joint[],
    newMembers: Member[],
    newSupports: Support[],
    newLoads: TrussLoad[]
  ) => {
    const state = {
      joints: JSON.parse(JSON.stringify(newJoints)),
      members: JSON.parse(JSON.stringify(newMembers)),
      supports: JSON.parse(JSON.stringify(newSupports)),
      loads: JSON.parse(JSON.stringify(newLoads))
    };
    const newHist = history.slice(0, historyIndex + 1);
    setHistory([...newHist, state]);
    setHistoryIndex(newHist.length);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const idx = historyIndex - 1;
      const state = history[idx];
      setJoints(state.joints);
      setMembers(state.members);
      setSupports(state.supports);
      setLoads(state.loads);
      setHistoryIndex(idx);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const idx = historyIndex + 1;
      const state = history[idx];
      setJoints(state.joints);
      setMembers(state.members);
      setSupports(state.supports);
      setLoads(state.loads);
      setHistoryIndex(idx);
    }
  };

  // Initialize history
  useEffect(() => {
    pushState(joints, members, supports, loads);
  }, []);

  const handleReset = () => {
    const defJoints = [
      { id: 'j0', name: 'A', x: 0, y: 0 },
      { id: 'j1', name: 'B', x: 4, y: 0 },
      { id: 'j2', name: 'C', x: 8, y: 0 },
      { id: 'j3', name: 'D', x: 2, y: 3.46 },
      { id: 'j4', name: 'E', x: 6, y: 3.46 }
    ];
    const defMembers = [
      { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
      { id: 'm1', jointAId: 'j1', jointBId: 'j2' },
      { id: 'm2', jointAId: 'j3', jointBId: 'j4' },
      { id: 'm3', jointAId: 'j0', jointBId: 'j3' },
      { id: 'm4', jointAId: 'j3', jointBId: 'j1' },
      { id: 'm5', jointAId: 'j1', jointBId: 'j4' },
      { id: 'm6', jointAId: 'j4', jointBId: 'j2' }
    ];
    const defSupports = [
      { jointId: 'j0', type: 'pin' as const },
      { jointId: 'j2', type: 'roller' as const }
    ];
    const defLoads = [
      { jointId: 'j1', fx: 0, fy: -40 }
    ];
    setJoints(defJoints);
    setMembers(defMembers);
    setSupports(defSupports);
    setLoads(defLoads);
    setCutLine(null);
    pushState(defJoints, defMembers, defSupports, defLoads);
  };

  const handleTryExample = () => {
    // Howe Truss Preset
    const expJoints = [
      { id: 'j0', name: 'A', x: 0, y: 0 },
      { id: 'j1', name: 'B', x: 3, y: 0 },
      { id: 'j2', name: 'C', x: 6, y: 0 },
      { id: 'j3', name: 'D', x: 3, y: 3 }
    ];
    const expMembers = [
      { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
      { id: 'm1', jointAId: 'j1', jointBId: 'j2' },
      { id: 'm2', jointAId: 'j0', jointBId: 'j3' },
      { id: 'm3', jointAId: 'j1', jointBId: 'j3' },
      { id: 'm4', jointAId: 'j3', jointBId: 'j2' }
    ];
    const expSupports = [
      { jointId: 'j0', type: 'pin' as const },
      { jointId: 'j2', type: 'roller' as const }
    ];
    const expLoads = [
      { jointId: 'j3', fx: 15, fy: -30 }
    ];
    setJoints(expJoints);
    setMembers(expMembers);
    setSupports(expSupports);
    setLoads(expLoads);
    setCutLine(null);
    pushState(expJoints, expMembers, expSupports, expLoads);
  };

  // Run Solver Engine
  const solved = useMemo(() => {
    return solveTruss(joints, members, supports, loads);
  }, [joints, members, supports, loads]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - TRUSS SOLVER REPORT\n`;
    text += `====================================\n\n`;

    text += `JOINTS:\n`;
    joints.forEach((j) => {
      const support = supports.find(s => s.jointId === j.id);
      const load = loads.find(l => l.jointId === j.id);
      const supText = support ? ` [Support: ${support.type}]` : '';
      const loadText = load ? ` [Load: Fx=${load.fx}kN, Fy=${load.fy}kN]` : '';
      text += `- Joint ${j.name}: Coords = (${j.x}, ${j.y}) m${supText}${loadText}\n`;
    });

    text += `\nMEMBERS:\n`;
    members.forEach((m, idx) => {
      const jA = joints.find(j => j.id === m.jointAId);
      const jB = joints.find(j => j.id === m.jointBId);
      if (jA && jB) {
        text += `- Member ${idx + 1} (${jA.name}-${jB.name}): Length = ${(Math.sqrt((jB.x - jA.x)**2 + (jB.y - jA.y)**2)).toFixed(2)} m\n`;
      }
    });

    if (solved && solved.success) {
      const reactionResults = (solved as any).reactionResults || [];
      const memberForces = (solved as any).memberForces || [];
      text += `\nSOLVER RESULTS:\n`;
      text += `----------------\n`;
      text += `REACTIONS:\n`;
      reactionResults.forEach((r: any) => {
        const j = joints.find(jNode => jNode.id === r.jointId);
        if (j && (Math.abs(r.rx) > 0.01 || Math.abs(r.ry) > 0.01)) {
          text += `- Reaction at Joint ${j.name}: Rx = ${r.rx.toFixed(2)} kN, Ry = ${r.ry.toFixed(2)} kN\n`;
        }
      });

      text += `\nMEMBER INTERNAL FORCES:\n`;
      members.forEach((m, idx) => {
        const jA = joints.find(j => j.id === m.jointAId);
        const jB = joints.find(j => j.id === m.jointBId);
        const forceInfo = memberForces[idx];
        if (jA && jB && forceInfo) {
          text += `- Member ${jA.name}-${jB.name}: Force = ${forceInfo.force.toFixed(2)} kN (${forceInfo.type})\n`;
        }
      });
    } else {
      text += `\nSTATUS: Truss solver has unresolved instability or configurations.\n`;
    }

    return text;
  }, [joints, members, supports, loads, solved]);

  // Convert client cursor coords to Grid coords (pan & zoom inverted)
  const getGridCoords = (clientX: number, clientY: number) => {
    const scale = zoom * baseScale;
    const x = (clientX - pan.x) / scale;
    // Y points upward in engineering mechanics grids, so we invert Y visually
    const y = -(clientY - pan.y) / scale;
    
    if (snapEnabled) {
      return {
        x: Math.round(x * 2) / 2, // snap to 0.5m
        y: Math.round(y * 2) / 2
      };
    }
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  };

  // Convert Grid coords to client SVG screen pixels
  const getScreenCoords = (x: number, y: number) => {
    const scale = zoom * baseScale;
    return {
      x: pan.x + x * scale,
      y: pan.y - y * scale
    };
  };

  // SVG Mouse handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
      return;
    }

    if (e.button === 0) {
      const grid = getGridCoords(clientX, clientY);

      if (toolMode === 'cut') {
        setDrawCutStart({ x: grid.x, y: grid.y });
        setDrawCutEnd({ x: grid.x, y: grid.y });
        return;
      }

      if (toolMode === 'joint') {
        // Add new joint
        const id = 'j' + Date.now();
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const name = letters[joints.length % letters.length] + (joints.length >= letters.length ? Math.floor(joints.length / letters.length) : '');
        const newJoints = [...joints, { id, name, x: grid.x, y: grid.y }];
        setJoints(newJoints);
        pushState(newJoints, members, supports, loads);
        setSelectedJointId(id);
        setToolMode('select');
      } else if (toolMode === 'select') {
        // check if clicked a joint
        let clickedJointId: string | null = null;
        joints.forEach(j => {
          const s = getScreenCoords(j.x, j.y);
          const dist = Math.hypot(clientX - s.x, clientY - s.y);
          if (dist < 10) {
            clickedJointId = j.id;
          }
        });

        if (clickedJointId) {
          setSelectedJointId(clickedJointId);
          setSelectedMemberId(null);
          setDraggedJointId(clickedJointId);
          const jLoad = loads.find(l => l.jointId === clickedJointId);
          setLoadInputX(jLoad ? jLoad.fx.toString() : '0');
          setLoadInputY(jLoad ? jLoad.fy.toString() : '0');
        } else {
          // Check if clicked a member (distance to line segment)
          let clickedMemberId: string | null = null;
          members.forEach(m => {
            const jA = joints.find(j => j.id === m.jointAId);
            const jB = joints.find(j => j.id === m.jointBId);
            if (!jA || !jB) return;
            const sA = getScreenCoords(jA.x, jA.y);
            const sB = getScreenCoords(jB.x, jB.y);

            // Distance from point to line segment
            const l2 = Math.pow(sB.x - sA.x, 2) + Math.pow(sB.y - sA.y, 2);
            if (l2 === 0) return;
            let t = ((clientX - sA.x) * (sB.x - sA.x) + (clientY - sA.y) * (sB.y - sA.y)) / l2;
            t = Math.max(0, Math.min(1, t));
            const dist = Math.hypot(clientX - (sA.x + t * (sB.x - sA.x)), clientY - (sA.y + t * (sB.y - sA.y)));
            if (dist < 8) {
              clickedMemberId = m.id;
            }
          });

          if (clickedMemberId) {
            setSelectedMemberId(clickedMemberId);
            setSelectedJointId(null);
          } else {
            setSelectedJointId(null);
            setSelectedMemberId(null);
          }
        }
      } else if (toolMode === 'member') {
        let clickedJointId: string | null = null;
        joints.forEach(j => {
          const s = getScreenCoords(j.x, j.y);
          const dist = Math.hypot(clientX - s.x, clientY - s.y);
          if (dist < 10) clickedJointId = j.id;
        });

        if (clickedJointId) {
          if (selectedJointId && selectedJointId !== clickedJointId) {
            // Add member
            const exists = members.some(m => 
              (m.jointAId === selectedJointId && m.jointBId === clickedJointId) ||
              (m.jointAId === clickedJointId && m.jointBId === selectedJointId)
            );
            if (!exists) {
              const id = 'm' + Date.now();
              const newMembers = [...members, { id, jointAId: selectedJointId, jointBId: clickedJointId }];
              setMembers(newMembers);
              pushState(joints, newMembers, supports, loads);
            }
            setSelectedJointId(null);
            setToolMode('select');
          } else {
            setSelectedJointId(clickedJointId);
          }
        }
      } else if (toolMode === 'pin' || toolMode === 'roller') {
        let clickedJointId: string | null = null;
        joints.forEach(j => {
          const s = getScreenCoords(j.x, j.y);
          const dist = Math.hypot(clientX - s.x, clientY - s.y);
          if (dist < 10) clickedJointId = j.id;
        });

        if (clickedJointId) {
          const newSupports = supports.filter(s => s.jointId !== clickedJointId);
          newSupports.push({ jointId: clickedJointId, type: toolMode });
          setSupports(newSupports);
          pushState(joints, members, newSupports, loads);
          setToolMode('select');
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    if (isPanning) {
      setPan({
        x: clientX - panStart.x,
        y: clientY - panStart.y
      });
    } else if (toolMode === 'cut' && drawCutStart) {
      const grid = getGridCoords(clientX, clientY);
      setDrawCutEnd({ x: grid.x, y: grid.y });
    } else if (draggedJointId) {
      const grid = getGridCoords(clientX, clientY);
      const newJoints = joints.map(j => {
        if (j.id === draggedJointId) {
          return { ...j, x: grid.x, y: grid.y };
        }
        return j;
      });
      setJoints(newJoints);
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (toolMode === 'cut' && drawCutStart && drawCutEnd) {
      setCutLine({
        x1: drawCutStart.x,
        y1: drawCutStart.y,
        x2: drawCutEnd.x,
        y2: drawCutEnd.y
      });
      setDrawCutStart(null);
      setDrawCutEnd(null);
      setToolMode('select');
    }
    if (draggedJointId) {
      setDraggedJointId(null);
      pushState(joints, members, supports, loads);
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom(z => Math.max(0.5, Math.min(6, z * factor)));
  };

  // Keyboard delete support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedJointId) {
          // Delete joint, connected members, supports, and loads
          const newJoints = joints.filter(j => j.id !== selectedJointId);
          const newMembers = members.filter(m => m.jointAId !== selectedJointId && m.jointBId !== selectedJointId);
          const newSupports = supports.filter(s => s.jointId !== selectedJointId);
          const newLoads = loads.filter(l => l.jointId !== selectedJointId);
          setJoints(newJoints);
          setMembers(newMembers);
          setSupports(newSupports);
          setLoads(newLoads);
          setSelectedJointId(null);
          pushState(newJoints, newMembers, newSupports, newLoads);
        } else if (selectedMemberId) {
          const newMembers = members.filter(m => m.id !== selectedMemberId);
          setMembers(newMembers);
          setSelectedMemberId(null);
          pushState(joints, newMembers, supports, loads);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedJointId, selectedMemberId, joints, members, supports, loads]);

  // Sidebar changes
  const applyJointLoads = () => {
    if (!selectedJointId) return;
    const fxVal = parseFloat(loadInputX) || 0;
    const fyVal = parseFloat(loadInputY) || 0;

    const newLoads = loads.filter(l => l.jointId !== selectedJointId);
    if (fxVal !== 0 || fyVal !== 0) {
      newLoads.push({ jointId: selectedJointId, fx: fxVal, fy: fyVal });
    }
    setLoads(newLoads);
    pushState(joints, members, supports, newLoads);
  };

  const removeSupport = () => {
    if (!selectedJointId) return;
    const newSupports = supports.filter(s => s.jointId !== selectedJointId);
    setSupports(newSupports);
    pushState(joints, members, newSupports, loads);
  };

  const removeLoads = () => {
    if (!selectedJointId) return;
    const newLoads = loads.filter(l => l.jointId !== selectedJointId);
    setLoads(newLoads);
    pushState(joints, members, supports, newLoads);
  };

  // Render SVG Grid Lines
  const gridLines = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const scale = zoom * baseScale;
    
    // Grid bounds
    const minX = -20;
    const maxX = 30;
    const minY = -15;
    const maxY = 20;

    for (let x = minX; x <= maxX; x += 1) {
      const sx = pan.x + x * scale;
      const isMajor = x % 5 === 0;
      lines.push(
        <line
          key={`gx-${x}`}
          x1={sx} y1={0} x2={800} y2={450}
          stroke={isMajor ? '#cbd5e1' : '#f1f5f9'}
          strokeWidth={isMajor ? 1.5 : 0.5}
          className="stroke-slate-200 dark:stroke-slate-800"
          opacity={isMajor ? 0.75 : 0.4}
        />
      );
    }

    for (let y = minY; y <= maxY; y += 1) {
      const sy = pan.y - y * scale;
      const isMajor = y % 5 === 0;
      lines.push(
        <line
          key={`gy-${y}`}
          x1={0} y1={sy} x2={800} y2={sy}
          stroke={isMajor ? '#cbd5e1' : '#f1f5f9'}
          strokeWidth={isMajor ? 1.5 : 0.5}
          className="stroke-slate-200 dark:stroke-slate-800"
          opacity={isMajor ? 0.75 : 0.4}
        />
      );
    }

    return lines;
  }, [pan, zoom]);

  const intersectedMembers = useMemo(() => {
    if (!cutLine) return [];
    const results: { member: Member; index: number; intersectPoint: { x: number; y: number } }[] = [];
    members.forEach((m, idx) => {
      const jA = joints.find(j => j.id === m.jointAId);
      const jB = joints.find(j => j.id === m.jointBId);
      if (jA && jB) {
        const pt = lineIntersection(
          jA.x, jA.y, jB.x, jB.y,
          cutLine.x1, cutLine.y1, cutLine.x2, cutLine.y2
        );
        if (pt) {
          results.push({ member: m, index: idx, intersectPoint: pt });
        }
      }
    });
    return results;
  }, [cutLine, members, joints]);

  // Solver Steps & LaTeX Equations Generation
  const mathSteps = useMemo(() => {
    if (!solved.success || !solved.memberForces || !solved.reactionResults) return [];

    const solvedMembersMap = new Set<string>();
    const jointSteps: string[] = [];
    
    // Find pin joint and roller joint for reaction equations
    const pinSup = supports.find(s => s.type === 'pin');
    const rollerSup = supports.find(s => s.type === 'roller');
    const pinJoint = pinSup ? joints.find(j => j.id === pinSup.jointId) : null;
    const rollerJoint = rollerSup ? joints.find(j => j.id === rollerSup.jointId) : null;

    if (pinJoint && rollerJoint && solved.reactionResults) {
      const pinReaction = solved.reactionResults.find(r => r.jointId === pinJoint.id);
      const rollerReaction = solved.reactionResults.find(r => r.jointId === rollerJoint.id);
      if (pinReaction && rollerReaction) {
        jointSteps.push(String.raw`\textbf{Step 1: Global Equilibrium (Reactions)}`);
        jointSteps.push(String.raw`\Sigma F_x = 0 \implies R_{${pinJoint.name}x} + \Sigma P_x = 0 \implies R_{${pinJoint.name}x} = ${pinReaction.rx.toFixed(2)} \text{ kN}`);
        jointSteps.push(String.raw`\Sigma M_{${pinJoint.name}} = 0 \implies R_{${rollerJoint.name}y}(${(rollerJoint.x - pinJoint.x).toFixed(1)}) + \Sigma M_{\text{loads},${pinJoint.name}} = 0 \implies R_{${rollerJoint.name}y} = ${rollerReaction.ry.toFixed(2)} \text{ kN}`);
        jointSteps.push(String.raw`\Sigma F_y = 0 \implies R_{${pinJoint.name}y} + R_{${rollerJoint.name}y} + \Sigma P_y = 0 \implies R_{${pinJoint.name}y} = ${pinReaction.ry.toFixed(2)} \text{ kN}`);
      }
    }

    const maxIterations = 30;
    let iteration = 0;
    const solvedJointsSet = new Set<string>();

    while (solvedMembersMap.size < members.length && iteration < maxIterations) {
      iteration++;
      let bestJoint: Joint | null = null;
      let unsolvedForBest: { member: Member; other: Joint; idx: number }[] = [];

      for (const joint of joints) {
        const connected: { member: Member; other: Joint; idx: number }[] = [];
        members.forEach((m, idx) => {
          if (m.jointAId === joint.id) {
            const other = joints.find(j => j.id === m.jointBId);
            if (other) connected.push({ member: m, other, idx });
          } else if (m.jointBId === joint.id) {
            const other = joints.find(j => j.id === m.jointAId);
            if (other) connected.push({ member: m, other, idx });
          }
        });

        const unsolved = connected.filter(c => !solvedMembersMap.has(c.member.id));
        if (unsolved.length > 0 && unsolved.length <= 2 && !solvedJointsSet.has(joint.id)) {
          bestJoint = joint;
          unsolvedForBest = unsolved;
          break;
        }
      }

      if (!bestJoint) {
        for (const joint of joints) {
          if (!solvedJointsSet.has(joint.id)) {
            const connected: { member: Member; other: Joint; idx: number }[] = [];
            members.forEach((m, idx) => {
              if (m.jointAId === joint.id || m.jointBId === joint.id) {
                const other = joints.find(j => j.id === (m.jointAId === joint.id ? m.jointBId : m.jointAId));
                if (other) connected.push({ member: m, other, idx });
              }
            });
            const unsolved = connected.filter(c => !solvedMembersMap.has(c.member.id));
            if (unsolved.length > 0) {
              bestJoint = joint;
              unsolvedForBest = unsolved;
              break;
            }
          }
        }
      }

      if (bestJoint) {
        solvedJointsSet.add(bestJoint.id);
        const jName = bestJoint.name;
        jointSteps.push(String.raw`\textbf{Joint ${jName} Equilibrium:}`);
        
        const loadObj = loads.find(l => l.jointId === bestJoint!.id);
        const reactObj = solved.reactionResults.find(r => r.jointId === bestJoint!.id);
        
        const extX = (loadObj?.fx || 0) + (reactObj?.rx || 0);
        const extY = (loadObj?.fy || 0) + (reactObj?.ry || 0);

        if (unsolvedForBest.length === 1) {
          const { member, other, idx } = unsolvedForBest[0];
          const forceInfo = solved.memberForces[idx];
          const forceVal = forceInfo ? forceInfo.force : 0;
          const fType = forceInfo ? forceInfo.type : 'Zero-Force';
          
          const dx = other.x - bestJoint.x;
          const dy = other.y - bestJoint.y;
          const len = Math.hypot(dx, dy) || 1;
          const sinVal = dy / len;

          jointSteps.push(String.raw`\Sigma F_y = 0 \implies ${extY.toFixed(1)} + F_{${jName}${other.name}} \cdot (${sinVal.toFixed(2)}) + \Sigma F_{\text{known},y} = 0 \implies F_{${jName}${other.name}} = ${forceVal.toFixed(2)} \text{ kN} \quad (${fType})`);
          solvedMembersMap.add(member.id);
        } else if (unsolvedForBest.length === 2) {
          const m1 = unsolvedForBest[0];
          const m2 = unsolvedForBest[1];
          
          const forceInfo1 = solved.memberForces[m1.idx];
          const forceInfo2 = solved.memberForces[m2.idx];
          
          const fVal1 = forceInfo1 ? forceInfo1.force : 0;
          const fVal2 = forceInfo2 ? forceInfo2.force : 0;
          const type1 = forceInfo1 ? forceInfo1.type : 'Zero-Force';
          const type2 = forceInfo2 ? forceInfo2.type : 'Zero-Force';

          const dx1 = m1.other.x - bestJoint.x;
          const dy1 = m1.other.y - bestJoint.y;
          const len1 = Math.hypot(dx1, dy1) || 1;
          const c1 = dx1 / len1;
          const s1 = dy1 / len1;

          const dx2 = m2.other.x - bestJoint.x;
          const dy2 = m2.other.y - bestJoint.y;
          const len2 = Math.hypot(dx2, dy2) || 1;
          const c2 = dx2 / len2;
          const s2 = dy2 / len2;

          jointSteps.push(String.raw`\text{Solve concurrent equations:}`);
          jointSteps.push(String.raw`\Sigma F_x = 0 \implies F_{${jName}${m1.other.name}}(${c1.toFixed(2)}) + F_{${jName}${m2.other.name}}(${c2.toFixed(2)}) + ${extX.toFixed(1)} + \Sigma F_{\text{known},x} = 0`);
          jointSteps.push(String.raw`\Sigma F_y = 0 \implies F_{${jName}${m1.other.name}}(${s1.toFixed(2)}) + F_{${jName}${m2.other.name}}(${s2.toFixed(2)}) + ${extY.toFixed(1)} + \Sigma F_{\text{known},y} = 0`);
          jointSteps.push(String.raw`\implies F_{${jName}${m1.other.name}} = ${fVal1.toFixed(2)} \text{ kN} \text{ (${type1})}, \quad F_{${jName}${m2.other.name}} = ${fVal2.toFixed(2)} \text{ kN} \text{ (${type2})}`);

          solvedMembersMap.add(m1.member.id);
          solvedMembersMap.add(m2.member.id);
        }
      } else {
        break;
      }
    }

    return jointSteps;
  }, [solved, joints, members, supports, loads]);

  // Joint Equilibrium breakdown for selected joint
  const jointEquilibriumText = useMemo(() => {
    if (!selectedJointId || !solved.success || !solved.memberForces || !solved.reactionResults) return null;
    const j = joints.find(joint => joint.id === selectedJointId);
    if (!j) return null;

    // Find all members connected to this joint
    const connected: { member: Member; otherJoint: Joint; forceVal: number; forceType: string; isStart: boolean }[] = [];
    members.forEach((m, idx) => {
      const forceInfo = solved.memberForces?.[idx];
      if (m.jointAId === selectedJointId) {
        const other = joints.find(joint => joint.id === m.jointBId);
        if (other && forceInfo) connected.push({ member: m, otherJoint: other, forceVal: forceInfo.rawForce ?? 0, forceType: forceInfo.type, isStart: true });
      } else if (m.jointBId === selectedJointId) {
        const other = joints.find(joint => joint.id === m.jointAId);
        if (other && forceInfo) connected.push({ member: m, otherJoint: other, forceVal: forceInfo.rawForce ?? 0, forceType: forceInfo.type, isStart: false });
      }
    });

    const activeLoad = loads.find(l => l.jointId === selectedJointId);
    const activeReact = solved.reactionResults.find(r => r.jointId === selectedJointId);

    return (
      <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-mono">
        <span className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px]">
          Equilibrium of Joint {j.name}
        </span>
        <div className="space-y-1">
          <div>Applied Load: <Latex formula={String.raw`P = (${activeLoad?.fx || 0})\hat{i} + (${activeLoad?.fy || 0})\hat{j} \text{ kN}`} /></div>
          {activeReact && (
            <div>Support Reaction: <Latex formula={String.raw`R = (${activeReact.rx.toFixed(1)})\hat{i} + (${activeReact.ry.toFixed(1)})\hat{j} \text{ kN}`} /></div>
          )}
        </div>
        <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <span className="block font-semibold text-slate-550 mb-1.5">Member Force Balance (Joint {j.name}):</span>
          {connected.map((c, idx) => {
            const dx = c.otherJoint.x - j.x;
            const dy = c.otherJoint.y - j.y;
            const len = Math.hypot(dx, dy);
            const cosVal = dx / len;
            const sinVal = dy / len;
            const forceSign = c.forceType === 'Tension' ? 'pulling' : c.forceType === 'Compression' ? 'pushing' : 'none';

            return (
              <div key={idx} className="p-1.5 bg-white dark:bg-slate-950 rounded border border-slate-100 dark:border-slate-850 mt-1">
                <span className="font-bold text-indigo-650 dark:text-indigo-400">Force in Member {j.name}{c.otherJoint.name}:</span>
                <div className="mt-0.5 text-slate-450">
                  <Latex formula={String.raw`F_{${j.name}${c.otherJoint.name}} = ${Math.abs(c.forceVal).toFixed(2)} \text{ kN} \quad (${c.forceType})`} />
                </div>
                <div className="text-[10px] text-slate-400">
                  Acts at: <Latex formula={String.raw`\cos\theta = ${cosVal.toFixed(3)}, \sin\theta = ${sinVal.toFixed(3)}`} /> ({forceSign})
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }, [selectedJointId, solved, joints, members, loads]);

  const drawDiagram = () => {
    return (
      <div className="relative w-full h-[320px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-inner">
        <style>{`
          @keyframes flow-tension {
            to { stroke-dashoffset: -20; }
          }
          @keyframes flow-compression {
            to { stroke-dashoffset: 20; }
          }
          .flow-tension-line {
            animation: flow-tension 1.2s linear infinite;
          }
          .flow-compression-line {
            animation: flow-compression 1.2s linear infinite;
          }
        `}</style>
        {/* Navigation / Toolbar Panel inside Canvas */}
        <div className="absolute top-2 left-2 z-10 flex flex-wrap items-center gap-1 bg-white/95 dark:bg-slate-900/95 p-1 rounded-xl shadow border border-slate-200 dark:border-slate-850 text-xs">
          {[
            { id: 'select', label: 'Select' },
            { id: 'joint', label: '+ Joint' },
            { id: 'member', label: '+ Member' },
            { id: 'pin', label: 'Pin Sup' },
            { id: 'roller', label: 'Roller Sup' },
            { id: 'cut', label: '✂ Section Cut' }
          ].map(item => (
            <button
              key={item.id}
              onClick={() => setToolMode(item.id as any)}
              className={`px-2 py-1 rounded-lg font-bold transition-colors ${
                toolMode === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-655 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="w-px h-4 bg-slate-250 dark:bg-slate-800 mx-1" />
          <button onClick={handleUndo} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Undo className="w-3.5 h-3.5" /></button>
          <button onClick={handleRedo} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Redo className="w-3.5 h-3.5" /></button>
          <button onClick={handleReset} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><RotateCcw className="w-3.5 h-3.5" /></button>
        </div>

        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 p-1 rounded-xl shadow border border-slate-200 dark:border-slate-850 text-xs">
          <button onClick={() => setZoom(z => Math.min(5, z * 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><ZoomIn className="w-4 h-4" /></button>
          <button onClick={() => setZoom(z => Math.max(0.5, z / 1.25))} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><ZoomOut className="w-4 h-4" /></button>
          <label className="flex items-center gap-1 cursor-pointer font-semibold text-slate-500 ml-1">
            <input type="checkbox" checked={snapEnabled} onChange={(e) => setSnapEnabled(e.target.checked)} className="rounded text-indigo-650" />
            <span>Snap 0.5m</span>
          </label>
        </div>

        {/* Dynamic Warning Badge */}
        {!solved.success && (
          <div className="absolute bottom-2 left-2 z-10 px-3 py-1.5 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-450 border border-rose-250 dark:border-rose-900 rounded-lg text-[10px] font-bold max-w-[220px]">
            {solved.error}
          </div>
        )}

        <svg
          ref={svgRef}
          className="w-full h-full cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Grid lines */}
          {gridLines}

          {/* Coordinate Origin Crosshair */}
          <circle cx={pan.x} cy={pan.y} r="3" fill="#cbd5e1" className="dark:fill-slate-800" />

          {/* Truss members */}
          {members.map((m, idx) => {
            const jA = joints.find(j => j.id === m.jointAId);
            const jB = joints.find(j => j.id === m.jointBId);
            if (!jA || !jB) return null;

            const sA = getScreenCoords(jA.x, jA.y);
            const sB = getScreenCoords(jB.x, jB.y);

            const isSelected = selectedMemberId === m.id;
            
            // Member color coding based on forces
            let strokeColor = '#94a3b8'; // default grey
            let strokeWidth = isSelected ? 4 : 2;

            if (solved.success && solved.memberForces) {
              const forceInfo = solved.memberForces[idx];
              if (forceInfo) {
                if (forceInfo.type === 'Tension') {
                  strokeColor = '#3b82f6'; // blue
                  strokeWidth += Math.min(6, forceInfo.force / 10);
                } else if (forceInfo.type === 'Compression') {
                  strokeColor = '#ef4444'; // red
                  strokeWidth += Math.min(6, forceInfo.force / 10);
                } else {
                  strokeColor = '#94a3b8'; // gray
                }
              }
            }

            const isCut = intersectedMembers.some(im => im.member.id === m.id);
            let showFlow = false;
            let flowClass = '';
            if (solved.success && solved.memberForces) {
              const forceInfo = solved.memberForces[idx];
              if (forceInfo && forceInfo.force > 0.05) {
                showFlow = true;
                flowClass = forceInfo.type === 'Tension' ? 'flow-tension-line' : 'flow-compression-line';
              }
            }

            return (
              <g key={m.id}>
                {isCut && (
                  <line
                    x1={sA.x} y1={sA.y} x2={sB.x} y2={sB.y}
                    stroke="rgba(239, 68, 68, 0.35)"
                    strokeWidth={strokeWidth + 6}
                    strokeLinecap="round"
                    pointerEvents="none"
                  />
                )}
                <line
                  x1={sA.x} y1={sA.y} x2={sB.x} y2={sB.y}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  className="transition-all hover:stroke-indigo-400 cursor-pointer"
                  onClick={() => { setSelectedMemberId(m.id); setSelectedJointId(null); }}
                />
                {showFlow && (
                  <line
                    x1={sA.x} y1={sA.y} x2={sB.x} y2={sB.y}
                    stroke="rgba(255, 255, 255, 0.55)"
                    strokeWidth="1.8"
                    strokeDasharray="4,6"
                    strokeLinecap="round"
                    className={flowClass}
                    pointerEvents="none"
                  />
                )}
                {/* Member Tag Label */}
                <text
                  x={(sA.x + sB.x) / 2} y={(sA.y + sB.y) / 2 - 4}
                  fontSize="8"
                  className="fill-slate-400 font-sans font-bold select-none"
                  textAnchor="middle"
                >
                  M{idx + 1}
                </text>
              </g>
            );
          })}

          {/* Supports rendering */}
          {supports.map(sup => {
            const j = joints.find(joint => joint.id === sup.jointId);
            if (!j) return null;
            const s = getScreenCoords(j.x, j.y);

            if (sup.type === 'pin') {
              return (
                <polygon
                  key={`sup-${sup.jointId}`}
                  points={`${s.x},${s.y} ${s.x - 10},${s.y + 12} ${s.x + 10},${s.y + 12}`}
                  fill="#475569" stroke="#fff" strokeWidth="1"
                />
              );
            } else if (sup.type === 'roller') {
              return (
                <g key={`sup-${sup.jointId}`}>
                  <circle cx={s.x} cy={s.y + 6} r="4" fill="#475569" stroke="#fff" strokeWidth="1" />
                  <line x1={s.x - 10} y1={s.y + 11} x2={s.x + 10} y2={s.y + 11} stroke="#475569" strokeWidth="1.5" />
                </g>
              );
            }
            return null;
          })}

          {/* Reacting forces arrows */}
          {solved.success && solved.reactionResults && solved.reactionResults.map(r => {
            const j = joints.find(joint => joint.id === r.jointId);
            if (!j) return null;
            const s = getScreenCoords(j.x, j.y);

            return (
              <g key={`react-${r.jointId}`} className="pointer-events-none">
                {/* Vertical reaction */}
                {Math.abs(r.ry) > 0.05 && (
                  <g>
                    <line
                      x1={s.x} y1={s.y + (r.ry > 0 ? 30 : -30)} x2={s.x} y2={s.y}
                      stroke="#10b981" strokeWidth="2" strokeDasharray="3,2"
                    />
                    <polygon
                      points={r.ry > 0 
                        ? `${s.x},${s.y} ${s.x - 4},${s.y + 8} ${s.x + 4},${s.y + 8}`
                        : `${s.x},${s.y} ${s.x - 4},${s.y - 8} ${s.x + 4},${s.y - 8}`
                      }
                      fill="#10b981"
                    />
                    <text x={s.x + 6} y={s.y + (r.ry > 0 ? 20 : -20)} fontSize="8" fill="#059669" className="font-sans font-bold">
                      {Math.abs(r.ry).toFixed(1)}kN
                    </text>
                  </g>
                )}
                {/* Horizontal reaction */}
                {Math.abs(r.rx) > 0.05 && (
                  <g>
                    <line
                      x1={s.x + (r.rx > 0 ? 30 : -30)} y1={s.y} x2={s.x} y2={s.y}
                      stroke="#10b981" strokeWidth="2" strokeDasharray="3,2"
                    />
                    <polygon
                      points={r.rx > 0
                        ? `${s.x},${s.y} ${s.x + 8},${s.y - 4} ${s.x + 8},${s.y + 4}`
                        : `${s.x},${s.y} ${s.x - 8},${s.y - 4} ${s.x - 8},${s.y + 4}`
                      }
                      fill="#10b981"
                    />
                    <text x={s.x + (r.rx > 0 ? 15 : -35)} y={s.y - 6} fontSize="8" fill="#059669" className="font-sans font-bold">
                      {Math.abs(r.rx).toFixed(1)}kN
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Applied loads arrows */}
          {loads.map(l => {
            const j = joints.find(joint => joint.id === l.jointId);
            if (!j) return null;
            const s = getScreenCoords(j.x, j.y);

            // Compute angle of load vector
            const angle = Math.atan2(l.fy, l.fx);
            const len = 35;
            const arrowEndX = s.x - len * Math.cos(angle);
            const arrowEndY = s.y + len * Math.sin(angle); // Screen Y goes down

            return (
              <g key={`load-${l.jointId}`}>
                <line x1={arrowEndX} y1={arrowEndY} x2={s.x} y2={s.y} stroke="#e11d48" strokeWidth="2.5" />
                <polygon
                  points={`${s.x},${s.y} ${s.x - 7 * Math.cos(angle - 0.35)},${s.y + 7 * Math.sin(angle - 0.35)} ${s.x - 7 * Math.cos(angle + 0.35)},${s.y + 7 * Math.sin(angle + 0.35)}`}
                  fill="#e11d48"
                />
                <text x={arrowEndX} y={arrowEndY - 4} fontSize="8.5" className="fill-rose-600 font-sans font-bold" textAnchor="middle">
                  {Math.hypot(l.fx, l.fy).toFixed(0)}kN
                </text>
              </g>
            );
          })}

          {/* Truss joints (draw last) */}
          {joints.map(j => {
            const s = getScreenCoords(j.x, j.y);
            const isSelected = selectedJointId === j.id;

            return (
              <g key={j.id} className="group cursor-move">
                <circle
                  cx={s.x} cy={s.y} r={isSelected ? '6.5' : '5'}
                  className={`stroke-white stroke-2 ${
                    isSelected ? 'fill-amber-500' : 'fill-slate-800 group-hover:fill-indigo-500'
                  }`}
                />
                <text
                  x={s.x} y={s.y - 9}
                  fontSize="10"
                  className="fill-slate-900 dark:fill-slate-100 font-sans font-black select-none"
                  textAnchor="middle"
                >
                  {j.name}
                </text>
              </g>
            );
          })}

          {/* Section Cut Line rendering */}
          {cutLine && (() => {
            const s1 = getScreenCoords(cutLine.x1, cutLine.y1);
            const s2 = getScreenCoords(cutLine.x2, cutLine.y2);
            return (
              <g>
                <line
                  x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y}
                  stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="6,4"
                />
                <circle cx={s1.x} cy={s1.y} r="4" fill="#f43f5e" />
                <circle cx={s2.x} cy={s2.y} r="4" fill="#f43f5e" />
                <text x={s2.x + 8} y={s2.y + 3} fontSize="9.5" fontWeight="bold" className="fill-rose-500 font-sans">
                  Cut S-S
                </text>
              </g>
            );
          })()}

          {drawCutStart && drawCutEnd && (() => {
            const s1 = getScreenCoords(drawCutStart.x, drawCutStart.y);
            const s2 = getScreenCoords(drawCutEnd.x, drawCutEnd.y);
            return (
              <line
                x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y}
                stroke="#f43f5e" strokeWidth="2" strokeDasharray="4,4"
                opacity="0.8"
              />
            );
          })()}
        </svg>
      </div>
    );
  };

  const resultUI = (
    <div className="space-y-4">
      {selectedJointId ? (
        jointEquilibriumText || (
          <div className="text-xs text-slate-500">No member force data loaded. Verify stability constraints.</div>
        )
      ) : (
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 space-y-2">
          <span className="block text-xs font-bold text-slate-450 uppercase tracking-wider">Truss Forces Summary</span>
          {solved.success ? (
            <div className="max-h-[140px] overflow-y-auto space-y-1 text-xs font-mono">
              {members.map((m, idx) => {
                const fInfo = solved.memberForces?.[idx];
                const jA = joints.find(j => j.id === m.jointAId);
                const jB = joints.find(j => j.id === m.jointBId);
                if (!jA || !jB || !fInfo) return null;
                const badgeColor = fInfo.type === 'Tension' 
                  ? 'text-blue-600 dark:text-blue-400' 
                  : fInfo.type === 'Compression' 
                    ? 'text-red-600 dark:text-red-400' 
                    : 'text-slate-500';
                return (
                  <div key={m.id} className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-900">
                    <span>Member {jA.name}{jB.name}</span>
                    <span className={`font-bold ${badgeColor}`}>{fInfo.force.toFixed(1)} kN ({fInfo.type})</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <span className="text-xs text-rose-500 font-bold block">{solved.error}</span>
          )}
        </div>
      )}
    </div>
  );

  const solutionUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-3">
        <span className="block font-bold text-slate-655 dark:text-slate-455 uppercase tracking-wider text-[10px]">
          Reaction & Internal Force Solvers
        </span>
        <div className="space-y-2">
          {mathSteps.length > 0 ? (
            mathSteps.map((step, idx) => (
              <div key={idx} className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <Latex formula={step} />
              </div>
            ))
          ) : (
            <div className="text-slate-455 text-[11px]">Draft joints, connect them with members, place support anchors and loads to activate calculations.</div>
          )}
        </div>
      </div>
    </div>
  );

  const theoryUI = (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>
        A <strong>Truss</strong> is a structural configuration composed of straight members joined at endpoints (joints) forming triangular units. They support axial tension or compression forces.
      </p>
      <p>
        <strong>Stiffness Matrix Solver:</strong> Uses the direct stiffness method mapping degrees of freedom:
      </p>
      <Latex formula={String.raw`[K] \{u\} = \{F\}`} block />
      <p>
        Where each member stiffness contributes to global coordinate indices based on direction cosines:
      </p>
      <Latex formula={String.raw`c = \frac{x_B - x_A}{L}, \quad s = \frac{y_B - y_A}{L}`} block />
      <p>
        <strong>Method of Joints:</strong> Analyzes joint-by-joint free body diagrams, solving concurrent equilibrium equations:
      </p>
      <Latex formula={String.raw`\sum F_x = 0 \quad \text{and} \quad \sum F_y = 0`} block />
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-455 font-semibold mb-1">Axial Force Formula:</span>
        <Latex formula={String.raw`F = \frac{AE}{L} \Delta L`} />
      </div>
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-455 font-semibold mb-1">Member Determinacy Check:</span>
        <Latex formula={String.raw`2 \cdot \text{joints} = \text{members} + \text{reactions}`} />
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Trusses"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={drawDiagram()}
      solution={solutionUI}
      result={resultUI}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.trusses?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.trusses?.map((app) => (
            <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
              <p className="text-xs text-slate-550 dark:text-slate-400 mt-1">{app.description}</p>
            </div>
          ))}
        </div>
      }
      onTryExample={handleTryExample}
      onReset={handleReset}
      exportContent={exportContent}
    >
      <div className="space-y-4">
        {/* Sub-tab Selector */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs">
          {[
            { id: 'solver', label: 'Interactive Truss Editor' },
            { id: 'presets', label: 'Preset Configurations' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveSubTab(t.id === 'solver' ? 'solver' : 'catalog' as any)}
              className={`pb-1 px-1 font-bold ${
                (activeSubTab === 'solver' && t.id === 'solver') || (activeSubTab === 'catalog' && t.id === 'presets')
                  ? 'border-b-2 border-indigo-600 text-indigo-650'
                  : 'text-slate-455 hover:text-slate-750'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeSubTab === 'catalog' ? (
          <div className="grid grid-cols-1 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
            {[
              { name: 'Pratt Roof Truss', jointsCount: 6, desc: 'Alternating slope web diagonals. Outer diagonals under compression.' },
              { name: 'Warren Flat Truss', jointsCount: 5, desc: 'Isosceles triangles configuration, clean joint calculations.' },
              { name: 'Howe Roof Truss', jointsCount: 7, desc: 'Symmetric diagonal members sloping down towards the center joint.' },
              { name: 'Simple Triangular Gable', jointsCount: 3, desc: 'Classic 3-joint gabled frame structure with 1 point load.' },
              { name: 'Custom Empty Canvas', jointsCount: 0, desc: 'Start with a completely blank workspace to design custom trusses.' }
            ].map((p, idx) => (
              <div
                key={idx}
                onClick={() => {
                  if (idx === 0) {
                    // Pratt
                    const prJoints = [
                      { id: 'j0', name: 'A', x: 0, y: 0 },
                      { id: 'j1', name: 'B', x: 3, y: 0 },
                      { id: 'j2', name: 'C', x: 6, y: 0 },
                      { id: 'j3', name: 'D', x: 1.5, y: 2 },
                      { id: 'j4', name: 'E', x: 4.5, y: 2 },
                      { id: 'j5', name: 'F', x: 3, y: 0.8 }
                    ];
                    const prMembers = [
                      { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
                      { id: 'm1', jointAId: 'j1', jointBId: 'j2' },
                      { id: 'm2', jointAId: 'j0', jointBId: 'j3' },
                      { id: 'm3', jointAId: 'j3', jointBId: 'j4' },
                      { id: 'm4', jointAId: 'j4', jointBId: 'j2' },
                      { id: 'm5', jointAId: 'j3', jointBId: 'j5' },
                      { id: 'm6', jointAId: 'j5', jointBId: 'j4' },
                      { id: 'm7', jointAId: 'j1', jointBId: 'j5' }
                    ];
                    const prSupports = [
                      { jointId: 'j0', type: 'pin' as const },
                      { jointId: 'j2', type: 'roller' as const }
                    ];
                    const prLoads = [
                      { jointId: 'j3', fx: 0, fy: -25 },
                      { jointId: 'j4', fx: 0, fy: -25 }
                    ];
                    setJoints(prJoints);
                    setMembers(prMembers);
                    setSupports(prSupports);
                    setLoads(prLoads);
                    setCutLine(null);
                    pushState(prJoints, prMembers, prSupports, prLoads);
                  } else if (idx === 1) {
                    // Warren
                    const wrJoints = [
                      { id: 'j0', name: 'A', x: 0, y: 0 },
                      { id: 'j1', name: 'B', x: 4, y: 0 },
                      { id: 'j2', name: 'C', x: 8, y: 0 },
                      { id: 'j3', name: 'D', x: 2, y: 3.46 },
                      { id: 'j4', name: 'E', x: 6, y: 3.46 }
                    ];
                    const wrMembers = [
                      { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
                      { id: 'm1', jointAId: 'j1', jointBId: 'j2' },
                      { id: 'm2', jointAId: 'j3', jointBId: 'j4' },
                      { id: 'm3', jointAId: 'j0', jointBId: 'j3' },
                      { id: 'm4', jointAId: 'j3', jointBId: 'j1' },
                      { id: 'm5', jointAId: 'j1', jointBId: 'j4' },
                      { id: 'm6', jointAId: 'j4', jointBId: 'j2' }
                    ];
                    const wrSupports = [
                      { jointId: 'j0', type: 'pin' as const },
                      { jointId: 'j2', type: 'roller' as const }
                    ];
                    const wrLoads = [
                      { jointId: 'j1', fx: 0, fy: -40 }
                    ];
                    setJoints(wrJoints);
                    setMembers(wrMembers);
                    setSupports(wrSupports);
                    setLoads(wrLoads);
                    setCutLine(null);
                    pushState(wrJoints, wrMembers, wrSupports, wrLoads);
                  } else if (idx === 2) {
                    // Howe
                    const hwJoints = [
                      { id: 'j0', name: 'A', x: 0, y: 0 },
                      { id: 'j1', name: 'B', x: 2, y: 0 },
                      { id: 'j2', name: 'C', x: 4, y: 0 },
                      { id: 'j3', name: 'D', x: 6, y: 0 },
                      { id: 'j4', name: 'E', x: 1.5, y: 1.5 },
                      { id: 'j5', name: 'F', x: 3, y: 2.2 },
                      { id: 'j6', name: 'G', x: 4.5, y: 1.5 }
                    ];
                    const hwMembers = [
                      { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
                      { id: 'm1', jointAId: 'j1', jointBId: 'j2' },
                      { id: 'm2', jointAId: 'j2', jointBId: 'j3' },
                      { id: 'm3', jointAId: 'j0', jointBId: 'j4' },
                      { id: 'm4', jointAId: 'j4', jointBId: 'j5' },
                      { id: 'm5', jointAId: 'j5', jointBId: 'j6' },
                      { id: 'm6', jointAId: 'j6', jointBId: 'j3' },
                      { id: 'm7', jointAId: 'j1', jointBId: 'j4' },
                      { id: 'm8', jointAId: 'j2', jointBId: 'j5' },
                      { id: 'm9', jointAId: 'j2', jointBId: 'j6' },
                      { id: 'm10', jointAId: 'j4', jointBId: 'j2' },
                      { id: 'm11', jointAId: 'j6', jointBId: 'j2' }
                    ];
                    const hwSupports = [
                      { jointId: 'j0', type: 'pin' as const },
                      { jointId: 'j3', type: 'roller' as const }
                    ];
                    const hwLoads = [
                      { jointId: 'j5', fx: 0, fy: -45 }
                    ];
                    setJoints(hwJoints);
                    setMembers(hwMembers);
                    setSupports(hwSupports);
                    setLoads(hwLoads);
                    setCutLine(null);
                    pushState(hwJoints, hwMembers, hwSupports, hwLoads);
                  } else if (idx === 3) {
                    // Simple Triangular
                    const smJoints = [
                      { id: 'j0', name: 'A', x: 0, y: 0 },
                      { id: 'j1', name: 'B', x: 4, y: 0 },
                      { id: 'j2', name: 'C', x: 2, y: 2.5 }
                    ];
                    const smMembers = [
                      { id: 'm0', jointAId: 'j0', jointBId: 'j1' },
                      { id: 'm1', jointAId: 'j0', jointBId: 'j2' },
                      { id: 'm2', jointAId: 'j2', jointBId: 'j1' }
                    ];
                    const smSupports = [
                      { jointId: 'j0', type: 'pin' as const },
                      { jointId: 'j1', type: 'roller' as const }
                    ];
                    const smLoads = [
                      { jointId: 'j2', fx: 10, fy: -20 }
                    ];
                    setJoints(smJoints);
                    setMembers(smMembers);
                    setSupports(smSupports);
                    setLoads(smLoads);
                    setCutLine(null);
                    pushState(smJoints, smMembers, smSupports, smLoads);
                  } else {
                    // Custom Empty
                    setJoints([]);
                    setMembers([]);
                    setSupports([]);
                    setLoads([]);
                    setCutLine(null);
                    pushState([], [], [], []);
                  }
                  setActiveSubTab('solver');
                }}
                className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl hover:border-indigo-550 cursor-pointer text-xs"
              >
                <div className="font-bold text-slate-850 dark:text-slate-100">{p.name}</div>
                <div className="text-[11px] text-slate-455 mt-0.5">{p.desc}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            {selectedJointId ? (
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="block font-bold text-slate-655 dark:text-slate-455 uppercase tracking-wider text-[10px]">
                  Edit Node Loads / Supports
                </span>
                
                {/* Joint coordinates display */}
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-550">
                  <div>X: {joints.find(j => j.id === selectedJointId)?.x}m</div>
                  <div>Y: {joints.find(j => j.id === selectedJointId)?.y}m</div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <label className="block text-[10px] text-slate-455">Load Fx (kN)</label>
                    <input
                      type="number"
                      value={loadInputX}
                      onChange={(e) => setLoadInputX(e.target.value)}
                      className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-455">Load Fy (kN)</label>
                    <input
                      type="number"
                      value={loadInputY}
                      onChange={(e) => setLoadInputY(e.target.value)}
                      className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-1.5 mt-3">
                  <button
                    onClick={applyJointLoads}
                    className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded shadow transition-colors text-center"
                  >
                    Apply Loads
                  </button>
                  <button
                    onClick={removeLoads}
                    className="py-1.5 px-3 border border-slate-250 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 rounded font-semibold text-slate-655"
                  >
                    Clear Load
                  </button>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-800 my-2" />

                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      const newSupports = supports.filter(s => s.jointId !== selectedJointId);
                      newSupports.push({ jointId: selectedJointId, type: 'pin' });
                      setSupports(newSupports);
                      pushState(joints, members, newSupports, loads);
                    }}
                    className="flex-1 py-1 px-2 border border-slate-250 dark:border-slate-800 hover:bg-slate-50 rounded text-slate-700"
                  >
                    Make Pin
                  </button>
                  <button
                    onClick={() => {
                      const newSupports = supports.filter(s => s.jointId !== selectedJointId);
                      newSupports.push({ jointId: selectedJointId, type: 'roller' });
                      setSupports(newSupports);
                      pushState(joints, members, newSupports, loads);
                    }}
                    className="flex-1 py-1 px-2 border border-slate-250 dark:border-slate-800 hover:bg-slate-50 rounded text-slate-700"
                  >
                    Make Roller
                  </button>
                  <button
                    onClick={removeSupport}
                    className="py-1 px-2 border border-rose-250 dark:border-rose-900 hover:bg-rose-50 text-rose-600 rounded"
                  >
                    No Support
                  </button>
                </div>
              </div>
            ) : selectedMemberId ? (
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="block font-bold text-slate-655 dark:text-slate-455 uppercase tracking-wider text-[10px]">
                  Truss Member Info
                </span>
                {(() => {
                  const m = members.find(mem => mem.id === selectedMemberId);
                  const jA = joints.find(j => j.id === m?.jointAId);
                  const jB = joints.find(j => j.id === m?.jointBId);
                  if (!m || !jA || !jB) return null;
                  const idx = members.indexOf(m);
                  const forceInfo = solved.memberForces?.[idx];

                  return (
                    <div className="space-y-1 font-mono text-[11px]">
                      <div>Connects: joint {jA.name} to {jB.name}</div>
                      <div>Length: {forceInfo?.len.toFixed(2)} m</div>
                      {forceInfo && (
                        <div className="font-bold text-indigo-650 dark:text-indigo-400 mt-1">
                          Force: {forceInfo.force.toFixed(2)} kN ({forceInfo.type})
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-3">
                {cutLine && intersectedMembers.length > 0 && (
                  <div className="p-3 bg-red-50/20 dark:bg-rose-950/15 rounded-xl border border-rose-250 dark:border-rose-900/60 space-y-2 text-left">
                    <span className="block font-bold text-rose-600 dark:text-rose-455 uppercase tracking-wider text-[10px]">
                      Method of Sections Cut (S-S)
                    </span>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                      The cut plane intersects <strong>{intersectedMembers.length}</strong> members:
                    </div>
                    <div className="space-y-1.5 mt-1.5 font-mono text-[10.5px]">
                      {intersectedMembers.map(({ member, index }) => {
                        const forceInfo = solved.memberForces?.[index];
                        const jA = joints.find(j => j.id === member.jointAId);
                        const jB = joints.find(j => j.id === member.jointBId);
                        if (!jA || !jB) return null;
                        return (
                          <div key={member.id} className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                            <span className="font-semibold text-slate-700 dark:text-slate-350">Member {jA.name}{jB.name}:</span>
                            <div className="text-rose-600 dark:text-rose-400 font-bold mt-0.5">
                              {forceInfo ? `${forceInfo.force.toFixed(2)} kN (${forceInfo.type})` : '0.00 kN'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-slate-455 dark:text-slate-500 pt-1 border-t border-slate-200 dark:border-slate-800 leading-normal">
                      <strong>Equilibrium verification:</strong> Isolate either the left/right part. Sum moments about the intersection joint of two cut members to find the third:
                      <Latex formula={String.raw`\Sigma M_{\text{intersection}} = 0`} block />
                    </p>
                    <button
                      onClick={() => setCutLine(null)}
                      className="w-full mt-1 px-2 py-1 text-[10px] border border-rose-250 dark:border-rose-800 text-rose-600 dark:text-rose-450 font-semibold rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors text-center"
                    >
                      Clear Section Cut
                    </button>
                  </div>
                )}
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-center text-slate-455 text-[11px] min-h-[100px]">
                  <div>
                    <HelpCircle className="w-6 h-6 text-indigo-400 mx-auto mb-1.5" />
                    Select tool modes from the canvas top panel to add joints, connect members, and add supports/loads. Click elements to edit. Use Section Cut to inspect member forces along a slice.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </SolverLayout>
  );
};
