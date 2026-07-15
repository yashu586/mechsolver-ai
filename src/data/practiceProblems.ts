import type { PracticeProblem } from '../types';

export function generateProblem(
  category: string,
  difficulty: 'easy' | 'medium' | 'hard' = 'easy'
): PracticeProblem {
  const id = Math.random().toString(36).substring(2, 9);
  
  switch (category) {
    case 'friction': {
      // Scale variables based on difficulty
      const m = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 15 : 25;
      const mu_s = difficulty === 'easy' ? 0.4 : difficulty === 'medium' ? 0.5 : 0.65;
      const F = difficulty === 'easy' ? 30 : difficulty === 'medium' ? 80 : 180;
      
      const W = parseFloat((m * 9.81).toFixed(2));
      const N = W;
      const f_max = parseFloat((mu_s * N).toFixed(2));
      const moves = F > f_max;
      
      let mu_k = parseFloat((mu_s - 0.1).toFixed(2));
      if (mu_k < 0.1) mu_k = 0.1;
      const f_k = parseFloat((mu_k * N).toFixed(2));
      const net_F = parseFloat((F - f_k).toFixed(2));
      const a = moves ? parseFloat((net_F / m).toFixed(2)) : 0.00;

      const steps = [
        String.raw`\text{Step 1: Calculate the weight of the block } (W)`,
        String.raw`W = m \cdot g = ${m} \cdot 9.81 = ${W} \text{ N}`,
        String.raw`\text{Step 2: Determine the normal reaction force } (N)`,
        String.raw`\text{Since the plane is horizontal and there are no vertical applied forces: }`,
        String.raw`N = W = ${W} \text{ N}`,
        String.raw`\text{Step 3: Calculate the limiting static friction force } (f_{s,\text{max}})`,
        String.raw`f_{s,\text{max}} = \mu_s \cdot N = ${mu_s} \cdot ${W} = ${f_max} \text{ N}`,
        String.raw`\text{Step 4: Check if the block will slide}`,
        F > f_max 
          ? String.raw`\text{Since the applied force } F = ${F} \text{ N is greater than } f_{s,\text{max}} = ${f_max} \text{ N, the block will slide.}`
          : String.raw`\text{Since the applied force } F = ${F} \text{ N is less than or equal to } f_{s,\text{max}} = ${f_max} \text{ N, the block remains stationary.}`
      ];

      if (moves) {
        steps.push(
          String.raw`\text{Step 5: Calculate kinetic friction force } (f_k)`,
          String.raw`f_k = \mu_k \cdot N = ${mu_k} \cdot ${W} = ${f_k} \text{ N}`,
          String.raw`\text{Step 6: Compute acceleration } (a) \text{ using Newton's second law}`,
          String.raw`F_{\text{net}} = F - f_k = ${F} - ${f_k} = ${net_F} \text{ N}`,
          String.raw`a = \frac{F_{\text{net}}}{m} = \frac{${net_F}}{${m}} = ${a} \text{ m/s}^2`
        );
      } else {
        steps.push(
          String.raw`\text{Step 5: Friction force equals the applied force in static equilibrium}`,
          String.raw`f_s = F = ${F} \text{ N}`,
          String.raw`a = 0.00 \text{ m/s}^2`
        );
      }

      return {
        id,
        category: 'friction',
        title: `Friction Analysis - ${difficulty.toUpperCase()} Mode`,
        description: `A block of mass ${m} kg lies on a flat horizontal rough surface with a static coefficient of friction μs = ${mu_s} and kinetic coefficient μk = ${mu_k}. A horizontal pulling force of ${F} N is applied. Determine whether the block moves, the friction force, and acceleration.`,
        givenData: { 'Mass (m)': `${m} kg`, 'Applied Force (F)': `${F} N`, 'Static Coeff. (μs)': mu_s, 'Kinetic Coeff. (μk)': mu_k },
        givenText: `m = ${m} \\text{ kg}, \\quad F = ${F} \\text{ N}, \\quad \\mu_s = ${mu_s}, \\quad \\mu_k = ${mu_k}`,
        steps,
        finalAnswer: moves 
          ? String.raw`\text{Moves: Yes}, \quad f_k = ${f_k} \text{ N}, \quad a = ${a} \text{ m/s}^2`
          : String.raw`\text{Moves: No}, \quad f_s = ${F} \text{ N}, \quad a = 0.00 \text{ m/s}^2`,
      };
    }
    
    case 'forces': {
      const F1 = difficulty === 'easy' ? 40 : difficulty === 'medium' ? 65 : 120;
      const theta1 = difficulty === 'easy' ? 30 : difficulty === 'medium' ? 45 : 60;
      const F2 = difficulty === 'easy' ? 30 : difficulty === 'medium' ? 55 : 100;
      const theta2 = 135; // Q2 direction

      const rad1 = (theta1 * Math.PI) / 180;
      const rad2 = (theta2 * Math.PI) / 180;

      const F1x = parseFloat((F1 * Math.cos(rad1)).toFixed(2));
      const F1y = parseFloat((F1 * Math.sin(rad1)).toFixed(2));
      const F2x = parseFloat((F2 * Math.cos(rad2)).toFixed(2));
      const F2y = parseFloat((F2 * Math.sin(rad2)).toFixed(2));

      const Rx = parseFloat((F1x + F2x).toFixed(2));
      const Ry = parseFloat((F1y + F2y).toFixed(2));
      const R = parseFloat(Math.sqrt(Rx * Rx + Ry * Ry).toFixed(2));
      
      const phiRad = Math.atan2(Math.abs(Ry), Math.abs(Rx));
      const phiDeg = parseFloat(((phiRad * 180) / Math.PI).toFixed(1));
      
      let thetaR = phiDeg;
      if (Rx < 0 && Ry >= 0) thetaR = parseFloat((180 - phiDeg).toFixed(1));
      else if (Rx < 0 && Ry < 0) thetaR = parseFloat((180 + phiDeg).toFixed(1));
      else if (Rx >= 0 && Ry < 0) thetaR = parseFloat((360 - phiDeg).toFixed(1));

      return {
        id,
        category: 'forces',
        title: `Forces Resolution - ${difficulty.toUpperCase()} Mode`,
        description: `Two forces act at a point: Force F1 = ${F1} N at θ1 = ${theta1}° with positive x-axis, and F2 = ${F2} N at θ2 = ${theta2}° with positive x-axis. Find the magnitude and direction angle θR of the resultant force.`,
        givenData: { 'Force 1 (F1)': `${F1} N`, 'Angle 1 (θ1)': `${theta1}°`, 'Force 2 (F2)': `${F2} N`, 'Angle 2 (θ2)': `${theta2}°` },
        givenText: `F_1 = ${F1} \\text{ N}, \\quad \\theta_1 = ${theta1}^\\circ, \\quad F_2 = ${F2} \\text{ N}, \\quad \\theta_2 = ${theta2}^\\circ`,
        steps: [
          String.raw`\text{Step 1: Resolve Force } F_1 \text{ into x and y components}`,
          String.raw`F_{1x} = F_1 \cdot \cos\theta_1 = ${F1} \cdot \cos(${theta1}^\circ) = ${F1x} \text{ N}`,
          String.raw`F_{1y} = F_1 \cdot \sin\theta_1 = ${F1} \cdot \sin(${theta1}^\circ) = ${F1y} \text{ N}`,
          String.raw`\text{Step 2: Resolve Force } F_2 \text{ into x and y components}`,
          String.raw`F_{2x} = F_2 \cdot \cos\theta_2 = ${F2} \cdot \cos(${theta2}^\circ) = ${F2x} \text{ N}`,
          String.raw`F_{2y} = F_2 \cdot \sin\theta_2 = ${F2} \cdot \sin(${theta2}^\circ) = ${F2y} \text{ N}`,
          String.raw`\text{Step 3: Sum the components along x and y axes}`,
          String.raw`R_x = F_{1x} + F_{2x} = ${F1x} + (${F2x}) = ${Rx} \text{ N}`,
          String.raw`R_y = F_{1y} + F_{2y} = ${F1y} + ${F2y} = ${Ry} \text{ N}`,
          String.raw`\text{Step 4: Calculate resultant magnitude } (R)`,
          String.raw`R = \sqrt{R_x^2 + R_y^2} = \sqrt{(${Rx})^2 + (${Ry})^2} = \sqrt{${(Rx*Rx + Ry*Ry).toFixed(2)}} = ${R} \text{ N}`,
          String.raw`\text{Step 5: Determine resultant angle } (\theta_R)`,
          String.raw`\phi = \tan^{-1}\left( \frac{|R_y|}{|R_x|} \right) = \tan^{-1}\left( \frac{${Math.abs(Ry).toFixed(2)}}{${Math.abs(Rx).toFixed(2)}} \right) = ${phiDeg}^\circ`,
          Rx < 0 
            ? String.raw`\text{Since } R_x < 0 \text{ and } R_y > 0 \text{, the resultant is in Quadrant II:}`
            : String.raw`\text{Since } R_x > 0 \text{ and } R_y > 0 \text{, the resultant is in Quadrant I:}`,
          String.raw`\theta_R = ${thetaR}^\circ \text{ from the positive x-axis}`
        ],
        finalAnswer: String.raw`R = ${R} \text{ N}, \quad \theta_R = ${thetaR}^\circ`,
      };
    }
    
    case 'centroid': {
      const b = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
      const h = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
      const r = difficulty === 'easy' ? 1.0 : difficulty === 'medium' ? 1.5 : 2.5;
      
      const A1 = b * h;
      const A2 = parseFloat((Math.PI * r * r).toFixed(2));
      const A_net = parseFloat((A1 - A2).toFixed(2));

      const x1 = b / 2;
      const y1 = h / 2;
      const x2 = b / 2;
      const y2 = h / 2;

      const x_bar = parseFloat(((A1 * x1 - A2 * x2) / A_net).toFixed(2));
      const y_bar = parseFloat(((A1 * y1 - A2 * y2) / A_net).toFixed(2));

      return {
        id,
        category: 'centroid',
        title: `Centroid of Rectangular Plate - ${difficulty.toUpperCase()} Mode`,
        description: `A rectangular plate of width b = ${b} m and height h = ${h} m has a circular cut-out hole of radius r = ${r} m centered exactly at the middle of the plate. Find the coordinates of the centroid of the remaining plate.`,
        givenData: { 'Rect Width (b)': `${b} m`, 'Rect Height (h)': `${h} m`, 'Hole Radius (r)': `${r} m` },
        givenText: `b = ${b} \\text{ m}, \\quad h = ${h} \\text{ m}, \\quad r = ${r} \\text{ m}`,
        steps: [
          String.raw`\text{Step 1: Calculate the area and centroid of the solid rectangle (Part 1)}`,
          String.raw`A_1 = b \cdot h = ${b} \cdot ${h} = ${A1} \text{ m}^2`,
          String.raw`x_1 = b/2 = ${b}/2 = ${x1} \text{ m}`,
          String.raw`y_1 = h/2 = ${h}/2 = ${y1} \text{ m}`,
          String.raw`\text{Step 2: Calculate the area and centroid of the circular hole (Part 2)}`,
          String.raw`A_2 = \pi \cdot r^2 = \pi \cdot ${r}^2 = ${A2} \text{ m}^2`,
          String.raw`x_2 = b/2 = ${x2} \text{ m}`,
          String.raw`y_2 = h/2 = ${y2} \text{ m}`,
          String.raw`\text{Step 3: Calculate the net area of the plate}`,
          String.raw`A_{\text{net}} = A_1 - A_2 = ${A1} - ${A2} = ${A_net} \text{ m}^2`,
          String.raw`\text{Step 4: Calculate the composite centroid coordinates}`,
          String.raw`\bar{x} = \frac{A_1 x_1 - A_2 x_2}{A_{\text{net}}} = \frac{(${A1} \cdot ${x1}) - (${A2} \cdot ${x2})}{${A_net}} = ${x_bar} \text{ m}`,
          String.raw`\bar{y} = \frac{A_1 y_1 - A_2 y_2}{A_{\text{net}}} = \frac{(${A1} \cdot ${y1}) - (${A2} \cdot ${y2})}{${A_net}} = ${y_bar} \text{ m}`
        ],
        finalAnswer: String.raw`(\bar{x}, \bar{y}) = (${x_bar}, ${y_bar}) \text{ m}`,
      };
    }
    
    case 'moments': {
      const F = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 45 : 90;
      const L = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 4 : 6;
      const theta = 30;

      const rad = (theta * Math.PI) / 180;
      const d = parseFloat((L * Math.sin(rad)).toFixed(2));
      const M = parseFloat((F * d).toFixed(2));

      return {
        id,
        category: 'moments',
        title: `Moment of Force - ${difficulty.toUpperCase()} Mode`,
        description: `A lever of length L = ${L} m is pinned at O. A force F = ${F} N is applied at the end of the lever at angle θ = ${theta}° to lever axis. Find the moment about O.`,
        givenData: { 'Lever Length (L)': `${L} m`, 'Applied Force (F)': `${F} N`, 'Angle (θ)': `${theta}°` },
        givenText: `L = ${L} \\text{ m}, \\quad F = ${F} \\text{ N}, \\quad \\theta = ${theta}^\\circ`,
        steps: [
          String.raw`\text{Step 1: Calculate the lever arm perpendicular distance } (d)`,
          String.raw`d = L \cdot \sin\theta = ${L} \cdot \sin(${theta}^\circ) = ${d} \text{ m}`,
          String.raw`\text{Step 2: Calculate the Moment } (M)`,
          String.raw`M = F \cdot d = ${F} \cdot ${d} = ${M} \text{ N}\cdot\text{m}`
        ],
        finalAnswer: String.raw`M = ${M} \text{ N}\cdot\text{m}`,
      };
    }
    
    case 'beams': {
      const L = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
      const P = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 30 : 60;
      const w = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 5 : 8;
      const a = L / 2;

      const equivalentUdl = w * L;
      const udlCentroid = L / 2;

      const Rb = parseFloat(((P * a + equivalentUdl * udlCentroid) / L).toFixed(2));
      const Ra = parseFloat((P + equivalentUdl - Rb).toFixed(2));

      return {
        id,
        category: 'beams',
        title: `Beam Reaction Forces - ${difficulty.toUpperCase()} Mode`,
        description: `A simply supported beam of length L = ${L} m supports a concentrated load P = ${P} kN at its midpoint, and a distributed UDL load w = ${w} kN/m. Solve for reaction forces Ra and Rb.`,
        givenData: { 'Beam Length (L)': `${L} m`, 'Point Load (P)': `${P} kN`, 'UDL load (w)': `${w} kN/m` },
        givenText: `L = ${L} \\text{ m}, \\quad P = ${P} \\text{ kN}, \\quad w = ${w} \\text{ kN/m}`,
        steps: [
          String.raw`\text{Step 1: Calculate equivalent distributed load}`,
          String.raw`W_{\text{eq}} = w \cdot L = ${w} \cdot ${L} = ${equivalentUdl} \text{ kN}`,
          String.raw`\text{Step 2: Take moments about A to find support reaction } R_B`,
          String.raw`R_B = \frac{(P \cdot ${a}) + (W_{\text{eq}} \cdot ${udlCentroid})}{${L}} = ${Rb} \text{ kN}`,
          String.raw`\text{Step 3: Sum vertical forces to find support reaction } R_A`,
          String.raw`R_A = P + W_{\text{eq}} - R_B = ${Ra} \text{ kN}`
        ],
        finalAnswer: String.raw`R_A = ${Ra} \text{ kN}, \quad R_B = ${Rb} \text{ kN}`,
      };
    }
    
    case 'trusses': {
      const P = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 40 : 80;
      const H = 4;
      const S = 8;
      
      const thetaRad = Math.atan(H / 2);
      const thetaDeg = parseFloat(((thetaRad * 180) / Math.PI).toFixed(1));

      const R_reaction = parseFloat((P / 2).toFixed(2));
      const F_AD = parseFloat((-R_reaction / Math.sin(thetaRad)).toFixed(2));
      const F_AB = parseFloat((-F_AD * Math.cos(thetaRad)).toFixed(2));

      return {
        id,
        category: 'trusses',
        title: `Truss Analysis - ${difficulty.toUpperCase()} Mode`,
        description: `A Warren Truss of height H = ${H} m and span S = ${S} m is loaded with downward load P = ${P} kN. Compute the forces in member AB and member AD.`,
        givenData: { 'Height (H)': `${H} m`, 'Span (S)': `${S} m`, 'Load (P)': `${P} kN` },
        givenText: `H = ${H} \\text{ m}, \\quad P = ${P} \\text{ kN}`,
        steps: [
          String.raw`\text{Step 1: Solve support reactions R_A = R_C = P / 2}`,
          String.raw`R_A = R_C = ${P} / 2 = ${R_reaction} \text{ kN}`,
          String.raw`\text{Step 2: Solve member AD force at Joint A}`,
          String.raw`F_{AD} = -\frac{R_A}{\sin\theta} = -\frac{${R_reaction}}{\sin(${thetaDeg}^\circ)} = ${F_AD} \text{ kN (Compression)}`,
          String.raw`\text{Step 3: Solve member AB force}`,
          String.raw`F_{AB} = -F_{AD} \cdot \cos\theta = ${F_AB} \text{ kN (Tension)}`
        ],
        finalAnswer: String.raw`F_{AB} = ${F_AB} \text{ kN}, \quad F_{AD} = ${F_AD} \text{ kN}`,
      };
    }

    case 'centre-of-mass': {
      const m1 = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 4 : 6;
      const m2 = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 5 : 8;
      const m3 = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 3 : 5;

      const x1 = 0;
      const y1 = 0;
      const x2 = difficulty === 'easy' ? 2 : 4;
      const y2 = 0;
      const x3 = 2;
      const y3 = difficulty === 'easy' ? 2 : 3;

      const totalMass = m1 + m2 + m3;
      const mx = m1 * x1 + m2 * x2 + m3 * x3;
      const my = m1 * y1 + m2 * y2 + m3 * y3;

      const x_cm = parseFloat((mx / totalMass).toFixed(2));
      const y_cm = parseFloat((my / totalMass).toFixed(2));

      return {
        id,
        category: 'centre-of-mass',
        title: `Centre of Mass - ${difficulty.toUpperCase()} Mode`,
        description: `Find the coordinates (Xcm, Ycm) of the Centre of Mass of three discrete masses: m1 = ${m1} kg at (0,0), m2 = ${m2} kg at (${x2},0), and m3 = ${m3} kg at (${x3},${y3}).`,
        givenData: { 'm1': `${m1} kg`, 'm2': `${m2} kg`, 'm3': `${m3} kg`, 'Coords': `(0,0), (${x2},0), (${x3},${y3})` },
        givenText: `m_1 = ${m1} \\text{ kg}, \\quad m_2 = ${m2} \\text{ kg}, \\quad m_3 = ${m3} \\text{ kg}`,
        steps: [
          String.raw`\text{Step 1: Calculate total mass } (M)`,
          String.raw`M = m_1 + m_2 + m_3 = ${m1} + ${m2} + ${m3} = ${totalMass} \text{ kg}`,
          String.raw`\text{Step 2: Solve for X_{cm}}`,
          String.raw`X_{\text{cm}} = \frac{m_1 x_1 + m_2 x_2 + m_3 x_3}{M} = \frac{(${m1} \cdot 0) + (${m2} \cdot ${x2}) + (${m3} \cdot ${x3})}{${totalMass}} = ${x_cm} \text{ m}`,
          String.raw`\text{Step 3: Solve for Y_{cm}}`,
          String.raw`Y_{\text{cm}} = \frac{m_1 y_1 + m_2 y_2 + m_3 y_3}{M} = \frac{(${m1} \cdot 0) + (${m2} \cdot 0) + (${m3} \cdot ${y3})}{${totalMass}} = ${y_cm} \text{ m}`
        ],
        finalAnswer: String.raw`(X_{\text{cm}}, Y_{\text{cm}}) = (${x_cm}, ${y_cm}) \text{ m}`,
      };
    }

    case 'equilibrium': {
      const L = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 5 : 6;
      const P = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 25 : 50;
      const theta = 45;

      const rad = (theta * Math.PI) / 180;
      const Px = parseFloat((P * Math.cos(rad)).toFixed(2));
      const Py = parseFloat((P * Math.sin(rad)).toFixed(2));
      const Ma = parseFloat((Py * L).toFixed(2));

      return {
        id,
        category: 'equilibrium',
        title: `Beam Equilibrium - ${difficulty.toUpperCase()} Mode`,
        description: `A cantilever beam AB of length L = ${L} m is fixed supported at A. A force load P = ${P} kN is applied at end B at angle θ = ${theta}°. Solve for reaction forces Rx, Ry, and moment reaction Ma at support A.`,
        givenData: { 'Length (L)': `${L} m`, 'Load (P)': `${P} kN`, 'Angle (θ)': `${theta}°` },
        givenText: `L = ${L} \\text{ m}, \\quad P = ${P} \\text{ kN}`,
        steps: [
          String.raw`\text{Step 1: Resolve load into components Px and Py}`,
          String.raw`P_x = P \cdot \cos\theta = ${P} \cdot 0.707 = ${Px} \text{ kN}`,
          String.raw`P_y = P \cdot \sin\theta = ${P} \cdot 0.707 = ${Py} \text{ kN}`,
          String.raw`\text{Step 2: Satisfy force equilibrium sum equations}`,
          String.raw`R_x = P_x = ${Px} \text{ kN}, \quad R_y = P_y = ${Py} \text{ kN}`,
          String.raw`\text{Step 3: Satisfy moment equilibrium equation about fixed base A}`,
          String.raw`M_A = P_y \cdot L = ${Py} \cdot ${L} = ${Ma} \text{ kN}\cdot\text{m}`
        ],
        finalAnswer: String.raw`R_x = ${Px} \text{ kN}, \quad R_y = ${Py} \text{ kN}, \quad M_A = ${Ma} \text{ kN}\cdot\text{m}`,
      };
    }

    case 'stress-strain': {
      const d = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 16 : 24;
      const P = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 45 : 100;
      const L = 2.0;
      const E = 200;

      const A_m2 = parseFloat((Math.PI * (d / 2) * (d / 2) * 1e-6).toFixed(8));
      const stress_MPa = parseFloat((P * 1e3 / (A_m2 * 1e6)).toFixed(2));
      const delta_mm = parseFloat((P * 1e3 * L / (A_m2 * E * 1e9) * 1e3).toFixed(4));

      return {
        id,
        category: 'stress-strain',
        title: `Stress & Elongation - ${difficulty.toUpperCase()} Mode`,
        description: `A circular steel rod of diameter d = ${d} mm and length L = ${L} m is subjected to axial load P = ${P} kN. Calculate normal stress σ and total elongation δ (with elastic modulus E = 200 GPa).`,
        givenData: { 'Diameter (d)': `${d} mm`, 'Axial Load (P)': `${P} kN`, 'E': '200 GPa' },
        givenText: `d = ${d} \\text{ mm}, \\quad P = ${P} \\text{ kN}`,
        steps: [
          String.raw`\text{Step 1: Calculate rod cross-sectional Area } (A)`,
          String.raw`A = \frac{\pi \cdot d^2}{4} = ${A_m2} \text{ m}^2`,
          String.raw`\text{Step 2: Solve normal stress } (\sigma)`,
          String.raw`\sigma = \frac{P}{A} = ${stress_MPa} \text{ MPa}`,
          String.raw`\text{Step 3: Solve elongation displacement } (\delta)`,
          String.raw`\delta = \frac{P \cdot L}{A \cdot E} = ${delta_mm} \text{ mm}`
        ],
        finalAnswer: String.raw`\sigma = ${stress_MPa} \text{ MPa}, \quad \delta = ${delta_mm} \text{ mm}`,
      };
    }
    
    default:
      throw new Error('Unknown category');
  }
}
