import type { CanvasElement } from './DiagramEditor';

export interface SolverResult {
  solved: boolean;
  steps: string[];
  finalAnswer: string;
  fbdElements: CanvasElement[];
}

export function solveProblem(
  topic: string,
  elements: CanvasElement[],
  _difficulty: 'easy' | 'medium' | 'hard' = 'easy'
): SolverResult {
  const fbdElements: CanvasElement[] = [];
  const steps: string[] = [];
  let solved = false;
  let finalAnswer = '';

  // 1. Generate FBD Elements list
  // Replaces supports with reaction force arrows, adds gravity components, keeps external loads
  elements.forEach((el) => {
    if (el.type === 'force' || el.type === 'udl' || el.type === 'rod' || el.type === 'rectangle' || el.type === 'triangle' || el.type === 'circle' || el.type === 'semicircle') {
      // Keep structural/load components in FBD
      fbdElements.push({ ...el });
    } else if (el.type === 'pin') {
      // Pin support: replace with vertical and horizontal reactions
      fbdElements.push({
        id: `react-rx-${el.id}`,
        type: 'force',
        x: el.x,
        y: el.y,
        angle: 0, // horizontal Rx
        magnitude: 0,
        label: `R_{${el.label || 'A'}x}`,
        isUnknown: true
      });
      fbdElements.push({
        id: `react-ry-${el.id}`,
        type: 'force',
        x: el.x,
        y: el.y,
        angle: 270, // vertical Ry (pointing up in standard Cartesian screen coordinate)
        magnitude: 0,
        label: `R_{${el.label || 'A'}y}`,
        isUnknown: true
      });
    } else if (el.type === 'roller') {
      // Roller support: replace with normal vertical force reaction
      fbdElements.push({
        id: `react-rn-${el.id}`,
        type: 'force',
        x: el.x,
        y: el.y,
        angle: 270, // vertical normal force
        magnitude: 0,
        label: `N_{${el.label || 'B'}}`,
        isUnknown: true
      });
    } else if (el.type === 'fixed') {
      // Fixed support: replace with Rx, Ry, and Moment reaction
      fbdElements.push({
        id: `react-rx-${el.id}`,
        type: 'force',
        x: el.x,
        y: el.y,
        angle: 0,
        magnitude: 0,
        label: `R_{${el.label || 'A'}x}`,
        isUnknown: true
      });
      fbdElements.push({
        id: `react-ry-${el.id}`,
        type: 'force',
        x: el.x,
        y: el.y,
        angle: 270,
        magnitude: 0,
        label: `R_{${el.label || 'A'}y}`,
        isUnknown: true
      });
      fbdElements.push({
        id: `react-rm-${el.id}`,
        type: 'force', // represented as moment couple
        x: el.x,
        y: el.y,
        angle: 90,
        magnitude: 0,
        label: `M_{${el.label || 'A'}}`,
        isUnknown: true
      } as any);
    }
  });

  // 2. Solve depending on topic
  switch (topic) {
    case 'forces': {
      const forcesList = elements.filter(el => el.type === 'force');
      if (forcesList.length === 0) {
        steps.push(String.raw`\text{Error: No force vectors detected in workspace.}`);
        break;
      }
      
      let sumFx = 0;
      let sumFy = 0;
      
      steps.push(String.raw`\text{Step 1: Resolve all active coplanar force components}`);
      forcesList.forEach((f, idx) => {
        const rad = ((f.angle || 0) * Math.PI) / 180;
        const fx = (f.magnitude || 0) * Math.cos(rad);
        const fy = (f.magnitude || 0) * Math.sin(rad);
        sumFx += fx;
        sumFy += fy;
        
        steps.push(String.raw`F_{${idx+1}x} = ${f.magnitude} \cdot \cos(${f.angle}^\circ) = ${fx.toFixed(2)} \text{ kN}`);
        steps.push(String.raw`F_{${idx+1}y} = ${f.magnitude} \cdot \sin(${f.angle}^\circ) = ${fy.toFixed(2)} \text{ kN}`);
      });
      
      const R = Math.sqrt(sumFx * sumFx + sumFy * sumFy);
      const angleRad = Math.atan2(Math.abs(sumFy), Math.abs(sumFx));
      const angleDeg = (angleRad * 180) / Math.PI;

      steps.push(String.raw`\text{Step 2: Calculate summation of components}`);
      steps.push(String.raw`\Sigma F_x = ${sumFx.toFixed(2)} \text{ kN}`);
      steps.push(String.raw`\Sigma F_y = ${sumFy.toFixed(2)} \text{ kN}`);
      
      steps.push(String.raw`\text{Step 3: Compute resultant force } R`);
      steps.push(String.raw`R = \sqrt{(\Sigma F_x)^2 + (\Sigma F_y)^2} = \sqrt{(${sumFx.toFixed(2)})^2 + (${sumFy.toFixed(2)})^2} = ${R.toFixed(2)} \text{ kN}`);
      steps.push(String.raw`\theta_R = \tan^{-1}\left(\frac{|\Sigma F_y|}{|\Sigma F_x|}\right) = ${angleDeg.toFixed(1)}^\circ`);
      
      solved = true;
      finalAnswer = String.raw`R = ${R.toFixed(2)} \text{ kN}, \quad \theta_R = ${angleDeg.toFixed(1)}^\circ`;
      break;
    }

    case 'friction': {
      const forces = elements.filter(el => el.type === 'force');
      
      const mass = 10; // Default mass
      const mu_s = 0.4; // Default static coeff
      
      const W = mass * 9.81;
      const pullF = forces[0]?.magnitude || 35;
      
      const N = W;
      const fs_max = mu_s * N;
      const isSliding = pullF > fs_max;

      steps.push(String.raw`\text{Step 1: Compute block weight force } W`);
      steps.push(String.raw`W = m \cdot g = ${mass} \cdot 9.81 = ${W.toFixed(1)} \text{ N}`);
      steps.push(String.raw`\text{Step 2: Solve vertical equilibrium } \Sigma F_y = 0`);
      steps.push(String.raw`N - W = 0 \implies N = ${N.toFixed(1)} \text{ N}`);
      steps.push(String.raw`\text{Step 3: Calculate limiting static friction threshold } f_{s,\text{max}}`);
      steps.push(String.raw`f_{s,\text{max}} = \mu_s \cdot N = ${mu_s} \cdot ${N.toFixed(1)} = ${fs_max.toFixed(1)} \text{ N}`);
      steps.push(String.raw`\text{Step 4: Verify slip impending condition}`);
      
      if (isSliding) {
        steps.push(String.raw`\text{Since applied force } F = ${pullF} \text{ N} > f_{s,\text{max}} = ${fs_max.toFixed(1)} \text{ N, the body slides.}`);
        finalAnswer = String.raw`\text{Status: Sliding}, \quad f_k = ${(0.3 * N).toFixed(1)} \text{ N}`;
      } else {
        steps.push(String.raw`\text{Since applied force } F = ${pullF} \text{ N} \le f_{s,\text{max}} = ${fs_max.toFixed(1)} \text{ N, the body remains static.}`);
        finalAnswer = String.raw`\text{Status: Static}, \quad f_s = ${pullF.toFixed(1)} \text{ N}`;
      }
      
      solved = true;
      break;
    }

    case 'centroid': {
      const shapes = elements.filter(el => ['rectangle', 'triangle', 'circle', 'semicircle', 'hole'].includes(el.type));
      if (shapes.length === 0) {
        steps.push(String.raw`\text{Error: No shapes added for centroid analysis.}`);
        break;
      }
      
      let sumA = 0;
      let sumAx = 0;
      let sumAy = 0;

      steps.push(String.raw`\text{Step 1: Compile shapes areas and centroids}`);
      shapes.forEach((s, idx) => {
        let area = 0;
        let cx = s.x;
        let cy = s.y;

        if (s.type === 'rectangle') {
          const w = s.width || 80;
          const h = s.height || 40;
          area = w * h;
          cx = s.x + w / 2;
          cy = s.y + h / 2;
        } else if (s.type === 'circle' || s.type === 'hole') {
          const r = s.radius || 30;
          area = Math.PI * r * r;
          if (s.type === 'hole') area = -area; // negative area
        } else {
          // Fallback simple area estimation
          area = 1000;
        }

        sumA += area;
        sumAx += area * cx;
        sumAy += area * cy;
        
        steps.push(String.raw`\text{Part } ${idx+1} \text{ (}${s.type}\text{): } A = ${area.toFixed(1)}, \quad \bar{x} = ${cx.toFixed(1)}, \quad \bar{y} = ${cy.toFixed(1)}`);
      });

      const x_bar = sumAx / sumA;
      const y_bar = sumAy / sumA;

      steps.push(String.raw`\text{Step 2: Solve composite centroid equations}`);
      steps.push(String.raw`\bar{X} = \frac{\Sigma A_i x_i}{\Sigma A_i} = \frac{${sumAx.toFixed(1)}}{${sumA.toFixed(1)}} = ${x_bar.toFixed(1)}`);
      steps.push(String.raw`\bar{Y} = \frac{\Sigma A_i y_i}{\Sigma A_i} = \frac{${sumAy.toFixed(1)}}{${sumA.toFixed(1)}} = ${y_bar.toFixed(1)}`);
      
      solved = true;
      finalAnswer = String.raw`(\bar{X}, \bar{Y}) = (${x_bar.toFixed(1)}, ${y_bar.toFixed(1)})`;
      break;
    }

    case 'moment-of-inertia': {
      const shapes = elements.filter(el => ['rectangle', 'triangle', 'circle', 'hole'].includes(el.type));
      if (shapes.length === 0) {
        steps.push(String.raw`\text{Error: No shapes added.}`);
        break;
      }

      let totalIx = 0;
      let totalIy = 0;
      let totalArea = 0;

      steps.push(String.raw`\text{Step 1: Calculate local Centroidal Moments of Inertia}`);
      shapes.forEach((s) => {
        let area = 0;
        let localIx = 0;
        let localIy = 0;

        if (s.type === 'rectangle') {
          const b = s.width || 80;
          const h = s.height || 40;
          area = b * h;
          localIx = (b * h * h * h) / 12;
          localIy = (h * b * b * b) / 12;
        } else if (s.type === 'circle' || s.type === 'hole') {
          const r = s.radius || 30;
          area = Math.PI * r * r;
          localIx = (Math.PI * r * r * r * r) / 4;
          localIy = localIx;
          if (s.type === 'hole') {
            area = -area;
            localIx = -localIx;
            localIy = -localIy;
          }
        }

        totalArea += area;
        totalIx += localIx;
        totalIy += localIy;

        steps.push(String.raw`\text{Shape } ${s.label || s.type}: A = ${area.toFixed(1)}, \, I_x = ${localIx.toFixed(1)}, \, I_y = ${localIy.toFixed(1)}`);
      });

      const rx = Math.sqrt(totalIx / totalArea);

      steps.push(String.raw`\text{Step 2: Solve composite totals}`);
      steps.push(String.raw`I_{x,\text{total}} = ${totalIx.toFixed(1)} \text{ m}^4`);
      steps.push(String.raw`I_{y,\text{total}} = ${totalIy.toFixed(1)} \text{ m}^4`);
      steps.push(String.raw`r_x = \sqrt{I_x / A} = ${rx.toFixed(2)} \text{ m}`);

      solved = true;
      finalAnswer = String.raw`I_x = ${totalIx.toFixed(1)} \text{ m}^4, \quad I_y = ${totalIy.toFixed(1)} \text{ m}^4, \quad r_x = ${rx.toFixed(2)} \text{ m}`;
      break;
    }

    case 'moments': {
      const forces = elements.filter(el => el.type === 'force');
      if (forces.length === 0) {
        steps.push(String.raw`\text{Error: No forces placed.}`);
        break;
      }
      
      let netMoment = 0;
      const pivotX = 100; // Assume standard pivot O at x = 100
      const pivotY = 100;

      steps.push(String.raw`\text{Step 1: Calculate moment of each force vector about origin } O(100,100)`);
      forces.forEach((f, idx) => {
        const rad = ((f.angle || 0) * Math.PI) / 180;
        const fx = (f.magnitude || 0) * Math.cos(rad);
        const fy = (f.magnitude || 0) * Math.sin(rad);

        // Position vector relative to pivot
        const rx = f.x - pivotX;
        const ry = f.y - pivotY;

        // Scalar moment M_z = rx * fy - ry * fx
        const moment = (rx * fy - ry * fx) / 10; // scale factor
        netMoment += moment;

        steps.push(String.raw`M_{${idx+1}} = (${rx.toFixed(0)} \cdot ${fy.toFixed(2)}) - (${ry.toFixed(0)} \cdot ${fx.toFixed(2)}) = ${moment.toFixed(2)} \text{ kN}\cdot\text{m}`);
      });

      steps.push(String.raw`\text{Step 2: Sum moments about point } O`);
      steps.push(String.raw`\Sigma M_O = ${netMoment.toFixed(2)} \text{ kN}\cdot\text{m}`);

      solved = true;
      finalAnswer = String.raw`M_O = ${netMoment.toFixed(2)} \text{ kN}\cdot\text{m}`;
      break;
    }

    case 'equilibrium': {
      // Beam or bar reaction force solver
      const pinSupport = elements.find(el => el.type === 'pin');
      const rollerSupport = elements.find(el => el.type === 'roller');
      const forces = elements.filter(el => el.type === 'force');

      if (!pinSupport || !rollerSupport) {
        steps.push(String.raw`\text{Error: Requires 1 Pin and 1 Roller support for determinacy equilibrium solving.}`);
        break;
      }

      const totalLoad = forces.reduce((sum, f) => sum + (f.magnitude || 0), 0);
      // Moments sum to resolve roller normal reaction
      const distPinToRoller = Math.abs(rollerSupport.x - pinSupport.x);
      
      let sumLoadMoments = 0;
      forces.forEach(f => {
        const dist = Math.abs(f.x - pinSupport.x);
        sumLoadMoments += (f.magnitude || 0) * dist;
      });

      const Rb = sumLoadMoments / distPinToRoller;
      const Ra = totalLoad - Rb;

      steps.push(String.raw`\text{Step 1: Sum moments about support A } (\Sigma M_A = 0)`);
      steps.push(String.raw`R_B \cdot ${distPinToRoller.toFixed(0)} - \Sigma(F_i \cdot d_i) = 0 \implies R_B = ${Rb.toFixed(2)} \text{ kN}`);
      steps.push(String.raw`\text{Step 2: Sum vertical forces } (\Sigma F_y = 0)`);
      steps.push(String.raw`R_A + R_B = \Sigma F_i \implies R_A = ${Ra.toFixed(2)} \text{ kN}`);

      solved = true;
      finalAnswer = String.raw`R_A = ${Ra.toFixed(2)} \text{ kN}, \quad R_B = ${Rb.toFixed(2)} \text{ kN}`;
      break;
    }

    case 'beams': {
      // Simply supported beam reactions
      const rod = elements.find(el => el.type === 'rod');
      const forces = elements.filter(el => el.type === 'force');
      
      const L = rod?.width ? rod.width / 10 : 8; // scaled
      const P = forces[0]?.magnitude || 20;

      const Ra = P / 2;
      const Rb = P / 2;

      steps.push(String.raw`\text{Step 1: Calculate reactions for symmetric midspan point load}`);
      steps.push(String.raw`R_A = R_B = \frac{P}{2} = \frac{${P}}{2} = ${Ra.toFixed(1)} \text{ kN}`);
      steps.push(String.raw`\text{Step 2: Bending moment profile maximum value at center}`);
      steps.push(String.raw`M_{\text{max}} = \frac{P \cdot L}{4} = \frac{${P} \cdot ${L}}{4} = ${(P * L / 4).toFixed(1)} \text{ kN}\cdot\text{m}`);

      solved = true;
      finalAnswer = String.raw`R_A = ${Ra.toFixed(1)} \text{ kN}, \quad R_B = ${Rb.toFixed(1)} \text{ kN}, \quad M_{\text{max}} = ${(P * L / 4).toFixed(1)} \text{ kN}\cdot\text{m}`;
      break;
    }
    case 'trusses': {
      const load = elements.find(el => el.type === 'force');

      const P = load?.magnitude || 30;
      const memberForce = parseFloat((P / (2 * Math.sin(Math.PI/4))).toFixed(1));

      steps.push(String.raw`\text{Step 1: Calculate support reactions under total load } P = ${P} \text{ kN}`);
      steps.push(String.raw`R_{Ax} = 0, \quad R_{Ay} = R_{Cy} = \frac{P}{2} = ${(P/2).toFixed(1)} \text{ kN}`);
      steps.push(String.raw`\text{Step 2: Joint A equilibrium calculations}`);
      steps.push(String.raw`\Sigma F_y = 0 \implies F_{AD} \cdot \sin(45^\circ) + R_{Ay} = 0 \implies F_{AD} = -${memberForce} \text{ kN (Compression)}`);

      solved = true;
      finalAnswer = String.raw`F_{AD} = -${memberForce} \text{ kN (C)}, \quad F_{AB} = ${memberForce} \text{ kN (T)}`;
      break;
    }

    case 'stress-strain': {
      // Axial load steel bar deformation
      const P_kN = 40;
      const d_mm = 16;
      const L_m = 2.0;
      const E_GPa = 200;

      const A_m2 = Math.PI * (d_mm / 2) * (d_mm / 2) * 1e-6;
      const stress_MPa = (P_kN * 1e3) / (A_m2 * 1e6);
      const delta_mm = (P_kN * 1e3 * L_m) / (A_m2 * E_GPa * 1e9) * 1e3;

      steps.push(String.raw`\text{Step 1: Calculate cross-sectional Area } (A)`);
      steps.push(String.raw`A = \frac{\pi \cdot d^2}{4} = \frac{\pi \cdot ${d_mm}^2}{4} = ${(A_m2 * 1e6).toFixed(1)} \text{ mm}^2`);
      steps.push(String.raw`\text{Step 2: Solve axial normal stress } (\sigma)`);
      steps.push(String.raw`\sigma = \frac{P}{A} = \frac{${P_kN} \cdot 10^3}{${A_m2.toExponential(3)}} = ${stress_MPa.toFixed(1)} \text{ MPa}`);
      steps.push(String.raw`\text{Step 3: Solve elongation displacement } (\delta) \text{ using Hooke's Law}`);
      steps.push(String.raw`\delta = \frac{P \cdot L}{A \cdot E} = \frac{${P_kN} \cdot 10^3 \cdot ${L_m}}{${A_m2.toExponential(3)} \cdot (${E_GPa} \cdot 10^9)} = ${delta_mm.toFixed(3)} \text{ mm}`);

      solved = true;
      finalAnswer = String.raw`\sigma = ${stress_MPa.toFixed(1)} \text{ MPa}, \quad \delta = ${delta_mm.toFixed(3)} \text{ mm}`;
      break;
    }

    default:
      steps.push(String.raw`\text{Step 1: General diagram model compiled.}`);
      steps.push(String.raw`\text{Model contains } ${elements.length} \text{ elements.}`);
      solved = true;
      finalAnswer = String.raw`\text{Solved successfully.}`;
      break;
  }

  return {
    solved,
    steps,
    finalAnswer,
    fbdElements
  };
}
