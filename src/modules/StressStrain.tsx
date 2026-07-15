import React, { useState, useMemo } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';

type SubTab = 'axial' | 'composite' | 'thermal' | 'springs' | 'shear';

const materialPresets = [
  { name: 'Structural Steel', E: 200, alpha: 12e-6 }, // E: GPa, alpha: 1/°C
  { name: 'Aluminum Alloy', E: 70, alpha: 23e-6 },
  { name: 'Copper', E: 110, alpha: 17e-6 },
  { name: 'Titanium', E: 115, alpha: 8.6e-6 },
  { name: 'Custom', E: 200, alpha: 12e-6 },
];

export const StressStrain: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('axial');

  // Common Materials Selector
  const [material, setMaterial] = useState('Structural Steel');
  const [customE, setCustomE] = useState(200); // GPa
  const [customAlpha, setCustomAlpha] = useState(12); // 1e-6 / °C

  // 1. Axial Stress/Strain parameters
  const [axialForce, setAxialForce] = useState(60); // kN
  const [axialLength, setAxialLength] = useState(2.5); // m
  const [crossType, setCrossType] = useState<'circle' | 'rectangle'>('circle');
  const [diameter, setDiameter] = useState(20); // mm
  const [rectW, setRectW] = useState(30); // mm
  const [rectH, setRectH] = useState(15); // mm
  const [fos, setFos] = useState(2.0);

  // 2. Composite Bar parameters (Series vs Parallel toggle)
  const [compositeMode, setCompositeMode] = useState<'series' | 'parallel'>('series');
  const [compL1, setCompL1] = useState(1.5); // m
  const [compL2, setCompL2] = useState(1.0); // m
  const [compD1, setCompD1] = useState(24); // mm
  const [compD2, setCompD2] = useState(16); // mm
  const [compE1, setCompE1] = useState(200); // GPa (Steel)
  const [compE2, setCompE2] = useState(110); // GPa (Copper)
  const [compForce, setCompForce] = useState(80); // kN

  // 3. Thermal Stress parameters
  const [tempDelta, setTempDelta] = useState(40); // °C
  const [thermalLength, setThermalLength] = useState(2.0); // m
  const [thermalArea, setThermalArea] = useState(300); // mm²
  const [constrained, setConstrained] = useState(true);

  // 4. Spring parameters
  const [springMode, setSpringMode] = useState<'series' | 'parallel'>('series');
  const [springK1, setSpringK1] = useState(15); // kN/m
  const [springK2, setSpringK2] = useState(30); // kN/m
  const [springLoad, setSpringLoad] = useState(10); // kN

  // 5. Shear / Bearing Stress parameters
  const [shearMode, setShearMode] = useState<'single' | 'double'>('double');
  const [boltDiameter, setBoltDiameter] = useState(16); // mm
  const [plateThickness, setPlateThickness] = useState(10); // mm
  const [jointForce, setJointForce] = useState(45); // kN

  const activeE = material === 'Custom' ? customE : (materialPresets.find(m => m.name === material)?.E ?? 200);
  const activeAlpha = material === 'Custom' ? customAlpha * 1e-6 : (materialPresets.find(m => m.name === material)?.alpha ?? 12e-6);

  const handleReset = () => {
    setMaterial('Structural Steel');
    setCustomE(200);
    setCustomAlpha(12);
    setAxialForce(60);
    setAxialLength(2.5);
    setCrossType('circle');
    setDiameter(20);
    setRectW(30);
    setRectH(15);
    setFos(2.0);
    setCompositeMode('series');
    setCompL1(1.5);
    setCompL2(1.0);
    setCompD1(24);
    setCompD2(16);
    setCompE1(200);
    setCompE2(110);
    setCompForce(80);
    setTempDelta(40);
    setThermalLength(2.0);
    setThermalArea(300);
    setConstrained(true);
    setSpringMode('series');
    setSpringK1(15);
    setSpringK2(30);
    setSpringLoad(10);
    setShearMode('double');
    setBoltDiameter(16);
    setPlateThickness(10);
    setJointForce(45);
  };

  const handleTryExample = () => {
    if (subTab === 'axial') {
      setAxialForce(90);
      setCrossType('circle');
      setDiameter(22);
      setFos(2.5);
    } else if (subTab === 'composite') {
      setCompositeMode('parallel');
      setCompForce(120);
    } else if (subTab === 'thermal') {
      setTempDelta(60);
      setThermalArea(400);
    } else if (subTab === 'springs') {
      setSpringK1(20);
      setSpringK2(20);
      setSpringLoad(15);
    } else if (subTab === 'shear') {
      setShearMode('double');
      setBoltDiameter(20);
      setJointForce(60);
    }
  };

  // --- Calculations ---
  const solvedMath = useMemo(() => {
    let results: any = {};

    if (subTab === 'axial') {
      // Area calc
      let A_mm2 = 0;
      if (crossType === 'circle') {
        A_mm2 = (Math.PI * diameter * diameter) / 4;
      } else {
        A_mm2 = rectW * rectH;
      }
      const A_m2 = A_mm2 * 1e-6;

      const F_N = axialForce * 1000;
      const E_Pa = activeE * 1e9;

      // Normal Stress
      const stress_Pa = F_N / A_m2;
      const stress_MPa = stress_Pa * 1e-6;

      // Strain
      const strain = stress_Pa / E_Pa;

      // Elongation
      const deltaL_m = strain * axialLength;
      const deltaL_mm = deltaL_m * 1000;

      // Allowable yield stress (approximate for typical structural steel 250 MPa)
      const sigmaYield = 250; // MPa
      const sigmaAllow = sigmaYield / fos;
      const safetyStatus = stress_MPa <= sigmaAllow ? 'SAFE' : 'FAIL';

      results = {
        A_mm2,
        stress_MPa,
        strain,
        deltaL_mm,
        sigmaAllow,
        safetyStatus,
        steps: [
          String.raw`A = \frac{\pi \cdot d^2}{4} = \frac{\pi \cdot ${diameter}^2}{4} = ${A_mm2.toFixed(1)} \text{ mm}^2`,
          String.raw`\sigma = \frac{P}{A} = \frac{${axialForce} \text{ kN}}{${A_mm2.toFixed(1)} \text{ mm}^2} = ${stress_MPa.toFixed(1)} \text{ MPa}`,
          String.raw`\epsilon = \frac{\sigma}{E} = \frac{${stress_MPa.toFixed(1)} \cdot 10^6}{${activeE} \cdot 10^9} = ${(strain * 1e6).toFixed(1)} \cdot 10^{-6}`,
          String.raw`\delta L = \epsilon \cdot L = ${(strain * 1e6).toFixed(1)} \cdot 10^{-6} \cdot ${axialLength} \text{ m} = ${deltaL_mm.toFixed(3)} \text{ mm}`,
          String.raw`\sigma_{\text{allow}} = \frac{\sigma_y}{\text{FoS}} = \frac{250}{${fos}} = ${sigmaAllow.toFixed(1)} \text{ MPa}`
        ]
      };
    } else if (subTab === 'composite') {
      const A1 = (Math.PI * compD1 * compD1) / 4;
      const A2 = (Math.PI * compD2 * compD2) / 4;

      if (compositeMode === 'series') {
        // Series Bar: delta = delta1 + delta2
        // Force is same in both bars
        const delta1_m = (compForce * 1000 * compL1) / (A1 * 1e-6 * compE1 * 1e9);
        const delta2_m = (compForce * 1000 * compL2) / (A2 * 1e-6 * compE2 * 1e9);
        const totalDelta_mm = (delta1_m + delta2_m) * 1000;

        const stress1 = (compForce * 1000) / (A1 * 1e-6) * 1e-6; // MPa
        const stress2 = (compForce * 1000) / (A2 * 1e-6) * 1e-6; // MPa

        results = {
          totalDelta_mm,
          stress1,
          stress2,
          steps: [
            String.raw`\delta_1 = \frac{P \cdot L_1}{A_1 E_1} = \frac{${compForce} \cdot ${compL1}}{${A1.toFixed(1)} \cdot 10^{-6} \cdot ${compE1}} = ${(delta1_m * 1000).toFixed(3)} \text{ mm}`,
            String.raw`\delta_2 = \frac{P \cdot L_2}{A_2 E_2} = \frac{${compForce} \cdot ${compL2}}{${A2.toFixed(1)} \cdot 10^{-6} \cdot ${compE2}} = ${(delta2_m * 1000).toFixed(3)} \text{ mm}`,
            String.raw`\delta_{\text{total}} = \delta_1 + \delta_2 = ${totalDelta_mm.toFixed(3)} \text{ mm}`
          ]
        };
      } else {
        // Parallel Bar: displacement is equal. Forces are shared.
        // P1 + P2 = P. delta1 = delta2 => (P1 * L)/(A1 * E1) = (P2 * L)/(A2 * E2) => P1/(A1 * E1) = P2/(A2 * E2)
        // P1 = P2 * (A1*E1)/(A2*E2)
        const stiffnessRatio = (A1 * compE1) / (A2 * compE2);
        const P2 = compForce / (1 + stiffnessRatio);
        const P1 = compForce - P2;

        const stress1 = (P1 * 1000) / (A1 * 1e-6) * 1e-6; // MPa
        const stress2 = (P2 * 1000) / (A2 * 1e-6) * 1e-6; // MPa

        results = {
          P1, P2,
          stress1, stress2,
          steps: [
            String.raw`\text{Stiffness ratio: } R_k = \frac{A_1 E_1}{A_2 E_2} = \frac{${A1.toFixed(1)} \cdot ${compE1}}{${A2.toFixed(1)} \cdot ${compE2}} = ${stiffnessRatio.toFixed(3)}`,
            String.raw`P_2 = \frac{P_{\text{total}}}{1 + R_k} = \frac{${compForce}}{1 + ${stiffnessRatio.toFixed(3)}} = ${P2.toFixed(1)} \text{ kN}`,
            String.raw`P_1 = P_{\text{total}} - P_2 = ${P1.toFixed(1)} \text{ kN}`,
            String.raw`\sigma_1 = \frac{P_1}{A_1} = ${stress1.toFixed(1)} \text{ MPa}, \quad \sigma_2 = \frac{P_2}{A_2} = ${stress2.toFixed(1)} \text{ MPa}`
          ]
        };
      }
    } else if (subTab === 'thermal') {
      // Free thermal expansion
      const freeDelta_m = activeAlpha * tempDelta * thermalLength;
      const freeDelta_mm = freeDelta_m * 1000;

      // Constrained stress: sigma = E * alpha * dT
      const stress_Pa = activeE * 1e9 * activeAlpha * tempDelta;
      const stress_MPa = stress_Pa * 1e-6;

      // Constrained force
      const force_N = stress_Pa * thermalArea * 1e-6;
      const force_kN = force_N * 1e-3;

      results = {
        freeDelta_mm,
        stress_MPa,
        force_kN,
        steps: [
          String.raw`\delta_{\text{free}} = \alpha \cdot L \cdot \Delta T = ${(activeAlpha * 1e6).toFixed(1)} \cdot 10^{-6} \cdot ${thermalLength} \cdot ${tempDelta} = ${freeDelta_mm.toFixed(3)} \text{ mm}`,
          String.raw`\sigma_{\text{thermal}} = E \cdot \alpha \cdot \Delta T = ${activeE} \cdot 10^3 \cdot ${(activeAlpha * 1e6).toFixed(1)} \cdot 10^{-6} \cdot ${tempDelta} = ${stress_MPa.toFixed(1)} \text{ MPa}`,
          String.raw`F_{\text{thermal}} = \sigma_{\text{thermal}} \cdot A = ${stress_MPa.toFixed(1)} \cdot ${thermalArea} \text{ mm}^2 = ${force_kN.toFixed(1)} \text{ kN}`
        ]
      };
    } else if (subTab === 'springs') {
      let keq = 0;
      let disp_mm = 0;
      let steps: string[] = [];

      if (springMode === 'series') {
        keq = 1 / (1 / springK1 + 1 / springK2);
        disp_mm = (springLoad / keq) * 1000; // mm (k = kN/m, load = kN)
        steps = [
          String.raw`\frac{1}{k_{\text{eq}}} = \frac{1}{k_1} + \frac{1}{k_2} = \frac{1}{${springK1}} + \frac{1}{${springK2}}`,
          String.raw`k_{\text{eq}} = ${keq.toFixed(2)} \text{ kN/m}`,
          String.raw`x = \frac{P}{k_{\text{eq}}} = \frac{${springLoad}}{${keq.toFixed(2)}} = ${(disp_mm / 1000).toFixed(4)} \text{ m} = ${disp_mm.toFixed(1)} \text{ mm}`
        ];
      } else {
        keq = springK1 + springK2;
        disp_mm = (springLoad / keq) * 1000;
        steps = [
          String.raw`k_{\text{eq}} = k_1 + k_2 = ${springK1} + ${springK2} = ${keq} \text{ kN/m}`,
          String.raw`x = \frac{P}{k_{\text{eq}}} = \frac{${springLoad}}{${keq}} = ${(disp_mm / 1000).toFixed(4)} \text{ m} = ${disp_mm.toFixed(1)} \text{ mm}`
        ];
      }

      results = {
        keq, disp_mm, steps
      };
    } else if (subTab === 'shear') {
      // Bolt shear stress
      const A_bolt = (Math.PI * boltDiameter * boltDiameter) / 4;
      const A_bolt_m2 = A_bolt * 1e-6;

      const numPlanes = shearMode === 'double' ? 2 : 1;
      const shearStress = (jointForce * 1000) / (numPlanes * A_bolt_m2) * 1e-6; // MPa

      // Bearing Stress = Force / (boltDiameter * plateThickness)
      const A_bearing = boltDiameter * plateThickness;
      const bearingStress = (jointForce * 1000) / (A_bearing * 1e-6) * 1e-6; // MPa

      results = {
        shearStress,
        bearingStress,
        steps: [
          String.raw`A_{\text{bolt}} = \frac{\pi \cdot d^2}{4} = \frac{\pi \cdot ${boltDiameter}^2}{4} = ${A_bolt.toFixed(1)} \text{ mm}^2`,
          String.raw`\tau_{\text{shear}} = \frac{P}{n \cdot A_{\text{bolt}}} = \frac{${jointForce} \text{ kN}}{${numPlanes} \cdot ${A_bolt.toFixed(1)} \text{ mm}^2} = ${shearStress.toFixed(1)} \text{ MPa}`,
          String.raw`\sigma_{\text{bearing}} = \frac{P}{d \cdot t} = \frac{${jointForce} \text{ kN}}{${boltDiameter} \text{ mm} \cdot ${plateThickness} \text{ mm}} = ${bearingStress.toFixed(1)} \text{ MPa}`
        ]
      };
    }

    return results;
  }, [subTab, material, customE, customAlpha, axialForce, axialLength, crossType, diameter, rectW, rectH, fos, compositeMode, compL1, compL2, compD1, compD2, compE1, compE2, compForce, tempDelta, thermalLength, thermalArea, constrained, springMode, springK1, springK2, springLoad, shearMode, boltDiameter, plateThickness, jointForce, activeE, activeAlpha]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - STRESS & STRAIN SOLVER REPORT\n`;
    text += `==============================================\n`;
    text += `Tab: ${subTab.toUpperCase()}\n`;
    text += `Material: ${material} (E = ${activeE} GPa, alpha = ${(activeAlpha * 1e6).toFixed(1)}e-6 / °C)\n\n`;

    if (subTab === 'axial') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Axial Force: ${axialForce} kN\n`;
      text += `- Bar Length: ${axialLength} m\n`;
      text += `- Cross Section: ${crossType} (${crossType === 'circle' ? `Diameter = ${diameter} mm` : `Dimensions = ${rectW} x ${rectH} mm`})\n`;
      text += `- Factor of Safety: ${fos}\n\n`;

      text += `RESULTS:\n`;
      text += `- Cross-Sectional Area: ${solvedMath.A_mm2.toFixed(2)} mm²\n`;
      text += `- Normal Stress (sigma): ${solvedMath.stress_MPa.toFixed(2)} MPa\n`;
      text += `- Strain (epsilon): ${(solvedMath.strain * 1e6).toFixed(2)} microstrain\n`;
      text += `- Elongation (delta L): ${solvedMath.deltaL_mm.toFixed(4)} mm\n`;
      text += `- Allowable Stress: ${solvedMath.sigmaAllow.toFixed(2)} MPa\n`;
      text += `- Safety Status: ${solvedMath.safetyStatus}\n`;
    } else if (subTab === 'composite') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Connection Type: ${compositeMode.toUpperCase()}\n`;
      text += `- Applied Load: ${compForce} kN\n`;
      text += `- Segment 1: Length = ${compL1} m, Diameter = ${compD1} mm, E1 = ${compE1} GPa\n`;
      text += `- Segment 2: Length = ${compL2} m, Diameter = ${compD2} mm, E2 = ${compE2} GPa\n\n`;

      text += `RESULTS:\n`;
      if (compositeMode === 'series') {
        text += `- Total Displacement (delta): ${solvedMath.totalDelta_mm.toFixed(4)} mm\n`;
        text += `- Stress in Segment 1: ${solvedMath.stress1.toFixed(2)} MPa\n`;
        text += `- Stress in Segment 2: ${solvedMath.stress2.toFixed(2)} MPa\n`;
      } else {
        text += `- Force in Segment 1: ${solvedMath.P1.toFixed(2)} kN\n`;
        text += `- Force in Segment 2: ${solvedMath.P2.toFixed(2)} kN\n`;
        text += `- Stress in Segment 1: ${solvedMath.stress1.toFixed(2)} MPa\n`;
        text += `- Stress in Segment 2: ${solvedMath.stress2.toFixed(2)} MPa\n`;
      }
    } else if (subTab === 'thermal') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Temperature Change (delta T): ${tempDelta} °C\n`;
      text += `- Member Length: ${thermalLength} m\n`;
      text += `- Cross-sectional Area: ${thermalArea} mm²\n`;
      text += `- Constraint Condition: ${constrained ? 'FULLY CONSTRAINED' : 'FREE EXPANSION'}\n\n`;

      text += `RESULTS:\n`;
      text += `- Free Thermal Expansion: ${solvedMath.freeDelta_mm.toFixed(4)} mm\n`;
      text += `- Thermal Stress (sigma): ${solvedMath.stress_MPa.toFixed(2)} MPa\n`;
      text += `- Constraining Force: ${solvedMath.force_kN.toFixed(2)} kN\n`;
    } else if (subTab === 'springs') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Connection Type: ${springMode.toUpperCase()}\n`;
      text += `- Spring 1 Stiffness (k1): ${springK1} kN/m\n`;
      text += `- Spring 2 Stiffness (k2): ${springK2} kN/m\n`;
      text += `- Applied Load: ${springLoad} kN\n\n`;

      text += `RESULTS:\n`;
      text += `- Equivalent Stiffness (keq): ${solvedMath.keq.toFixed(2)} kN/m\n`;
      text += `- Total Displacement (x): ${solvedMath.disp_mm.toFixed(2)} mm\n`;
    } else if (subTab === 'shear') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Shear Configuration: ${shearMode.toUpperCase()} SHEAR\n`;
      text += `- Bolt Diameter: ${boltDiameter} mm\n`;
      text += `- Plate Thickness: ${plateThickness} mm\n`;
      text += `- Joint Load: ${jointForce} kN\n\n`;

      text += `RESULTS:\n`;
      text += `- Bolt Shear Stress (tau): ${solvedMath.shearStress.toFixed(2)} MPa\n`;
      text += `- Plate Bearing Stress: ${solvedMath.bearingStress.toFixed(2)} MPa\n`;
    }

    return text;
  }, [subTab, material, activeE, activeAlpha, axialForce, axialLength, crossType, diameter, rectW, rectH, fos, compositeMode, compForce, compL1, compD1, compE1, compL2, compD2, compE2, tempDelta, thermalLength, thermalArea, constrained, springMode, springK1, springK2, springLoad, shearMode, boltDiameter, plateThickness, jointForce, solvedMath]);

  // --- Dynamic SVG Diagram ---
  const drawDiagram = () => {
    if (subTab === 'axial') {
      const defFactor = solvedMath.deltaL_mm ? Math.min(30, solvedMath.deltaL_mm * 5) : 0;
      return (
        <svg viewBox="0 0 300 180" className="w-full max-w-[280px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
          {/* Wall constraint */}
          <rect x="15" y="40" width="10" height="100" fill="#475569" />
          {Array.from({ length: 6 }).map((_, idx) => (
            <line key={idx} x1="15" y1={45 + idx * 16} x2="5" y2={55 + idx * 16} stroke="#cbd5e1" strokeWidth="1.5" />
          ))}

          {/* Original Bar outline (dashed) */}
          <rect x="25" y="70" width="160" height="40" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3,3" />

          {/* Deformed Bar */}
          <rect x="25" y="70" width={160 + defFactor} height="40" fill="#818cf8" stroke="#4f46e5" strokeWidth="2.5" opacity="0.85" rx="2" />

          {/* Applied Tension force arrow */}
          <g transform={`translate(${185 + defFactor}, 90)`}>
            <line x1="0" y1="0" x2="50" y2="0" stroke="#ef4444" strokeWidth="2.5" />
            <polygon points="50,0 42,-4 42,4" fill="#ef4444" />
            <text x="25" y="-6" fontSize="9.5" fontWeight="black" fill="#ef4444" textAnchor="middle">P = {axialForce}kN</text>
          </g>

          <text x="105" y="130" fontSize="8" className="fill-slate-400 font-sans" textAnchor="middle">Original L = {axialLength}m</text>
          {solvedMath.deltaL_mm > 0.001 && (
            <text x="105" y="145" fontSize="8" className="fill-indigo-500 font-sans font-bold" textAnchor="middle">Elongation: +{solvedMath.deltaL_mm.toFixed(3)}mm</text>
          )}
        </svg>
      );
    }

    if (subTab === 'composite') {
      const isParallel = compositeMode === 'parallel';
      return (
        <svg viewBox="0 0 300 180" className="w-full max-w-[280px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
          {/* Support wall */}
          <rect x="15" y="40" width="10" height="100" fill="#475569" />

          {isParallel ? (
            <g>
              {/* Parallel components sharing same deformation */}
              <rect x="25" y="60" width="150" height="25" fill="#fca5a5" stroke="#ef4444" strokeWidth="2" />
              <text x="100" y="76" fontSize="8" fill="#7f1d1d" fontWeight="bold">Steel</text>
              <rect x="25" y="90" width="150" height="25" fill="#fde047" stroke="#eab308" strokeWidth="2" />
              <text x="100" y="106" fontSize="8" fill="#713f12" fontWeight="bold">Brass</text>

              <g transform="translate(175, 87)">
                <line x1="0" y1="0" x2="45" y2="0" stroke="#1e3a8a" strokeWidth="2.5" />
                <polygon points="45,0 37,-4 37,4" fill="#1e3a8a" />
              </g>
            </g>
          ) : (
            <g>
              {/* Series components of different areas */}
              <rect x="25" y="65" width="100" height="50" fill="#93c5fd" stroke="#2563eb" strokeWidth="2" />
              <text x="75" y="94" fontSize="8" fill="#1e3a8a" fontWeight="bold">Bar 1</text>
              <rect x="125" y="75" width="80" height="30" fill="#c4b5fd" stroke="#7c3aed" strokeWidth="2" />
              <text x="165" y="94" fontSize="8" fill="#4c1d95" fontWeight="bold">Bar 2</text>

              <g transform="translate(205, 90)">
                <line x1="0" y1="0" x2="45" y2="0" stroke="#ef4444" strokeWidth="2.5" />
                <polygon points="45,0 37,-4 37,4" fill="#ef4444" />
              </g>
            </g>
          )}
        </svg>
      );
    }

    if (subTab === 'thermal') {
      const isHot = tempDelta > 0;
      return (
        <svg viewBox="0 0 300 180" className="w-full max-w-[280px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
          {/* Constraints on both sides if constrained */}
          <rect x="15" y="50" width="10" height="80" fill="#475569" />
          <rect x="225" y="50" width="10" height="80" fill="#475569" />

          {/* Thermal bar */}
          <rect x="25" y="65" width="200" height="50" fill={isHot ? '#fca5a5' : '#93c5fd'} stroke={isHot ? '#ef4444' : '#2563eb'} strokeWidth="2.5" opacity="0.85" rx="3" />
          <text x="125" y="94" fontSize="9" fontWeight="bold" fill="#000" className="dark:fill-white" textAnchor="middle">
            dT = {tempDelta}°C
          </text>
        </svg>
      );
    }

    if (subTab === 'springs') {
      const isParallel = springMode === 'parallel';
      return (
        <svg viewBox="0 0 300 180" className="w-full max-w-[280px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
          <rect x="15" y="30" width="100" height="10" fill="#475569" />

          {isParallel ? (
            <g>
              {/* Parallel Springs (two parallel zigzags) */}
              <path d="M 40 40 L 40 50 L 48 55 L 32 63 L 48 71 L 32 79 L 48 87 L 40 92 L 40 100" fill="none" stroke="#6366f1" strokeWidth="2" />
              <path d="M 90 40 L 90 50 L 98 55 L 82 63 L 98 71 L 82 79 L 98 87 L 90 92 L 90 100" fill="none" stroke="#6366f1" strokeWidth="2" />
              <line x1="30" y1="100" x2="100" y2="100" stroke="#475569" strokeWidth="3" />
              <g transform="translate(65, 100)">
                <line x1="0" y1="0" x2="0" y2="40" stroke="#ef4444" strokeWidth="2" />
                <polygon points="0,40 -3,34 3,34" fill="#ef4444" />
              </g>
            </g>
          ) : (
            <g>
              {/* Series Springs (vertical sequence of two springs) */}
              <path d="M 65 40 L 65 50 L 73 54 L 57 60 L 73 66 L 57 72 L 73 78 L 65 82 L 65 92" fill="none" stroke="#6366f1" strokeWidth="2" />
              <circle cx="65" cy="95" r="4.5" fill="#f59e0b" />
              <path d="M 65 98 L 65 108 L 73 112 L 57 118 L 73 124 L 57 130 L 73 136 L 65 140 L 65 148" fill="none" stroke="#a855f7" strokeWidth="2" />
              <g transform="translate(65, 148)">
                <line x1="0" y1="0" x2="0" y2="25" stroke="#ef4444" strokeWidth="2" />
                <polygon points="0,25 -3,19 3,19" fill="#ef4444" />
              </g>
            </g>
          )}
        </svg>
      );
    }

    if (subTab === 'shear') {
      const isDouble = shearMode === 'double';
      return (
        <svg viewBox="0 0 300 180" className="w-full max-w-[280px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2">
          {/* Double lap joint configuration */}
          {isDouble ? (
            <g>
              {/* Plate members */}
              <rect x="25" y="55" width="120" height="15" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
              <rect x="110" y="75" width="120" height="20" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
              <rect x="25" y="100" width="120" height="15" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
              {/* Bolt */}
              <rect x="90" y="45" width="15" height="80" fill="#f59e0b" stroke="#d97706" strokeWidth="2" rx="1.5" />
              <circle cx="97.5" cy="45" r="9.5" fill="#d97706" />
            </g>
          ) : (
            <g>
              {/* Single Lap joint */}
              <rect x="25" y="65" width="120" height="18" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
              <rect x="110" y="88" width="120" height="18" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
              {/* Bolt */}
              <rect x="90" y="52" width="16" height="66" fill="#f59e0b" stroke="#d97706" strokeWidth="2" rx="1.5" />
              <circle cx="98" cy="52" r="10" fill="#d97706" />
            </g>
          )}
        </svg>
      );
    }
    return null;
  };

  const renderVisualInsights = () => {
    let sigma = 0;
    let tau = 0;
    let yieldStress = 250; 

    if (material === 'Aluminum Alloy') yieldStress = 150;
    else if (material === 'Copper') yieldStress = 70;
    else if (material === 'Titanium') yieldStress = 350;

    if (subTab === 'axial') {
      sigma = solvedMath.stress_MPa || 0;
    } else if (subTab === 'composite') {
      sigma = Math.max(solvedMath.stress1 || 0, solvedMath.stress2 || 0);
    } else if (subTab === 'thermal') {
      sigma = solvedMath.stress_MPa || 0;
    } else if (subTab === 'shear') {
      tau = solvedMath.shearStress || 0;
      sigma = solvedMath.bearingStress || 0;
    }

    const drawStressElement = () => {
      const size = 50;
      const c = 60; 
      const sHalf = size / 2;
      const isTension = sigma >= 0;
      const hasNormal = Math.abs(sigma) > 0.05;
      const hasShear = Math.abs(tau) > 0.05;

      return (
        <svg viewBox="0 0 120 120" className="w-24 h-24 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1 shadow-inner">
          <rect x={c - sHalf} y={c - sHalf} width={size} height={size} fill="none" stroke="#6366f1" strokeWidth="2" className="dark:stroke-indigo-500" />
          <text x={c} y={c + 3} fontSize="6" fontWeight="bold" textAnchor="middle" fill="#6366f1" className="dark:fill-indigo-400">ELEMENT</text>

          {hasNormal && (
            <g>
              <line x1={c + sHalf} y1={c} x2={isTension ? c + sHalf + 18 : c + sHalf - 12} y2={c} stroke="#ef4444" strokeWidth="1.5" />
              <polygon points={isTension ? `${c+sHalf+18},${c} ${c+sHalf+12},${c-2.5} ${c+sHalf+12},${c+2.5}` : `${c+sHalf-12},${c} ${c+sHalf-6},${c-2.5} ${c+sHalf-6},${c+2.5}`} fill="#ef4444" />
              <line x1={c - sHalf} y1={c} x2={isTension ? c - sHalf - 18 : c - sHalf + 12} y2={c} stroke="#ef4444" strokeWidth="1.5" />
              <polygon points={isTension ? `${c-sHalf-18},${c} ${c-sHalf-12},${c-2.5} ${c-sHalf-12},${c+2.5}` : `${c-sHalf+12},${c} ${c-sHalf+6},${c-2.5} ${c-sHalf+6},${c+2.5}`} fill="#ef4444" />
              <text x={c + sHalf + 2} y={c - 4} fontSize="6" fontWeight="bold" fill="#ef4444" textAnchor="start">σ</text>
            </g>
          )}

          {hasShear && (
            <g>
              <line x1={c + sHalf + 4} y1={c + sHalf} x2={c + sHalf + 4} y2={c - sHalf} stroke="#eab308" strokeWidth="1" />
              <polygon points={`${c+sHalf+4},${c-sHalf} ${c+sHalf+2},${c-sHalf+3} ${c+sHalf+6},${c-sHalf+3}`} fill="#eab308" />
              <line x1={c - sHalf - 4} y1={c - sHalf} x2={c - sHalf - 4} y2={c + sHalf} stroke="#eab308" strokeWidth="1" />
              <polygon points={`${c-sHalf-4},${c+sHalf} ${c-sHalf-6},${c+sHalf-3} ${c-sHalf-2},${c+sHalf-3}`} fill="#eab308" />
              <line x1={c - sHalf} y1={c - sHalf - 4} x2={c + sHalf} y2={c - sHalf - 4} stroke="#eab308" strokeWidth="1" />
              <polygon points={`${c+sHalf},${c-sHalf-4} ${c+sHalf-3},${c-sHalf-6} ${c+sHalf-3},${c-sHalf-2}`} fill="#eab308" />
              <line x1={c + sHalf} y1={c + sHalf + 4} x2={c - sHalf} y2={c + sHalf + 4} stroke="#eab308" strokeWidth="1" />
              <polygon points={`${c-sHalf},${c+sHalf+4} ${c-sHalf+3},${c+sHalf+2} ${c-sHalf+3},${c+sHalf+6}`} fill="#eab308" />
              <text x={c} y={c - sHalf - 6} fontSize="6" fontWeight="bold" fill="#eab308" textAnchor="middle">τ</text>
            </g>
          )}
        </svg>
      );
    };

    const drawCurve = () => {
      const yieldRatio = Math.min(1.2, (sigma + tau) / yieldStress);
      let activeX = 20;
      let activeY = 100;
      let pathD = '';

      if (material === 'Aluminum Alloy') {
        pathD = 'M 20,100 Q 60,70 85,45 T 115,30';
        activeX = 20 + yieldRatio * 80;
        activeY = 100 - Math.pow(yieldRatio, 0.6) * 70;
      } else {
        pathD = 'M 20,100 L 45,65 L 60,65 Q 85,38 100,35 L 115,50';
        if (yieldRatio <= 1.0) {
          activeX = 20 + yieldRatio * 25;
          activeY = 100 - yieldRatio * 35;
        } else {
          const plasticRatio = Math.min(1, (yieldRatio - 1.0) / 0.2);
          activeX = 45 + plasticRatio * 15;
          activeY = 65;
        }
      }

      return (
        <svg viewBox="0 0 120 120" className="w-24 h-24 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1 shadow-inner">
          <line x1="20" y1="100" x2="115" y2="100" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="20" y1="15" x2="20" y2="100" stroke="#94a3b8" strokeWidth="1.2" />
          <path d={pathD} fill="none" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" />

          {(sigma > 0.05 || tau > 0.05) && (
            <g>
              <circle cx={activeX} cy={activeY} r="3.5" fill="#f43f5e" className="animate-ping" />
              <circle cx={activeX} cy={activeY} r="2.5" fill="#f43f5e" />
            </g>
          )}

          <line x1="17" y1="65" x2="20" y2="65" stroke="#f43f5e" strokeWidth="1" />
          <text x="15" y="67" fontSize="5.5" className="fill-rose-500 font-mono font-bold" textAnchor="end">S_y</text>
        </svg>
      );
    };

    return (
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2">
        <div className="flex flex-col items-center space-y-1 bg-white dark:bg-slate-950 p-2 rounded-xl border border-slate-100 dark:border-slate-900">
          <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Stress Element</span>
          {drawStressElement()}
        </div>
        <div className="flex flex-col items-center space-y-1 bg-white dark:bg-slate-950 p-2 rounded-xl border border-slate-100 dark:border-slate-900">
          <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Stress-Strain Curve</span>
          {drawCurve()}
        </div>
      </div>
    );
  };

  const resultUI = (
    <div className="space-y-4">
      {/* Subtab Solved Display Boxes */}
      {subTab === 'axial' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-400">Normal Stress</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
                {solvedMath.stress_MPa?.toFixed(1)} MPa
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-400">Allowable Limits</span>
              <span className={`text-2xl font-black block mt-1 font-mono ${
                solvedMath.safetyStatus === 'SAFE' ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                {solvedMath.sigmaAllow?.toFixed(1)} MPa
              </span>
            </div>
          </div>
          
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Axial Elongation</span>
            <span className="text-2xl font-black text-indigo-650 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.deltaL_mm?.toFixed(4)} mm
            </span>
          </div>
        </div>
      )}

      {subTab === 'composite' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Stress in Bar 1</span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.stress1?.toFixed(1)} MPa
            </span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Stress in Bar 2</span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.stress2?.toFixed(1)} MPa
            </span>
          </div>
        </div>
      )}

      {subTab === 'thermal' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-400">Thermal Stress</span>
              <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
                {solvedMath.stress_MPa?.toFixed(1)} MPa
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-400">Free Expansion</span>
              <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
                {solvedMath.freeDelta_mm?.toFixed(3)} mm
              </span>
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Constraining Force</span>
            <span className="text-2xl font-black text-amber-600 block mt-1 font-mono">
              {solvedMath.force_kN?.toFixed(1)} kN
            </span>
          </div>
        </div>
      )}

      {subTab === 'springs' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">K Equivalent</span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.keq?.toFixed(2)} kN/m
            </span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Displacement</span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.disp_mm?.toFixed(1)} mm
            </span>
          </div>
        </div>
      )}

      {subTab === 'shear' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Shear Stress</span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.shearStress?.toFixed(1)} MPa
            </span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
            <span className="block text-xs font-semibold text-slate-400">Bearing Stress</span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block mt-1 font-mono">
              {solvedMath.bearingStress?.toFixed(1)} MPa
            </span>
          </div>
        </div>
      )}

      {/* Visual insights footer */}
      {subTab !== 'springs' && renderVisualInsights()}
    </div>
  );

  const solutionUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-3">
        <span className="block font-bold text-slate-655 dark:text-slate-455 uppercase tracking-wider text-[10px]">
          Equation Substitutions
        </span>
        <div className="space-y-2">
          {solvedMath.steps?.map((step: string, idx: number) => (
            <div key={idx} className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <Latex formula={step} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const theoryUI = (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>
        <strong>Stress (<Latex formula="\sigma" />)</strong> is the internal resisting force per unit area, while <strong>Strain (<Latex formula="\epsilon" />)</strong> is the deformation displacement relative to the original length.
      </p>
      <p>
        <strong>Hooke's Law:</strong> Within the elastic limit, stress is directly proportional to strain:
        <Latex formula={String.raw`\sigma = E \cdot \epsilon`} block />
      </p>
      <p>
        <strong>Thermal Stress:</strong> If a bar is constrained between rigid structures, changes in temperature develop compressive/tensile forces:
        <Latex formula={String.raw`\sigma_{\text{thermal}} = E \cdot \alpha \cdot \Delta T`} block />
      </p>
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-455 font-semibold mb-1">Axial Stiffness:</span>
        <Latex formula={String.raw`k = \frac{AE}{L}`} />
      </div>
      <div className="p-3 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-805 rounded-xl">
        <span className="block text-slate-455 font-semibold mb-1">Bolt Shear Stress:</span>
        <Latex formula={String.raw`\tau = \frac{P}{n \cdot A}`} />
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Stress & Strain"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={drawDiagram()}
      solution={solutionUI}
      result={resultUI}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.stressStrain?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.stressStrain?.map((app) => (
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
        {/* Sub-tab switcher */}
        <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
          {[
            { id: 'axial', label: 'Axial Stress' },
            { id: 'composite', label: 'Composite Bars' },
            { id: 'thermal', label: 'Thermal Stress' },
            { id: 'springs', label: 'Spring Systems' },
            { id: 'shear', label: 'Bolt Shear' }
          ].map(item => (
            <button
              key={item.id}
              onClick={() => setSubTab(item.id as SubTab)}
              className={`py-1.5 px-1 rounded-lg text-center transition-colors text-[10px] sm:text-xs ${
                subTab === item.id
                  ? 'bg-indigo-650 text-white font-bold shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-655 dark:text-slate-455 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="h-px bg-slate-200 dark:bg-slate-800 my-2" />

        {/* Common material selector */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="block text-[10px] text-slate-500 mb-0.5">Material</label>
            <select
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none h-7"
            >
              {materialPresets.map(m => (
                <option key={m.name} value={m.name}>{m.name}</option>
              ))}
            </select>
          </div>
          {material === 'Custom' && (
            <div>
              <label className="block text-[10px] text-slate-550 mb-0.5">Modulus E (GPa)</label>
              <input
                type="number"
                value={customE}
                onChange={(e) => setCustomE(parseFloat(e.target.value) || 200)}
                className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Dynamic Inputs depending on subtab */}
        <div className="space-y-3 text-xs">
          {subTab === 'axial' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Force (kN)</label>
                  <input
                    type="number"
                    value={axialForce}
                    onChange={(e) => setAxialForce(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Length (m)</label>
                  <input
                    type="number"
                    value={axialLength}
                    onChange={(e) => setAxialLength(parseFloat(e.target.value) || 1)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Cross Section</label>
                  <select
                    value={crossType}
                    onChange={(e) => setCrossType(e.target.value as any)}
                    className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded h-7"
                  >
                    <option value="circle">Circular (Diameter)</option>
                    <option value="rectangle">Rectangular</option>
                  </select>
                </div>
                {crossType === 'circle' ? (
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Diameter (mm)</label>
                    <input
                      type="number"
                      value={diameter}
                      onChange={(e) => setDiameter(parseFloat(e.target.value) || 10)}
                      className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1">
                    <div>
                      <label className="block text-[8px] text-slate-500 mb-0.5">Width</label>
                      <input
                        type="number"
                        value={rectW}
                        onChange={(e) => setRectW(parseFloat(e.target.value) || 10)}
                        className="w-full px-1 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] text-slate-500 mb-0.5">Height</label>
                      <input
                        type="number"
                        value={rectH}
                        onChange={(e) => setRectH(parseFloat(e.target.value) || 10)}
                        className="w-full px-1 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {subTab === 'composite' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Bar Connection Mode</label>
                <select
                  value={compositeMode}
                  onChange={(e) => setCompositeMode(e.target.value as any)}
                  className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded h-7"
                >
                  <option value="series">Series (Connected End-to-End)</option>
                  <option value="parallel">Parallel (Clamped Side-by-Side)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Applied Load (kN)</label>
                  <input
                    type="number"
                    value={compForce}
                    onChange={(e) => setCompForce(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {subTab === 'thermal' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Temp Change dT (°C)</label>
                  <input
                    type="number"
                    value={tempDelta}
                    onChange={(e) => setTempDelta(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Bar Area (mm²)</label>
                  <input
                    type="number"
                    value={thermalArea}
                    onChange={(e) => setThermalArea(parseFloat(e.target.value) || 100)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {subTab === 'springs' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Spring Combination</label>
                <select
                  value={springMode}
                  onChange={(e) => setSpringMode(e.target.value as any)}
                  className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded h-7"
                >
                  <option value="series">Series Arrangement</option>
                  <option value="parallel">Parallel Arrangement</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">k1 Stiffness (kN/m)</label>
                  <input
                    type="number"
                    value={springK1}
                    onChange={(e) => setSpringK1(parseFloat(e.target.value) || 1)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">k2 Stiffness (kN/m)</label>
                  <input
                    type="number"
                    value={springK2}
                    onChange={(e) => setSpringK2(parseFloat(e.target.value) || 1)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Applied Load (kN)</label>
                <input
                  type="number"
                  value={springLoad}
                  onChange={(e) => setSpringLoad(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                />
              </div>
            </div>
          )}

          {subTab === 'shear' && (
            <div className="space-y-2">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Joint Connection</label>
                <select
                  value={shearMode}
                  onChange={(e) => setShearMode(e.target.value as any)}
                  className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded h-7"
                >
                  <option value="single">Single Lap (1 shear plane)</option>
                  <option value="double">Double Lap (2 shear planes)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Bolt Diameter (mm)</label>
                  <input
                    type="number"
                    value={boltDiameter}
                    onChange={(e) => setBoltDiameter(parseFloat(e.target.value) || 1)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Plate Thickness (mm)</label>
                  <input
                    type="number"
                    value={plateThickness}
                    onChange={(e) => setPlateThickness(parseFloat(e.target.value) || 1)}
                    className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Joint Force (kN)</label>
                <input
                  type="number"
                  value={jointForce}
                  onChange={(e) => setJointForce(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </SolverLayout>
  );
};
