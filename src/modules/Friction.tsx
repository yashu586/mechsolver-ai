import React, { useState, useMemo, useRef } from 'react';
import { SolverLayout } from '../components/SolverLayout';
import { Latex } from '../components/Latex';
import { commonMistakes } from '../data/commonMistakes';
import { realWorldApplications } from '../data/applications';
import { Info } from 'lucide-react';

type SubTab = 'horizontal' | 'incline' | 'coefficient' | 'rigid-body' | 'ladder' | 'belt' | 'interactive';

export const Friction: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('horizontal');

  // --- TAB 1 & 2 & 3: Simple Block inputs (Preserved) ---
  const [mass, setMass] = useState(10); // kg
  const [muS, setMuS] = useState(0.4);
  const [muK, setMuK] = useState(0.3);
  const [appliedF, setAppliedF] = useState(50); // N
  const [forceAngle, setForceAngle] = useState(0); // degrees
  const [forceType, setForceType] = useState<'pull' | 'push'>('pull');
  const [inclineAngle, setInclineAngle] = useState(30); // degrees
  const [inclineF, setInclineF] = useState(20); // N
  const [fricForce, setFricForce] = useState(30); // N
  const [normalForce, setNormalForce] = useState(80); // N
  const [reposeAngle, setReposeAngle] = useState(25); // degrees

  // --- TAB 4: Rigid Body Tipping vs Sliding inputs ---
  const [rbWidth, setRbWidth] = useState(4); // m
  const [rbHeight, setRbHeight] = useState(6); // m
  const [rbMass, setRbMass] = useState(20); // kg
  const [rbAppliedP, setRbAppliedP] = useState(60); // N
  const [rbAppliedHeight, setRbAppliedHeight] = useState(4); // m (from bottom)
  const [rbAppliedAngle, setRbAppliedAngle] = useState(0); // deg (relative to horizontal)
  const [rbMuS, setRbMuS] = useState(0.4);

  // --- TAB 5: Ladder Friction inputs ---
  const [ladderL, setLadderL] = useState(6); // m
  const [ladderAngle, setLadderAngle] = useState(60); // degrees
  const [ladderMass, setLadderMass] = useState(15); // kg
  const [climberMass, setClimberMass] = useState(70); // kg
  const [climberDist, setClimberDist] = useState(4); // m along ladder from base
  const [ladderMuFloor, setLadderMuFloor] = useState(0.45);

  // --- TAB 6: Belt Friction inputs ---
  const [beltTarget, setBeltTarget] = useState<'T1' | 'T2' | 'mu' | 'beta'>('T1');
  const [beltT1, setBeltT1] = useState(150); // N
  const [beltT2, setBeltT2] = useState(60); // N
  const [beltMu, setBeltMu] = useState(0.3);
  const [beltBeta, setBeltBeta] = useState(180); // degrees

  // --- TAB 7: Interactive Problem Builder states ---
  const [builderTemplate, setBuilderTemplate] = useState<'horizontal' | 'incline' | 'tipping' | 'ladder' | 'belt' | 'wedge'>('horizontal');
  const [roughContact, setRoughContact] = useState(true);
  const [wedgeAngle, setWedgeAngle] = useState(15); // degrees
  const [wedgeMass, setWedgeMass] = useState(50); // kg
  const [wedgeMu, setWedgeMu] = useState(0.25);
  const [wedgeLoad, setWedgeLoad] = useState(1000); // N

  // Dragging interaction state
  const [dragTarget, setDragTarget] = useState<'force' | 'incline' | 'ladder' | 'climber' | 'belt' | 'wedge' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleReset = () => {
    setMass(10);
    setMuS(0.4);
    setMuK(0.3);
    setAppliedF(50);
    setForceAngle(0);
    setForceType('pull');
    setInclineAngle(30);
    setInclineF(20);
    setFricForce(30);
    setNormalForce(80);
    setReposeAngle(25);

    // Rigid body tipping
    setRbWidth(4);
    setRbHeight(6);
    setRbMass(20);
    setRbAppliedP(60);
    setRbAppliedHeight(4);
    setRbAppliedAngle(0);
    setRbMuS(0.4);

    // Ladder
    setLadderL(6);
    setLadderAngle(60);
    setLadderMass(15);
    setClimberMass(70);
    setClimberDist(4);
    setLadderMuFloor(0.45);

    // Belt
    setBeltT1(150);
    setBeltT2(60);
    setBeltMu(0.3);
    setBeltBeta(180);

    // Interactive problem builder
    setBuilderTemplate('horizontal');
    setRoughContact(true);
    setWedgeAngle(15);
    setWedgeMass(50);
    setWedgeMu(0.25);
    setWedgeLoad(1000);
  };

  const handleTryExample = () => {
    if (subTab === 'horizontal') {
      setMass(12);
      setAppliedF(60);
      setForceAngle(20);
      setForceType('pull');
      setMuS(0.5);
      setMuK(0.4);
    } else if (subTab === 'incline') {
      setMass(15);
      setInclineAngle(25);
      setInclineF(40);
      setMuS(0.45);
      setMuK(0.35);
    } else if (subTab === 'coefficient') {
      setFricForce(35);
      setNormalForce(100);
      setReposeAngle(22);
    } else if (subTab === 'rigid-body') {
      setRbWidth(4);
      setRbHeight(6);
      setRbMass(20);
      setRbAppliedP(75);
      setRbAppliedHeight(5);
      setRbAppliedAngle(0);
      setRbMuS(0.45);
    } else if (subTab === 'ladder') {
      setLadderL(6);
      setLadderAngle(55);
      setLadderMass(15);
      setClimberMass(75);
      setClimberDist(4.5);
      setLadderMuFloor(0.4);
    } else if (subTab === 'belt') {
      setBeltTarget('T1');
      setBeltT2(50);
      setBeltMu(0.35);
      setBeltBeta(180);
    } else if (subTab === 'interactive') {
      if (builderTemplate === 'horizontal') {
        setMass(15);
        setAppliedF(75);
        setForceAngle(15);
        setMuS(0.45);
      } else if (builderTemplate === 'incline') {
        setMass(10);
        setInclineAngle(35);
        setInclineF(50);
      } else if (builderTemplate === 'tipping') {
        setRbAppliedP(80);
        setRbAppliedHeight(4.5);
      } else if (builderTemplate === 'ladder') {
        setClimberDist(3);
        setLadderAngle(65);
      } else if (builderTemplate === 'belt') {
        setBeltBeta(240);
        setBeltMu(0.4);
      } else if (builderTemplate === 'wedge') {
        setWedgeAngle(12);
        setWedgeLoad(1200);
        setWedgeMu(0.3);
      }
    }
  };

  // --- CALCULATIONS ---
  const g = 9.81;

  const resolvedMath = useMemo(() => {
    let result: any = {};

    const activeMode = subTab === 'interactive' ? (builderTemplate === 'tipping' ? 'rigid-body' : builderTemplate) : subTab;
    const activeMuS = subTab === 'interactive' && !roughContact ? 0 : muS;
    const activeMuK = subTab === 'interactive' && !roughContact ? 0 : muK;
    const activeRbMuS = subTab === 'interactive' && !roughContact ? 0 : rbMuS;
    const activeLadderMuFloor = subTab === 'interactive' && !roughContact ? 0 : ladderMuFloor;
    const activeBeltMu = subTab === 'interactive' && !roughContact ? 0 : beltMu;

    if (activeMode === 'horizontal') {
      const W = mass * g;
      const rad = (forceAngle * Math.PI) / 180;
      const fY = appliedF * Math.sin(rad);
      const fX = appliedF * Math.cos(rad);

      const normal = forceType === 'pull' ? W - fY : W + fY;
      const normalCorrected = normal < 0 ? 0 : normal;
      const limitingF = activeMuS * normalCorrected;

      let slides = false;
      let activeFric = 0;
      let accel = 0;

      if (fX > limitingF) {
        slides = true;
        activeFric = activeMuK * normalCorrected;
        accel = mass > 0 ? (fX - activeFric) / mass : 0;
      } else {
        slides = false;
        activeFric = fX;
        accel = 0;
      }

      result = {
        W, normal: normalCorrected, limitingF, activeFric, accel, slides,
        steps: [
          String.raw`W = m \cdot g = ${mass} \cdot 9.81 = ${W.toFixed(1)} \text{ N}`,
          String.raw`N = W ${forceType === 'pull' ? '-' : '+'} F\sin\theta = ${W.toFixed(1)} ${forceType === 'pull' ? '-' : '+'} ${appliedF}\sin(${forceAngle}^\circ) = ${normalCorrected.toFixed(1)} \text{ N}`,
          String.raw`f_{\text{max}} = \mu_s N = ${activeMuS} \cdot ${normalCorrected.toFixed(1)} = ${limitingF.toFixed(1)} \text{ N}`,
          String.raw`F_x = F\cos\theta = ${appliedF}\cos(${forceAngle}^\circ) = ${fX.toFixed(1)} \text{ N}`,
          fX > limitingF
            ? String.raw`\text{Since } F_x > f_{\text{max}} \text{, the block slides. } f_k = \mu_k N = ${activeMuK} \cdot ${normalCorrected.toFixed(1)} = ${activeFric.toFixed(1)} \text{ N}`
            : String.raw`\text{Since } F_x \le f_{\text{max}} \text{, the block remains stationary. } f_s = F_x = ${activeFric.toFixed(1)} \text{ N}`,
          fX > limitingF
            ? String.raw`a = \frac{F_x - f_k}{m} = \frac{${fX.toFixed(1)} - ${activeFric.toFixed(1)}}{${mass}} = ${accel.toFixed(2)} \text{ m/s}^2`
            : String.raw`a = 0 \text{ m/s}^2`
        ]
      };
    } else if (activeMode === 'incline') {
      const W = mass * g;
      const rad = (inclineAngle * Math.PI) / 180;
      const normal = W * Math.cos(rad);
      const gravityParallel = W * Math.sin(rad);

      const limitingF = activeMuS * normal;

      const netForceParallel = inclineF - gravityParallel;
      const forceNeeded = Math.abs(netForceParallel);

      let slides = false;
      let activeFric = 0;
      let accel = 0;
      let slipDirection = 'none';

      if (forceNeeded > limitingF) {
        slides = true;
        activeFric = activeMuK * normal;
        accel = mass > 0 ? (forceNeeded - activeFric) / mass : 0;
        slipDirection = netForceParallel > 0 ? 'upward' : 'downward';
      } else {
        slides = false;
        activeFric = forceNeeded;
        accel = 0;
        slipDirection = 'none';
      }

      result = {
        W, normal, gravityParallel, limitingF, activeFric, accel, slides, slipDirection,
        steps: [
          String.raw`W = m \cdot g = ${mass} \cdot 9.81 = ${W.toFixed(1)} \text{ N}`,
          String.raw`N = W\cos\theta = ${W.toFixed(1)}\cos(${inclineAngle}^\circ) = ${normal.toFixed(1)} \text{ N}`,
          String.raw`W_{\parallel} = W\sin\theta = ${W.toFixed(1)}\sin(${inclineAngle}^\circ) = ${gravityParallel.toFixed(1)} \text{ N}`,
          String.raw`f_{\text{max}} = \mu_s N = ${activeMuS} \cdot ${normal.toFixed(1)} = ${limitingF.toFixed(1)} \text{ N}`,
          String.raw`F_{\text{parallel, net}} = F_{\text{applied}} - W_{\parallel} = ${inclineF} - ${gravityParallel.toFixed(1)} = ${netForceParallel.toFixed(1)} \text{ N}`,
          Math.abs(netForceParallel) > limitingF
            ? String.raw`\text{Since } |F_{\text{parallel, net}}| > f_{\text{max}} \text{, sliding occurs. } f_k = \mu_k N = ${activeMuK} \cdot ${normal.toFixed(1)} = ${(activeMuK * normal).toFixed(1)} \text{ N}`
            : String.raw`\text{Since } |F_{\text{parallel, net}}| \le f_{\text{max}} \text{, the block is static. } f_s = |F_{\text{parallel, net}}| = ${activeFric.toFixed(1)} \text{ N}`
        ]
      };
    } else if (activeMode === 'coefficient') {
      const calcMu = normalForce > 0 ? fricForce / normalForce : 0;
      const reposeMu = Math.tan((reposeAngle * Math.PI) / 180);
      result = {
        calcMu, reposeMu,
        steps: [
          String.raw`\text{Direct Coeff: } \mu = \frac{f}{N} = \frac{${fricForce}}{${normalForce}} = ${calcMu.toFixed(3)}`,
          String.raw`\text{Repose angle limit: } \mu_s = \tan\theta_{\text{repose}} = \tan(${reposeAngle}^\circ) = ${reposeMu.toFixed(3)}`
        ]
      };
    } else if (activeMode === 'rigid-body') {
      const W = rbMass * g;
      const rad = (rbAppliedAngle * Math.PI) / 180;
      
      const P_slide = (activeRbMuS * W) / (Math.cos(rad) + activeRbMuS * Math.sin(rad));
      const P_tip = (W * (rbWidth / 2)) / (rbAppliedHeight * Math.cos(rad) + (rbWidth / 2) * Math.sin(rad));

      const isTippingFirst = P_tip < P_slide;
      const impendingP = Math.min(P_slide, P_tip);

      let status = 'Static';
      if (rbAppliedP >= impendingP) {
        status = isTippingFirst ? 'Tipping' : 'Sliding';
      }

      const currentN = W - rbAppliedP * Math.sin(rad);
      let xN = 0;
      if (currentN > 0.1) {
        xN = (rbAppliedP * Math.cos(rad) * rbAppliedHeight) / currentN;
      } else {
        xN = rbWidth / 2;
      }
      const xN_capped = Math.min(rbWidth / 2, Math.max(-rbWidth / 2, xN));

      result = {
        W, P_slide, P_tip, isTippingFirst, impendingP, status, xN: xN_capped, currentN,
        steps: [
          String.raw`W = m \cdot g = ${rbMass} \cdot 9.81 = ${W.toFixed(1)} \text{ N}`,
          String.raw`P_{\text{slide}} = \frac{\mu_s W}{\cos\theta + \mu_s\sin\theta} = \frac{${activeRbMuS} \cdot ${W.toFixed(1)}}{\cos(${rbAppliedAngle}^\circ) + ${activeRbMuS}\sin(${rbAppliedAngle}^\circ)} = ${P_slide.toFixed(1)} \text{ N}`,
          String.raw`P_{\text{tip}} = \frac{W \cdot (b/2)}{h_P \cos\theta + (b/2)\sin\theta} = \frac{${W.toFixed(1)} \cdot ${rbWidth/2}}{${rbAppliedHeight}\cos(${rbAppliedAngle}^\circ) + ${rbWidth/2}\sin(${rbAppliedAngle}^\circ)} = ${P_tip.toFixed(1)} \text{ N}`,
          isTippingFirst
            ? String.raw`\text{Since } P_{\text{tip}} < P_{\text{slide}} \text{, the block tips before sliding. Critical force = } ${P_tip.toFixed(1)} \text{ N}`
            : String.raw`\text{Since } P_{\text{slide}} < P_{\text{tip}} \text{, the block slides before tipping. Critical force = } ${P_slide.toFixed(1)} \text{ N}`
        ]
      };
    } else if (activeMode === 'ladder') {
      const W_ladder = ladderMass * g;
      const W_climber = climberMass * g;
      const rad = (ladderAngle * Math.PI) / 180;

      const N_B = W_ladder + W_climber;
      const M_gravity = (W_ladder * (ladderL / 2) + W_climber * climberDist) * Math.cos(rad);
      const N_A = M_gravity / (ladderL * Math.sin(rad));
      const f_B = N_A;

      const max_fB = activeLadderMuFloor * N_B;
      const isSlipping = f_B > max_fB;

      const ratio = (W_ladder / 2 + W_climber * (climberDist / ladderL)) / (Math.max(0.01, activeLadderMuFloor) * (W_ladder + W_climber));
      const minAngleRad = Math.atan(ratio);
      const minAngleDeg = (minAngleRad * 180) / Math.PI;

      result = {
        W_ladder, W_climber, N_B, N_A, f_B, max_fB, isSlipping, minAngleDeg,
        steps: [
          String.raw`W_{\text{ladder}} = ${ladderMass} \cdot 9.81 = ${W_ladder.toFixed(1)} \text{ N}`,
          String.raw`W_{\text{climber}} = ${climberMass} \cdot 9.81 = ${W_climber.toFixed(1)} \text{ N}`,
          String.raw`N_B = W_{\text{ladder}} + W_{\text{climber}} = ${N_B.toFixed(1)} \text{ N}`,
          String.raw`\Sigma M_B = 0 \implies N_A \cdot L\sin\theta - (W_{\text{ladder}}\frac{L}{2} + W_{\text{climber}}d)\cos\theta = 0`,
          String.raw`N_A = \frac{(${W_ladder.toFixed(1)} \cdot ${ladderL/2} + ${W_climber.toFixed(1)} \cdot ${climberDist})\cos(${ladderAngle}^\circ)}{${ladderL}\sin(${ladderAngle}^\circ)} = ${N_A.toFixed(1)} \text{ N}`,
          String.raw`f_B = N_A = ${f_B.toFixed(1)} \text{ N}`,
          String.raw`f_{B,\text{limit}} = \mu_f N_B = ${activeLadderMuFloor} \cdot ${N_B.toFixed(1)} = ${max_fB.toFixed(1)} \text{ N}`,
          isSlipping
            ? String.raw`\text{Since } f_B > f_{B,\text{limit}} \text{, the ladder slips and falls!}`
            : String.raw`\text{Since } f_B \le f_{B,\text{limit}} \text{, the ladder remains stable.}`
        ]
      };
    } else if (activeMode === 'belt') {
      const betaRad = (beltBeta * Math.PI) / 180;
      let calculatedVal = 0;
      let steps: string[] = [];

      if (beltTarget === 'T1') {
        calculatedVal = beltT2 * Math.exp(activeBeltMu * betaRad);
        steps = [
          String.raw`T_1 = T_2 \cdot e^{\mu \cdot \beta_{\text{rad}}}`,
          String.raw`T_1 = ${beltT2} \cdot e^{${activeBeltMu} \cdot ${betaRad.toFixed(3)}} = ${calculatedVal.toFixed(1)} \text{ N}`
        ];
      } else if (beltTarget === 'T2') {
        calculatedVal = beltT1 / Math.exp(activeBeltMu * betaRad);
        steps = [
          String.raw`T_2 = T_1 / e^{\mu \cdot \beta_{\text{rad}}}`,
          String.raw`T_2 = ${beltT1} / e^{${activeBeltMu} \cdot ${betaRad.toFixed(3)}} = ${calculatedVal.toFixed(1)} \text{ N}`
        ];
      } else if (beltTarget === 'mu') {
        if (beltT1 > beltT2 && beltT2 > 0) {
          calculatedVal = Math.log(beltT1 / beltT2) / betaRad;
        }
        steps = [
          String.raw`\mu = \ln(T_1 / T_2) / \beta_{\text{rad}}`,
          String.raw`\mu = \ln(${beltT1} / ${beltT2}) / ${betaRad.toFixed(3)} = ${calculatedVal.toFixed(3)}`
        ];
      } else if (beltTarget === 'beta') {
        if (beltT1 > beltT2 && beltT2 > 0 && activeBeltMu > 0) {
          const betaR = Math.log(beltT1 / beltT2) / activeBeltMu;
          calculatedVal = (betaR * 180) / Math.PI;
        }
        steps = [
          String.raw`\beta_{\text{rad}} = \ln(T_1 / T_2) / \mu`,
          String.raw`\beta = ${calculatedVal.toFixed(1)}^\circ`
        ];
      }

      result = {
        calculatedVal, steps
      };
    } else if (activeMode === 'wedge') {
      const W = wedgeLoad;
      const theta = (wedgeAngle * Math.PI) / 180;
      const mu = activeMuS;
      const phi = Math.atan(mu);
      const forceP = W * Math.tan(theta + 2 * phi);
      const isSelfLocking = theta <= 2 * phi;

      result = {
        W, forceP, isSelfLocking,
        steps: [
          String.raw`W_{\text{load}} = ${W.toFixed(1)} \text{ N}`,
          String.raw`\theta_{\text{wedge}} = ${wedgeAngle}^\circ`,
          String.raw`\mu_s = ${mu.toFixed(2)} \implies \phi_s = \arctan(${mu.toFixed(2)}) = ${(phi * 180 / Math.PI).toFixed(1)}^\circ`,
          String.raw`P = W \tan(\theta + 2\phi_s) = ${W.toFixed(1)} \tan(${wedgeAngle}^\circ + 2 \cdot ${(phi * 180 / Math.PI).toFixed(1)}^\circ) = ${forceP.toFixed(1)} \text{ N}`,
          isSelfLocking
            ? String.raw`\text{Since } \theta \le 2\phi_s \text{, the wedge is self-locking (will not slip out when P is removed).}`
            : String.raw`\text{Since } \theta > 2\phi_s \text{, the wedge is not self-locking (will slip out when P is removed).}`
        ]
      };
    }

    return result;
  }, [subTab, mass, muS, muK, appliedF, forceAngle, forceType, inclineAngle, inclineF, fricForce, normalForce, reposeAngle, rbWidth, rbHeight, rbMass, rbAppliedP, rbAppliedHeight, rbAppliedAngle, rbMuS, ladderL, ladderAngle, ladderMass, climberMass, climberDist, ladderMuFloor, beltTarget, beltT1, beltT2, beltMu, beltBeta, builderTemplate, roughContact, wedgeAngle, wedgeMass, wedgeMu, wedgeLoad]);

  const exportContent = useMemo(() => {
    let text = `MECHSOLVER AI - FRICTION SOLVER REPORT\n`;
    text += `=======================================\n`;
    text += `Tab: ${subTab.toUpperCase()}\n`;
    if (subTab === 'interactive') {
      text += `Interactive Problem Builder - Active Template: ${builderTemplate.toUpperCase()}\n`;
      text += `Contact Condition: ${roughContact ? 'ROUGH (Frictional)' : 'SMOOTH (Frictionless)'}\n`;
    }
    text += `\n`;

    const activeMode = subTab === 'interactive' ? (builderTemplate === 'tipping' ? 'rigid-body' : builderTemplate) : subTab;

    if (activeMode === 'horizontal') {
      const W = mass * 9.81;
      text += `INPUT PARAMETERS:\n`;
      text += `- Mass: ${mass} kg\n`;
      text += `- Applied Force: ${appliedF} N\n`;
      text += `- Force Angle: ${forceAngle}°\n`;
      text += `- Force Type: ${forceType}\n`;
      text += `- Static Coefficient (mu_s): ${roughContact || subTab !== 'interactive' ? muS : 0}\n`;
      text += `- Kinetic Coefficient (mu_k): ${roughContact || subTab !== 'interactive' ? muK : 0}\n\n`;
      text += `RESULTS:\n`;
      text += `- Weight (W): ${W.toFixed(2)} N\n`;
      text += `- Normal Force (N): ${resolvedMath.normal?.toFixed(2)} N\n`;
      text += `- Max Static Friction (f_max): ${resolvedMath.limitingF?.toFixed(2)} N\n`;
      text += `- Active Friction Force: ${resolvedMath.activeFric?.toFixed(2)} N\n`;
      text += `- Status: ${resolvedMath.slides ? 'SLIDING / MOTION OCCURS' : 'STATIC / STATIONARY'}\n`;
      text += `- Acceleration: ${resolvedMath.accel?.toFixed(2)} m/s^2\n`;
    } else if (activeMode === 'incline') {
      const W = mass * 9.81;
      text += `INPUT PARAMETERS:\n`;
      text += `- Mass: ${mass} kg\n`;
      text += `- Incline Angle: ${inclineAngle}°\n`;
      text += `- Applied Force (Upward): ${inclineF} N\n`;
      text += `- Static Coefficient (mu_s): ${roughContact || subTab !== 'interactive' ? muS : 0}\n`;
      text += `- Kinetic Coefficient (mu_k): ${roughContact || subTab !== 'interactive' ? muK : 0}\n\n`;
      text += `RESULTS:\n`;
      text += `- Weight (W): ${W.toFixed(2)} N\n`;
      text += `- Normal Force (N): ${resolvedMath.normal?.toFixed(2)} N\n`;
      text += `- Gravity Parallel (W_parallel): ${resolvedMath.gravityParallel?.toFixed(2)} N\n`;
      text += `- Max Static Friction (f_max): ${resolvedMath.limitingF?.toFixed(2)} N\n`;
      text += `- Active Friction Force: ${resolvedMath.activeFric?.toFixed(2)} N\n`;
      text += `- Status: ${resolvedMath.slides ? 'SLIDING / MOTION OCCURS' : 'STATIC / STATIONARY'}\n`;
      text += `- Motion Direction: ${resolvedMath.slipDirection}\n`;
      text += `- Acceleration: ${resolvedMath.accel?.toFixed(2)} m/s^2\n`;
    } else if (activeMode === 'coefficient') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Measured Normal Force (N): ${normalForce} N\n`;
      text += `- Measured Friction Force (F_f): ${fricForce} N\n\n`;
      text += `RESULTS:\n`;
      text += `- Calculated Coefficient of Friction (mu): ${resolvedMath.calcMu?.toFixed(3)}\n`;
      text += `- Repose Angle Limit: ${resolvedMath.reposeMu?.toFixed(3)}\n`;
    } else if (activeMode === 'rigid-body') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Block Width (w): ${rbWidth} m\n`;
      text += `- Block Height (h): ${rbHeight} m\n`;
      text += `- Block Mass (m): ${rbMass} kg\n`;
      text += `- Applied Pull Height (d): ${rbAppliedHeight} m\n`;
      text += `- Static Coefficient (mu_s): ${roughContact || subTab !== 'interactive' ? rbMuS : 0}\n\n`;
      text += `RESULTS:\n`;
      text += `- Pull to Slide (P_slide): ${resolvedMath.P_slide?.toFixed(2)} N\n`;
      text += `- Pull to Tip (P_tip): ${resolvedMath.P_tip?.toFixed(2)} N\n`;
      text += `- Controlling Mode: ${resolvedMath.status?.toUpperCase()}\n`;
      text += `- Critical Load: ${resolvedMath.impendingP?.toFixed(2)} N\n`;
    } else if (activeMode === 'ladder') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Ladder Mass (m_L): ${ladderMass} kg\n`;
      text += `- Ladder Length (L): ${ladderL} m\n`;
      text += `- Ladder Angle (theta): ${ladderAngle}°\n`;
      text += `- Person Mass (m_P): ${climberMass} kg\n`;
      text += `- Person Distance from Base (d): ${climberDist} m\n`;
      text += `- Friction at Ground (mu_g): ${roughContact || subTab !== 'interactive' ? ladderMuFloor : 0}\n\n`;
      text += `RESULTS:\n`;
      text += `- Normal Ground (N_B): ${resolvedMath.N_B?.toFixed(2)} N\n`;
      text += `- Normal Wall (N_A): ${resolvedMath.N_A?.toFixed(2)} N\n`;
      text += `- Friction at Ground (f_B): ${resolvedMath.f_B?.toFixed(2)} N\n`;
      text += `- Max Static Ground Friction (f_B,max): ${resolvedMath.max_fB?.toFixed(2)} N\n`;
      text += `- Status: ${resolvedMath.isSlipping ? 'SLIPPING / UNSAFE' : 'STABLE / SAFE'}\n`;
      text += `- Min Stable Angle (theta_min): ${resolvedMath.minAngleDeg?.toFixed(1)}°\n`;
    } else if (activeMode === 'belt') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Target to Solve: ${beltTarget}\n`;
      text += `- Slack Side Tension (T_1): ${beltT1} N\n`;
      text += `- Tight Side Tension (T_2): ${beltT2} N\n`;
      text += `- Friction Coefficient (mu): ${roughContact || subTab !== 'interactive' ? beltMu : 0}\n`;
      text += `- Wrap Angle (beta): ${beltBeta}°\n\n`;
      text += `RESULTS:\n`;
      text += `- Calculated Value: ${resolvedMath.calculatedVal?.toFixed(2)}\n`;
    } else if (activeMode === 'wedge') {
      text += `INPUT PARAMETERS:\n`;
      text += `- Wedge Angle (theta): ${wedgeAngle}°\n`;
      text += `- Vertical Load (W): ${wedgeLoad} N\n`;
      text += `- Friction Coefficient (mu_s): ${roughContact || subTab !== 'interactive' ? wedgeMu : 0}\n\n`;
      text += `RESULTS:\n`;
      text += `- Required Force (P): ${resolvedMath.forceP?.toFixed(2)} N\n`;
      text += `- Self-Locking: ${resolvedMath.isSelfLocking ? 'YES (Stable)' : 'NO (Will slip)'}\n`;
    }

    return text;
  }, [subTab, builderTemplate, roughContact, resolvedMath, mass, appliedF, forceAngle, forceType, muS, muK, inclineAngle, inclineF, normalForce, fricForce, rbWidth, rbHeight, rbMass, rbAppliedHeight, rbMuS, ladderMass, ladderL, ladderAngle, climberMass, climberDist, ladderMuFloor, beltTarget, beltT1, beltT2, beltMu, beltBeta, wedgeAngle, wedgeLoad, wedgeMu]);

  const handleSvgMouseDown = (e: React.MouseEvent<any>, target: 'force' | 'incline' | 'ladder' | 'climber' | 'belt' | 'wedge') => {
    e.preventDefault();
    setDragTarget(target);
  };

  const handleSvgMouseMove = (e: React.MouseEvent<any>) => {
    if (!dragTarget || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 300;
    const svgY = ((e.clientY - rect.top) / rect.height) * 240;

    if (dragTarget === 'force') {
      if (builderTemplate === 'horizontal') {
        const blockX = 110;
        const blockW = 80;
        const bCenterY = 120 + 25; // 145
        const dx = svgX - (blockX + blockW);
        const dy = bCenterY - svgY;
        const newAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const newMag = Math.min(200, Math.max(10, Math.sqrt(dx * dx + dy * dy) * 1.5));
        setForceAngle(Math.min(90, Math.max(-90, Math.round(newAngle))));
        setAppliedF(Math.round(newMag));
      } else if (builderTemplate === 'incline') {
        const rad = (inclineAngle * Math.PI) / 180;
        const bx = 130;
        const by = 200 - 100 * Math.tan(rad);
        const dx = svgX - bx;
        const dy = by - svgY;
        const newMag = Math.min(150, Math.max(10, Math.sqrt(dx * dx + dy * dy) * 1.2));
        setInclineF(Math.round(newMag));
      } else if (builderTemplate === 'tipping') {
        const drawH = 120;
        const aspect = rbWidth / rbHeight;
        const drawW = drawH * aspect;
        const bx = 150 - drawW / 2;
        const fyPercent = rbAppliedHeight / rbHeight;
        const forceYPos = 160 - drawH * fyPercent;
        const dx = svgX - bx;
        const dy = forceYPos - svgY;
        const newMag = Math.min(200, Math.max(10, Math.sqrt(dx * dx + dy * dy) * 1.2));
        setRbAppliedP(Math.round(newMag));
      }
    } else if (dragTarget === 'incline') {
      if (builderTemplate === 'incline') {
        const dx = svgX - 30;
        const dy = 200 - svgY;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        setInclineAngle(Math.min(60, Math.max(5, Math.round(angle))));
      } else if (builderTemplate === 'wedge') {
        const dx = svgX - 60;
        const dy = 200 - svgY;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        setWedgeAngle(Math.min(40, Math.max(5, Math.round(angle))));
      }
    } else if (dragTarget === 'climber') {
      const rad = (ladderAngle * Math.PI) / 180;
      const lx1 = 50;
      const ly1 = 180;
      const lx2 = lx1 + 130 * Math.cos(rad);
      const ly2 = ly1 - 130 * Math.sin(rad);
      const mx = svgX - lx1;
      const my = svgY - ly1;
      const lx = lx2 - lx1;
      const ly = ly2 - ly1;
      const l2 = lx * lx + ly * ly;
      const dot = mx * lx + my * ly;
      const ratio = Math.min(1.0, Math.max(0.0, dot / l2));
      setClimberDist(Math.min(ladderL, Math.max(0, parseFloat((ratio * ladderL).toFixed(1)))));
    } else if (dragTarget === 'ladder') {
      if (builderTemplate === 'tipping') {
        const drawH = 120;
        const relativeY = 160 - svgY;
        const heightRatio = Math.min(1.0, Math.max(0.1, relativeY / drawH));
        setRbAppliedHeight(parseFloat((heightRatio * rbHeight).toFixed(1)));
      } else if (builderTemplate === 'ladder') {
        const dx = svgX - 50;
        const dy = 180 - svgY;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        setLadderAngle(Math.min(80, Math.max(20, Math.round(angle))));
      }
    } else if (dragTarget === 'belt') {
      const dx = svgX - 150;
      const dy = svgY - 110;
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (angle < 0) angle += 360;
      setBeltBeta(Math.min(360, Math.max(10, Math.round(angle))));
    } else if (dragTarget === 'wedge') {
      const dy = 150 - svgY;
      const newLoad = Math.min(3000, Math.max(100, dy * 15));
      setWedgeLoad(Math.round(newLoad));
    }
  };

  const handleSvgMouseUp = () => {
    setDragTarget(null);
  };

  // --- Visual SVG Diagrams ---
  const drawDiagram = () => {
    const activeMode = subTab === 'interactive' ? builderTemplate : subTab;
    const activeMu = subTab === 'interactive' && !roughContact ? 0 : (activeMode === 'tipping' ? rbMuS : (activeMode === 'ladder' ? ladderMuFloor : (activeMode === 'belt' ? beltMu : (activeMode === 'wedge' ? wedgeMu : muS))));

    if (activeMode === 'horizontal') {
      const rad = (forceAngle * Math.PI) / 180;
      const fx = (appliedF / 200) * 60;
      const fxX = fx * Math.cos(rad);
      const fy = fx * Math.sin(rad);
      
      const blockX = 110;
      const blockY = 120;
      const blockW = 80;
      const blockH = 50;
      const bCenterX = blockX + blockW / 2;
      const bCenterY = blockY + blockH / 2;

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 300 240"
          className="w-full max-w-[320px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
        >
          <line x1="150" y1="10" x2="150" y2="230" stroke="#cbd5e1" strokeWidth="0.5" strokeDasharray="3,3" className="dark:stroke-slate-800" />
          <line x1="10" y1="170" x2="290" y2="170" stroke="#cbd5e1" strokeWidth="0.5" strokeDasharray="3,3" className="dark:stroke-slate-800" />

          <line x1="20" y1="170" x2="280" y2="170" stroke="#475569" strokeWidth="3" />
          {Array.from({ length: 13 }).map((_, i) => (
            <line key={i} x1={20 + i * 20} y1="170" x2={10 + i * 20} y2="180" stroke="#cbd5e1" strokeWidth="1.5" className="dark:stroke-slate-800" />
          ))}
          
          <rect x={blockX} y={blockY} width={blockW} height={blockH} fill="#818cf8" stroke="#4f46e5" strokeWidth="2.5" rx="4" opacity="0.85" />
          <text x={bCenterX} y={bCenterY + 4} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">Mass: {mass}kg</text>

          {/* Weight */}
          <line x1={bCenterX} y1={bCenterY} x2={bCenterX} y2={bCenterY + 40} stroke="#ef4444" strokeWidth="2" />
          <polygon points={`${bCenterX},${bCenterY + 40} ${bCenterX - 3},${bCenterY + 34} ${bCenterX + 3},${bCenterY + 34}`} fill="#ef4444" />
          <text x={bCenterX + 6} y={bCenterY + 35} fill="#ef4444" fontSize="8" fontWeight="bold">W</text>
          
          {/* Normal */}
          <line x1={bCenterX} y1={bCenterY} x2={bCenterX} y2={bCenterY - 40} stroke="#10b981" strokeWidth="2" />
          <polygon points={`${bCenterX},${bCenterY - 40} ${bCenterX - 3},${bCenterY - 34} ${bCenterX + 3},${bCenterY - 34}`} fill="#10b981" />
          <text x={bCenterX + 6} y={bCenterY - 32} fill="#10b981" fontSize="8" fontWeight="bold">N</text>

          {/* Friction */}
          {activeMu > 0 && (
            <g>
              <line x1={blockX} y1={170} x2={blockX - 40} y2={170} stroke="#f59e0b" strokeWidth="2" />
              <polygon points={`${blockX - 40},170 ${blockX - 34},167 ${blockX - 34},173`} fill="#f59e0b" />
              <text x={blockX - 30} y="163" fill="#f59e0b" fontSize="8" fontWeight="bold">f</text>
            </g>
          )}

          {/* Applied Force */}
          <g>
            <line x1={blockX + blockW} y1={bCenterY} x2={blockX + blockW + fxX} y2={bCenterY - fy} stroke="#4f46e5" strokeWidth="2.5" />
            <polygon points={`${blockX + blockW + fxX},${bCenterY - fy} ${blockX + blockW + fxX - 6 * Math.cos(rad - 0.3)},${bCenterY - fy + 6 * Math.sin(rad - 0.3)} ${blockX + blockW + fxX - 6 * Math.cos(rad + 0.3)},${bCenterY - fy + 6 * Math.sin(rad + 0.3)}`} fill="#4f46e5" />
          </g>

          {subTab === 'interactive' && (
            <circle
              cx={blockX + blockW + fxX}
              cy={bCenterY - fy}
              r="6"
              fill="#fb923c"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'force')}
            />
          )}
        </svg>
      );
    }

    if (activeMode === 'incline') {
      const rad = (inclineAngle * Math.PI) / 180;
      const bRad = (-inclineAngle * Math.PI) / 180;
      const bx = 130;
      const by = 200 - 100 * Math.tan(rad);
      const fx = (inclineF / 150) * 55;

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 300 240"
          className="w-full max-w-[320px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
        >
          <line x1="20" y1="200" x2="280" y2="200" stroke="#cbd5e1" strokeWidth="2" className="dark:stroke-slate-800" />
          <line x1="30" y1="200" x2="260" y2={200 - 230 * Math.tan(rad)} stroke="#475569" strokeWidth="3" />
          
          <g transform={`translate(${bx}, ${by}) rotate(${-inclineAngle})`}>
            <rect x="-35" y="-30" width="70" height="40" fill="#818cf8" stroke="#4f46e5" strokeWidth="2" rx="3" opacity="0.85" />
            <text x="0" y="-8" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="bold">{mass}kg</text>
            
            <g transform={`rotate(${inclineAngle})`}>
              <line x1="0" y1="0" x2="0" y2="35" stroke="#ef4444" strokeWidth="1.5" />
              <polygon points="0,35 -3,29 3,29" fill="#ef4444" />
            </g>
            <line x1="0" y1="-10" x2="0" y2="-40" stroke="#10b981" strokeWidth="1.5" />
            <polygon points="0,-40 -3,-34 3,-34" fill="#10b981" />
            {activeMu > 0 && (
              <g>
                <line x1="-35" y1="10" x2="-60" y2="10" stroke="#f59e0b" strokeWidth="1.5" />
                <polygon points="-60,10 -54,7 -54,13" fill="#f59e0b" />
              </g>
            )}

            <line x1="35" y1="-10" x2={35 + fx} y2="-10" stroke="#4f46e5" strokeWidth="2" />
            <polygon points={`${35 + fx},-10 ${35 + fx - 5},-13 ${35 + fx - 5},-7`} fill="#4f46e5" />
          </g>

          {subTab === 'interactive' && (
            <circle
              cx="260"
              cy={200 - 230 * Math.tan(rad)}
              r="6.5"
              fill="#fb923c"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'incline')}
            />
          )}

          {subTab === 'interactive' && (
            <circle
              cx={bx + (35 + fx) * Math.cos(bRad) - (-10) * Math.sin(bRad)}
              cy={by + (35 + fx) * Math.sin(bRad) + (-10) * Math.cos(bRad)}
              r="6"
              fill="#c084fc"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'force')}
            />
          )}
        </svg>
      );
    }

    if (activeMode === 'coefficient') {
      return (
        <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl min-h-[160px] text-xs text-slate-450 gap-2">
          <Info className="w-8 h-8 text-indigo-500" />
          <span className="font-bold text-slate-650 dark:text-slate-300">Friction Parameters Mode</span>
          <span className="text-center max-w-xs">Solves for limiting coefficients or static repose angles based on normal forces and impending slip boundaries.</span>
        </div>
      );
    }

    if (activeMode === 'rigid-body') {
      const aspect = rbWidth / rbHeight;
      const drawH = 120;
      const drawW = drawH * aspect;
      const bx = 150 - drawW / 2;
      const by = 160 - drawH;

      const fAngleRad = (rbAppliedAngle * Math.PI) / 180;
      const fyPercent = rbAppliedHeight / rbHeight;
      const forceYPos = 160 - drawH * fyPercent;
      
      const fx = (rbAppliedP / 200) * 55;
      const fxX = fx * Math.cos(fAngleRad);
      const fy = fx * Math.sin(fAngleRad);

      const nOffsetPx = (resolvedMath.xN / (rbWidth / 2)) * (drawW / 2);

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 300 220"
          className="w-full max-w-[320px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
        >
          <line x1="20" y1="160" x2="280" y2="160" stroke="#475569" strokeWidth="3" />
          
          <rect x={bx} y={by} width={drawW} height={drawH} fill="#818cf8" stroke="#4f46e5" strokeWidth="2.5" rx="3" opacity="0.8" />
          <circle cx="150" cy={by + drawH / 2} r="4" fill="#ef4444" />
          
          <line x1="150" y1={by + drawH / 2} x2="150" y2={by + drawH / 2 + 30} stroke="#ef4444" strokeWidth="1.5" />
          <polygon points={`150,${by + drawH/2 + 30} 147,${by + drawH/2 + 25} 153,${by + drawH/2 + 25}`} fill="#ef4444" />

          <g>
            <line x1={bx - fxX} y1={forceYPos - fy} x2={bx} y2={forceYPos} stroke="#f43f5e" strokeWidth="2.5" />
            <polygon points={`${bx},${forceYPos} ${bx - 5*Math.cos(fAngleRad-0.3)},${forceYPos - 5*Math.sin(fAngleRad-0.3)} ${bx - 5*Math.cos(fAngleRad+0.3)},${forceYPos - 5*Math.sin(fAngleRad+0.3)}`} fill="#f43f5e" />
          </g>

          {resolvedMath.currentN > 0.1 && (
            <g>
              <line x1={150 + nOffsetPx} y1="180" x2={150 + nOffsetPx} y2="160" stroke="#10b981" strokeWidth="2" />
              <polygon points={`${150 + nOffsetPx},160 ${147 + nOffsetPx},166 ${153 + nOffsetPx},166`} fill="#10b981" />
            </g>
          )}

          {subTab === 'interactive' && (
            <circle
              cx={bx}
              cy={forceYPos}
              r="6.5"
              fill="#fb923c"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'ladder')}
            />
          )}

          {subTab === 'interactive' && (
            <circle
              cx={bx - fxX}
              cy={forceYPos - fy}
              r="5.5"
              fill="#c084fc"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'force')}
            />
          )}
        </svg>
      );
    }

    if (activeMode === 'ladder') {
      const rad = (ladderAngle * Math.PI) / 180;
      const lx1 = 50;
      const ly1 = 180;
      const lx2 = lx1 + 130 * Math.cos(rad);
      const ly2 = ly1 - 130 * Math.sin(rad);

      const cRatio = climberDist / ladderL;
      const cx = lx1 + (lx2 - lx1) * cRatio;
      const cy = ly1 + (ly2 - ly1) * cRatio;

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 300 220"
          className="w-full max-w-[320px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
        >
          <line x1="20" y1="180" x2="280" y2="180" stroke="#475569" strokeWidth="3" />
          <line x1={lx2} y1="20" x2={lx2} y2="180" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3,3" />

          <line x1={lx1} y1={ly1} x2={lx2} y2={ly2} stroke="#818cf8" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
          
          <circle cx={cx} cy={cy} r="6" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />

          {subTab === 'interactive' && (
            <circle
              cx={cx}
              cy={cy}
              r="7"
              fill="#fb923c"
              stroke="#fff"
              strokeWidth="2.5"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'climber')}
            />
          )}

          {subTab === 'interactive' && (
            <circle
              cx={lx2}
              cy={ly2}
              r="6.5"
              fill="#c084fc"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'ladder')}
            />
          )}
        </svg>
      );
    }

    if (activeMode === 'belt') {
      const rad = (beltBeta * Math.PI) / 360;
      const cx = 150;
      const cy = 110;
      const r = 40;

      const x1 = cx - r * Math.sin(rad);
      const y1 = cy + r * Math.cos(rad);
      const x2 = cx + r * Math.sin(rad);
      const y2 = cy + r * Math.cos(rad);

      const largeArc = beltBeta > 180 ? 1 : 0;
      const arcPath = `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 300 220"
          className="w-full max-w-[320px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
        >
          <circle cx={cx} cy={cy} r={r} fill="#e2e8f0" stroke="#475569" strokeWidth="3" className="dark:fill-slate-800 dark:stroke-slate-700" />
          <circle cx={cx} cy={cy} r="5" fill="#475569" />

          <path d={arcPath} fill="none" stroke="#ef4444" strokeWidth="5" />

          <line x1={x2} y1={y2} x2={x2} y2={y2 + 40} stroke="#ef4444" strokeWidth="2.5" />
          <polygon points={`${x2},${y2+40} ${x2-3},${y2+34} ${x2+3},${y2+34}`} fill="#ef4444" />
          <text x={x2 + 8} y={y2 + 25} fontSize="9" fontWeight="bold" fill="#ef4444">T1</text>

          <line x1={x1} y1={y1} x2={x1} y2={y1 + 40} stroke="#b91c1c" strokeWidth="2" strokeDasharray="3,2" />
          <polygon points={`${x1},${y1+40} ${x1-3},${y1+34} ${x1+3},${y1+34}`} fill="#b91c1c" />
          <text x={x1 - 18} y={y1 + 25} fontSize="9" fontWeight="bold" fill="#b91c1c">T2</text>

          {subTab === 'interactive' && (
            <circle
              cx={x2}
              cy={y2}
              r="6.5"
              fill="#fb923c"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'belt')}
            />
          )}
        </svg>
      );
    }

    if (activeMode === 'wedge') {
      const rad = (wedgeAngle * Math.PI) / 180;
      const wx1 = 60;
      const wy1 = 200;
      const wx2 = 140;
      const wy2 = 200;
      const wx3 = wx2;
      const wy3 = 200 - (wx2 - wx1) * Math.tan(rad);
      const blockY = wy3 - 70;

      return (
        <svg
          ref={svgRef}
          viewBox="0 0 300 220"
          className="w-full max-w-[320px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 select-none"
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
        >
          <line x1="20" y1="200" x2="280" y2="200" stroke="#475569" strokeWidth="3" />
          <line x1="170" y1="40" x2="170" y2="200" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3,3" className="dark:stroke-slate-800" />

          <rect x="110" y={blockY} width="60" height="70" fill="#818cf8" stroke="#4f46e5" strokeWidth="2" rx="2" opacity="0.8" />
          <text x="140" y={blockY + 35} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">Block</text>

          <polygon points={`${wx1},${wy1} ${wx2},${wy2} ${wx3},${wy3}`} fill="#a5b4fc" stroke="#6366f1" strokeWidth="2" />
          <text x="110" y="192" fill="#4f46e5" fontSize="8" fontWeight="bold">Wedge</text>

          <g>
            <line x1="140" y1={blockY - 30} x2="140" y2={blockY} stroke="#f43f5e" strokeWidth="2.5" />
            <polygon points={`140,${blockY} 137,${blockY-6} 143,${blockY-6}`} fill="#f43f5e" />
            <text x="146" y={blockY - 15} fill="#e11d48" fontSize="8.5" fontWeight="bold">W={wedgeLoad}N</text>
          </g>

          <g>
            <line x1="25" y1="185" x2="60" y2="185" stroke="#10b981" strokeWidth="2" />
            <polygon points="60,185 54,182 54,188" fill="#10b981" />
            <text x="30" y="176" fill="#059669" fontSize="8.5" fontWeight="bold">P={resolvedMath.forceP?.toFixed(0)}N</text>
          </g>

          {subTab === 'interactive' && (
            <circle
              cx="140"
              cy={blockY - 30}
              r="6"
              fill="#fb923c"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'wedge')}
            />
          )}

          {subTab === 'interactive' && (
            <circle
              cx={wx3}
              cy={wy3}
              r="6.5"
              fill="#c084fc"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer"
              onMouseDown={(e) => handleSvgMouseDown(e, 'incline')}
            />
          )}
        </svg>
      );
    }

    return null;
  };

  const resultUI = (
    <div className="space-y-4">
      {/* Dynamic render badge */}
      {(subTab === 'rigid-body' || (subTab === 'interactive' && builderTemplate === 'tipping')) && (
        <div className={`p-4 rounded-xl border text-center ${
          resolvedMath.status === 'Static'
            ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-400'
            : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-450'
        }`}>
          <span className="block text-xs font-bold uppercase tracking-wider">impending motion state</span>
          <span className="text-xl font-black block mt-1">
            {resolvedMath.status === 'Static' ? '✓ SYSTEM STATIONARY (Stable)' : `⚠ MOTION DETECTED: ${resolvedMath.status.toUpperCase()} FIRST!`}
          </span>
        </div>
      )}

      {(subTab === 'ladder' || (subTab === 'interactive' && builderTemplate === 'ladder')) && (
        <div className={`p-4 rounded-xl border text-center ${
          !resolvedMath.isSlipping
            ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-400'
            : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-450'
        }`}>
          <span className="block text-xs font-bold uppercase tracking-wider">ladder safety check</span>
          <span className="text-xl font-black block mt-1">
            {!resolvedMath.isSlipping ? '✓ LADDER IS SAFE / STABLE' : '⚠ LADDER WILL SLIP & FALL!'}
          </span>
        </div>
      )}

      {(subTab === 'belt' || (subTab === 'interactive' && builderTemplate === 'belt')) && (
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
          <span className="block text-xs font-semibold text-slate-450 uppercase">Solved Belt Parameter</span>
          <span className="text-2xl font-black text-indigo-650 dark:text-indigo-400 block mt-1 font-mono">
            {resolvedMath.calculatedVal?.toFixed(2)}
          </span>
        </div>
      )}

      {(subTab === 'interactive' && builderTemplate === 'wedge') && (
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
          <span className="block text-xs font-semibold text-slate-450 uppercase">Solved Wedge Push Force (P)</span>
          <span className="text-2xl font-black text-indigo-650 dark:text-indigo-400 block mt-1 font-mono">
            {resolvedMath.forceP?.toFixed(1)} N
          </span>
          <span className="text-[10px] text-slate-500 block mt-1">
            Self-Locking: {resolvedMath.isSelfLocking ? 'Yes (Stable)' : 'No (Will slip back)'}
          </span>
        </div>
      )}

      {/* Simple Block Outputs (horizontal/incline) */}
      {(subTab === 'horizontal' || subTab === 'incline' || (subTab === 'interactive' && (builderTemplate === 'horizontal' || builderTemplate === 'incline'))) && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-440">Normal Force (N)</span>
              <span className="text-2xl font-black text-indigo-650 dark:text-indigo-400 block mt-1 font-mono">
                {resolvedMath.normal?.toFixed(1)} N
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-440">Limiting Static Friction</span>
              <span className="text-2xl font-black text-indigo-650 dark:text-indigo-400 block mt-1 font-mono">
                {resolvedMath.limitingF?.toFixed(1)} N
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-440">Friction Force</span>
              <span className="text-2xl font-black text-indigo-650 dark:text-indigo-400 block mt-1 font-mono">
                {resolvedMath.activeFric?.toFixed(1)} N
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 text-center">
              <span className="block text-xs font-semibold text-slate-440">Motion Status</span>
              <span className="text-lg font-black text-amber-600 dark:text-amber-400 block mt-1">
                {resolvedMath.slides ? `SLIDING (a=${resolvedMath.accel?.toFixed(2)} m/s²)` : 'STATIONARY (Static)'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const solutionUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-3">
        <span className="block font-bold text-slate-650 dark:text-slate-450 uppercase tracking-wider text-[10px]">
          Friction Calculation Steps
        </span>
        <div className="space-y-2">
          {resolvedMath.steps?.map((step: string, idx: number) => (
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
        <strong>Friction</strong> is the resistive force that opposes the relative motion or slipping tendency of two contacting surfaces.
      </p>
      <p>
        <strong>Static Friction (<Latex formula="f_s" />):</strong> A self-adjusting force that prevents relative motion. It increases to match the pulling force until it reaches a maximum limit:
        <Latex formula={String.raw`f_{s,\text{max}} = \mu_s N`} block />
      </p>
      <p>
        <strong>Tipping versus Sliding:</strong> When a lateral force is applied to a tall rigid block resting on a rough surface, the block will tip over if the moment created by the applied force exceeds the restoring moment of its weight before the friction limit is reached.
      </p>
      <p>
        <strong>Ladder Friction:</strong> Resolves force and moment equilibrium about contact points. Slipping occurs when the required friction force to maintain static equilibrium at the base exceeds $\mu_s N_B$.
      </p>
      <p>
        <strong>Belt Friction:</strong> Describes the relation between tension forces at two ends of a flat belt wrapped around a pulley:
        <Latex formula={String.raw`T_1 = T_2 \cdot e^{\mu_s \beta}`} block />
        Where wrap angle $\beta$ must be in radians.
      </p>
    </div>
  );

  const formulasUI = (
    <div className="space-y-4 text-xs font-mono">
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-450 font-semibold mb-1">Belt Friction:</span>
        <Latex formula={String.raw`T_1 = T_2 e^{\mu \beta_{\text{rad}}}`} />
      </div>
      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
        <span className="block text-slate-450 font-semibold mb-1">Tipping vs Sliding limits:</span>
        <div>Sliding: <Latex formula={String.raw`P_{\text{slide}} = \mu_s W`} /></div>
        <div>Tipping: <Latex formula={String.raw`P_{\text{tip}} = W \frac{b}{2h_p}`} /></div>
      </div>
    </div>
  );

  return (
    <SolverLayout
      title="Friction"
      theory={theoryUI}
      formulas={formulasUI}
      diagram={drawDiagram()}
      solution={solutionUI}
      result={resultUI}
      onReset={handleReset}
      exportContent={exportContent}
      mistakes={
        <ul className="list-disc list-inside space-y-3 text-sm text-slate-600 dark:text-slate-400">
          {commonMistakes.friction?.map((m) => (
            <li key={m.id} className="leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">{m.title}:</strong> {m.description}
            </li>
          ))}
        </ul>
      }
      applications={
        <div className="space-y-4">
          {realWorldApplications.friction?.map((app) => (
            <div key={app.id} className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{app.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{app.description}</p>
            </div>
          ))}
        </div>
      }
      onTryExample={handleTryExample}
    >
      {/* Sidebar Controls and subTabs selector */}
      <div className="space-y-4">
        {/* subTab selector buttons */}
        <div className="space-y-2">
          <button
            onClick={() => { setSubTab('interactive'); }}
            className={`w-full py-2 px-1.5 rounded-lg text-center transition-colors text-xs font-bold flex items-center justify-center gap-1.5 ${
              subTab === 'interactive'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-650 text-white font-extrabold shadow-sm'
                : 'bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-900/50 text-indigo-650 dark:text-indigo-400 hover:bg-indigo-100/50'
            }`}
          >
            <span>Interactive Problem Builder 🛠️</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
            {[
              { id: 'horizontal', label: 'Horiz Block' },
              { id: 'incline', label: 'Incline Block' },
              { id: 'coefficient', label: 'Coeff Finder' },
              { id: 'rigid-body', label: 'Sliding/Tipping' },
              { id: 'ladder', label: 'Ladder Friction' },
              { id: 'belt', label: 'Belt Pulley' }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => { setSubTab(item.id as SubTab); }}
                className={`py-1.5 px-1 rounded-lg text-center transition-colors text-[10px] sm:text-xs ${
                  subTab === item.id
                    ? 'bg-indigo-600 text-white font-bold shadow-sm'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-450 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-px bg-slate-200 dark:bg-slate-800 my-2" />

        {/* Dynamic Inputs depending on subTab */}
        <div className="space-y-3 text-xs">
          {/* TAB 1: Horizontal Block */}
          {subTab === 'horizontal' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Mass (kg)</label>
                  <input type="number" min="0.1" value={mass} onChange={(e) => setMass(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Static μs</label>
                  <input type="number" min="0" max="2" step="0.05" value={muS} onChange={(e) => setMuS(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Kinetic μk</label>
                  <input type="number" min="0" max="2" step="0.05" value={muK} onChange={(e) => setMuK(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Applied Force (N)</label>
                  <input type="number" min="0" value={appliedF} onChange={(e) => setAppliedF(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Force Angle (°)</label>
                  <input type="number" min="0" max="90" value={forceAngle} onChange={(e) => setForceAngle(Math.max(0, Math.min(90, parseFloat(e.target.value) || 0)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Force Type</label>
                  <select value={forceType} onChange={(e) => setForceType(e.target.value as 'pull' | 'push')} className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none h-7">
                    <option value="pull">Pulling</option>
                    <option value="push">Pushing</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Incline Block */}
          {subTab === 'incline' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Mass (kg)</label>
                  <input type="number" min="0.1" value={mass} onChange={(e) => setMass(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Incline Angle (°)</label>
                  <input type="number" min="0" max="80" value={inclineAngle} onChange={(e) => setInclineAngle(Math.max(0, Math.min(80, parseFloat(e.target.value) || 0)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Static μs</label>
                  <input type="number" min="0" max="2" step="0.05" value={muS} onChange={(e) => setMuS(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Kinetic μk</label>
                  <input type="number" min="0" max="2" step="0.05" value={muK} onChange={(e) => setMuK(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Applied force along slope (upwards) (N)</label>
                <input type="number" min="0" value={inclineF} onChange={(e) => setInclineF(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
              </div>
            </div>
          )}

          {/* TAB 3: Coefficient & Repose */}
          {subTab === 'coefficient' && (
            <div className="space-y-2 animate-fadeIn">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Friction Force (N)</label>
                  <input type="number" min="0" value={fricForce} onChange={(e) => setFricForce(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Normal Force (N)</label>
                  <input type="number" min="0.1" value={normalForce} onChange={(e) => setNormalForce(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Angle of Repose (°)</label>
                <input type="number" min="0" max="85" value={reposeAngle} onChange={(e) => setReposeAngle(Math.max(0, Math.min(85, parseFloat(e.target.value) || 0)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
              </div>
            </div>
          )}

          {/* TAB 4: Rigid Body Sliding vs Tipping */}
          {subTab === 'rigid-body' && (
            <div className="space-y-2 font-mono">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Width (b) (m)</label>
                  <input type="number" min="0.5" step="0.5" value={rbWidth} onChange={(e) => setRbWidth(Math.max(0.5, parseFloat(e.target.value) || 0.5))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Height (h) (m)</label>
                  <input type="number" min="0.5" step="0.5" value={rbHeight} onChange={(e) => setRbHeight(Math.max(0.5, parseFloat(e.target.value) || 0.5))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Mass (m) (kg)</label>
                  <input type="number" min="1" value={rbMass} onChange={(e) => setRbMass(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Static μs</label>
                  <input type="number" min="0" max="2" step="0.05" value={rbMuS} onChange={(e) => setRbMuS(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Applied P (N)</label>
                  <input type="number" min="0" value={rbAppliedP} onChange={(e) => setRbAppliedP(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">P Height (h_p) (m)</label>
                  <input type="number" min="0.1" step="0.5" value={rbAppliedHeight} onChange={(e) => setRbAppliedHeight(Math.max(0.1, Math.min(rbHeight, parseFloat(e.target.value) || 0.1)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">P Angle (θ°)</label>
                <input type="number" min="0" max="80" value={rbAppliedAngle} onChange={(e) => setRbAppliedAngle(Math.max(0, Math.min(80, parseFloat(e.target.value) || 0)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
              </div>
            </div>
          )}

          {/* TAB 5: Ladder Friction */}
          {subTab === 'ladder' && (
            <div className="space-y-2 font-mono">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Ladder Length (L)</label>
                  <input type="number" min="2" max="15" step="0.5" value={ladderL} onChange={(e) => setLadderL(Math.max(2, parseFloat(e.target.value) || 2))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Ladder Angle (α°)</label>
                  <input type="number" min="10" max="85" value={ladderAngle} onChange={(e) => setLadderAngle(Math.max(10, Math.min(85, parseFloat(e.target.value) || 10)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Ladder Mass (kg)</label>
                  <input type="number" min="1" value={ladderMass} onChange={(e) => setLadderMass(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Climber Mass (kg)</label>
                  <input type="number" min="1" value={climberMass} onChange={(e) => setClimberMass(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Climber Dist (d) (m)</label>
                  <input type="number" min="0" step="0.5" value={climberDist} onChange={(e) => setClimberDist(Math.max(0, Math.min(ladderL, parseFloat(e.target.value) || 0)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Floor μ Floor</label>
                  <input type="number" min="0.05" max="1.5" step="0.05" value={ladderMuFloor} onChange={(e) => setLadderMuFloor(Math.max(0.05, parseFloat(e.target.value) || 0.05))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Belt Friction */}
          {subTab === 'belt' && (
            <div className="space-y-2 font-mono">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Solve Target</label>
                <select value={beltTarget} onChange={(e) => setBeltTarget(e.target.value as any)} className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none h-7 font-sans text-xs">
                  <option value="T1">T1 (Tight Side Tension)</option>
                  <option value="T2">T2 (Slack Side Tension)</option>
                  <option value="mu">μ (Friction Coefficient)</option>
                  <option value="beta">β (Wrap Angle)</option>
                </select>
              </div>

              {beltTarget !== 'T1' && (
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">T1 Tension (N)</label>
                  <input type="number" min="0.1" value={beltT1} onChange={(e) => setBeltT1(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              )}

              {beltTarget !== 'T2' && (
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">T2 Tension (N)</label>
                  <input type="number" min="0.1" value={beltT2} onChange={(e) => setBeltT2(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              )}

              {beltTarget !== 'mu' && (
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Friction Coeff (μ)</label>
                  <input type="number" min="0.05" max="1.5" step="0.05" value={beltMu} onChange={(e) => setBeltMu(Math.max(0.05, parseFloat(e.target.value) || 0.05))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              )}

              {beltTarget !== 'beta' && (
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Wrap Angle (β°)</label>
                  <input type="number" min="10" max="720" step="15" value={beltBeta} onChange={(e) => setBeltBeta(Math.max(10, Math.min(720, parseFloat(e.target.value) || 10)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                </div>
              )}
            </div>
          )}

          {/* TAB 7: Interactive Problem Builder */}
          {subTab === 'interactive' && (
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Active Template</label>
                <select
                  value={builderTemplate}
                  onChange={(e) => setBuilderTemplate(e.target.value as any)}
                  className="w-full px-2 py-0.5 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none h-7 font-sans text-xs"
                >
                  <option value="horizontal">Horizontal Block</option>
                  <option value="incline">Inclined Plane</option>
                  <option value="tipping">Sliding vs Tipping</option>
                  <option value="ladder">Ladder Friction</option>
                  <option value="belt">Belt Friction</option>
                  <option value="wedge">Wedge Friction</option>
                </select>
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="roughContact"
                  checked={roughContact}
                  onChange={(e) => setRoughContact(e.target.checked)}
                  className="rounded text-indigo-650 focus:ring-indigo-500"
                />
                <label htmlFor="roughContact" className="text-[10px] text-slate-650 dark:text-slate-300 font-medium select-none">
                  Rough contact (Friction enabled)
                </label>
              </div>

              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />

              {/* Template specific input variables fields */}
              {builderTemplate === 'horizontal' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Mass (kg)</label>
                    <input type="number" min="0.1" value={mass} onChange={(e) => setMass(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                  </div>
                  {roughContact && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Static μs</label>
                        <input type="number" min="0" max="2" step="0.05" value={muS} onChange={(e) => setMuS(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Kinetic μk</label>
                        <input type="number" min="0" max="2" step="0.05" value={muK} onChange={(e) => setMuK(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {builderTemplate === 'incline' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Mass (kg)</label>
                      <input type="number" min="0.1" value={mass} onChange={(e) => setMass(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Incline Angle (α°)</label>
                      <input type="number" min="0" max="80" value={inclineAngle} onChange={(e) => setInclineAngle(Math.max(0, Math.min(80, parseFloat(e.target.value) || 0)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  </div>
                  {roughContact && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Static μs</label>
                        <input type="number" min="0" max="2" step="0.05" value={muS} onChange={(e) => setMuS(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Kinetic μk</label>
                        <input type="number" min="0" max="2" step="0.05" value={muK} onChange={(e) => setMuK(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {builderTemplate === 'tipping' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Width (m)</label>
                      <input type="number" min="0.5" max="10" step="0.5" value={rbWidth} onChange={(e) => setRbWidth(Math.max(0.5, parseFloat(e.target.value) || 0.5))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Height (m)</label>
                      <input type="number" min="1" max="15" step="0.5" value={rbHeight} onChange={(e) => setRbHeight(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Block Mass (kg)</label>
                      <input type="number" min="1" value={rbMass} onChange={(e) => setRbMass(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    {roughContact && (
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Static μs</label>
                        <input type="number" min="0" max="2" step="0.05" value={rbMuS} onChange={(e) => setRbMuS(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {builderTemplate === 'ladder' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Ladder Length (m)</label>
                      <input type="number" min="2" max="15" step="0.5" value={ladderL} onChange={(e) => setLadderL(Math.max(2, parseFloat(e.target.value) || 2))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Ladder Angle (°)</label>
                      <input type="number" min="10" max="85" value={ladderAngle} onChange={(e) => setLadderAngle(Math.max(10, Math.min(85, parseFloat(e.target.value) || 10)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Ladder Mass (kg)</label>
                      <input type="number" min="1" value={ladderMass} onChange={(e) => setLadderMass(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Climber Mass (kg)</label>
                      <input type="number" min="1" value={climberMass} onChange={(e) => setClimberMass(Math.max(1, parseFloat(e.target.value) || 1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  </div>
                  {roughContact && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Floor static μ</label>
                      <input type="number" min="0.05" max="1.5" step="0.05" value={ladderMuFloor} onChange={(e) => setLadderMuFloor(Math.max(0.05, parseFloat(e.target.value) || 0.05))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  )}
                </div>
              )}

              {builderTemplate === 'belt' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Slack Side T2 (N)</label>
                      <input type="number" min="0.1" value={beltT2} onChange={(e) => setBeltT2(Math.max(0.1, parseFloat(e.target.value) || 0.1))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Wrap Angle (β°)</label>
                      <input type="number" min="10" max="720" step="15" value={beltBeta} onChange={(e) => setBeltBeta(Math.max(10, Math.min(720, parseFloat(e.target.value) || 10)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  </div>
                  {roughContact && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Friction Coeff (μ)</label>
                      <input type="number" min="0.05" max="1.5" step="0.05" value={beltMu} onChange={(e) => setBeltMu(Math.max(0.05, parseFloat(e.target.value) || 0.05))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  )}
                </div>
              )}

              {builderTemplate === 'wedge' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Wedge Angle (°)</label>
                      <input type="number" min="5" max="45" value={wedgeAngle} onChange={(e) => setWedgeAngle(Math.max(5, Math.min(45, parseFloat(e.target.value) || 5)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Vertical Load (N)</label>
                      <input type="number" min="10" max="5000" value={wedgeLoad} onChange={(e) => setWedgeLoad(Math.max(10, Math.min(5000, parseFloat(e.target.value) || 10)))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  </div>
                  {roughContact && (
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5 font-sans">Wedge Static μs</label>
                      <input type="number" min="0" max="1.5" step="0.05" value={wedgeMu} onChange={(e) => setWedgeMu(Math.max(0, parseFloat(e.target.value) || 0))} className="w-full px-2 py-1 border border-slate-200 bg-white dark:bg-slate-900 rounded focus:outline-none" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </SolverLayout>
  );
};
