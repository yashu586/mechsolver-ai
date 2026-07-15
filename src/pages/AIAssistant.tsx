import React, { useState } from 'react';
import { Send, Brain, Bot } from 'lucide-react';
import { Latex } from '../components/Latex';

interface Message {
  sender: 'user' | 'assistant';
  text: string;
  latexFormulas?: string[];
}

const aiResponses: Record<string, Record<string, { text: string; formulas?: string[] }>> = {
  forces: {
    beginner: {
      text: "Think of force vector addition like a game of tug-of-war in two dimensions. If one person pulls you East and another pulls you North, you will move diagonally Northeast. The single equivalent force pulling you Northeast is the Resultant Force. To make calculation simple, we resolve this diagonal vector back into its horizontal (x) and vertical (y) component channels.",
      formulas: [String.raw`F_x = F \cos(\theta)`, String.raw`F_y = F \sin(\theta)`]
    },
    exam: {
      text: "Common Exam Pitfall: Watch out for negative quadrant directions! Angles are measured counter-clockwise from the positive x-axis. Always draw a neat free-body vector triangle to double check if your component signs (+/-) match the quadrant.",
      formulas: [String.raw`R = \sqrt{(\Sigma F_x)^2 + (\Sigma F_y)^2}`, String.raw`\theta_R = \tan^{-1}\left(\frac{|\Sigma F_y|}{\Sigma F_x}\right)`]
    },
    hint: {
      text: "Step 1: Sketch all forces as vectors starting from the origin.\nStep 2: Resolve each force into x and y parts using trigonometric formulas.\nStep 3: Sum up all x-components and y-components separately to find total force sums.",
    },
    stepbystep: {
      text: "To find the resultant of multiple forces:\n1. For each force, calculate horizontal component \(F_{ix} = F_i \cos(\theta_i)\) and vertical component \(F_{iy} = F_i \sin(\theta_i)\).\n2. Calculate the algebraic sum of all horizontal forces \(\Sigma F_x\).\n3. Calculate the algebraic sum of all vertical forces \(\Sigma F_y\).\n4. Compute the magnitude of the resultant force \(R\).\n5. Solve for direction angle relative to the horizontal.",
      formulas: [String.raw`R = \sqrt{(\Sigma F_x)^2 + (\Sigma F_y)^2}`, String.raw`\phi = \tan^{-1}\left(\frac{\Sigma F_y}{\Sigma F_x}\right)`]
    },
    revision: {
      text: "Forces Cheat Sheet:\n- Resolve components: \(F_x = F \cos\theta\), \(F_y = F \sin\theta\).\n- Equilibrant force: Equal in magnitude but opposite in direction to the resultant force.",
      formulas: [String.raw`E_x = -\Sigma F_x, \quad E_y = -\Sigma F_y`]
    }
  },
  friction: {
    beginner: {
      text: "Friction acts like microscopic interlocking teeth between touching surfaces. Static friction is a smart force—it matches your pushing force exactly to prevent motion, up to a limit. Once you exceed this limiting threshold, the teeth shear, the block slips, and a slightly weaker Kinetic Friction force takes over to resist sliding.",
      formulas: [String.raw`f \le f_s = \mu_s N`, String.raw`f_k = \mu_k N`]
    },
    exam: {
      text: "CRITICAL: Never blindly assume Normal Force \(N = mg\). If there is an inclined pull force or if the surface is on a slope, write out the vertical force equilibrium equation first to solve for the correct Normal force \(N\).",
      formulas: [String.raw`\Sigma F_y = 0 \implies N = mg \cos(\alpha) - P \sin(\theta)`]
    },
    hint: {
      text: "Is the block on the verge of sliding (impending motion)? If yes, set the friction force equal to the maximum limiting static friction \(\mu_s N\). Otherwise, write out equilibrium equations to find static friction force.",
    },
    stepbystep: {
      text: "Solving block on slope problems:\n1. Setup axes parallel and perpendicular to the inclined plane.\n2. Resolve weight: component parallel to incline is \(mg \sin\theta\), perpendicular is \(mg \cos\theta\).\n3. Sum forces perpendicular to slope: \(N - mg \cos\theta = 0 \implies N = mg \cos\theta\).\n4. Set limiting friction \(f_s = \mu_s N\).\n5. Sum forces parallel to slope to find minimum force required to move block.",
      formulas: [String.raw`N = W \cos(\theta)`, String.raw`f_s = \mu_s N`]
    },
    revision: {
      text: "Friction Rules:\n- Static coefficient \(\mu_s > \mu_k\) kinetic coefficient.\n- Friction always opposes the relative direction of sliding motion or impending motion.",
      formulas: [String.raw`f_{\text{max}} = \mu_s N`]
    }
  },
  centroid: {
    beginner: {
      text: "The Centroid is the geometric center of a flat shape. For simple shapes like rectangles, it is right at the middle. For composite shapes made of multiple segments, we find a weighted average of their individual center coordinate points, using their respective surface areas as the weights.",
      formulas: [String.raw`\bar{x} = \frac{\Sigma A_i x_i}{\Sigma A_i}`]
    },
    exam: {
      text: "Score booster: Always establish a clear reference axis (0,0 origin) in the bottom-left corner of your diagram. This keeps all centroid coordinates positive and prevents simple sign calculation mistakes.",
    },
    hint: {
      text: "Break down the complex composite shape into standard rectangles, triangles, or circles. Determine the area and geometric center coordinate point of each component before compiling.",
    },
    stepbystep: {
      text: "Centroid Step-by-Step:\n1. Choose an origin axis (0,0).\n2. Divide composite shape into simple geometric shapes (Rectangle, Triangle, Circle).\n3. Find Area \(A_i\) and Centroid \((x_i, y_i)\) of each shape.\n4. Multiply Area by coordinate centroid to get moment areas \(A_i x_i\) and \(A_i y_i\).\n5. Sum the values and divide by total area.",
      formulas: [String.raw`\bar{x} = \frac{\Sigma A_i x_i}{\Sigma A_i}, \quad \bar{y} = \frac{\Sigma A_i y_i}{\Sigma A_i}`]
    },
    revision: {
      text: "Centroid formulas of standard shapes:\n- Triangle: \(\bar{y} = h/3\) from base.\n- Semicircle: \(\bar{y} = \frac{4r}{3\pi}\) from diameter base.\n- Quarter-Circle: \(\bar{x} = \bar{y} = \frac{4r}{3\pi}\).",
      formulas: [String.raw`A_{\text{semi}} = \frac{\pi r^2}{2}, \quad \bar{y}_{\text{semi}} = \frac{4r}{3\pi}`]
    }
  },
  'centre-of-mass': {
    beginner: {
      text: "While the Centroid cares only about geometry, the Centre of Mass (COM) accounts for weight and density! If a plate is half steel and half aluminum, the COM will shift towards the heavier steel side. It is the average position of mass distribution where gravity can be assumed to act.",
      formulas: [String.raw`X_{cm} = \frac{\Sigma m_i x_i}{\Sigma m_i}`]
    },
    exam: {
      text: "Negative mass technique: If a composite shape has a hole or cutout section, treat the cut-out shape as a regular shape but give it a negative mass in your summation terms!",
      formulas: [String.raw`X_{cm} = \frac{m_1 x_1 - m_2 x_2}{m_1 - m_2}`]
    },
    hint: {
      text: "Identify if the density is uniform. If density is uniform, Centre of Mass coordinates match the geometric centroid coordinates exactly.",
    },
    stepbystep: {
      text: "Solving Center of Mass:\n1. Find masses of sub-parts (or volume/area if uniform density).\n2. Note coordinates of each center of mass relative to origin.\n3. Compute sum of mass times coordinate products.\n4. Divide by total mass of the object.",
      formulas: [String.raw`X_{cm} = \frac{\Sigma m_i x_i}{\Sigma m_i}, \quad Y_{cm} = \frac{\Sigma m_i y_i}{\Sigma m_i}`]
    },
    revision: {
      text: "Mass Density relation: \(m = \rho \cdot V\) or \(m = \sigma \cdot A\) for thin uniform plates.",
      formulas: [String.raw`dm = \rho \, dV`]
    }
  },
  moments: {
    beginner: {
      text: "A Moment measures the turning effect of a force about a pivot point. Think of using a wrench: the harder you pull (force) and the longer the wrench handle is (moment arm), the easier it is to turn the bolt. Moment is force multiplied by the perpendicular distance from the pivot line to the force vector line.",
      formulas: [String.raw`M = F \cdot d_{\perp}`]
    },
    exam: {
      text: "Varignon's Theorem is a lifesaver: If finding perpendicular distance is tricky, resolve the force into horizontal and vertical components. The total moment equals the sum of the moments of these individual components!",
      formulas: [String.raw`M_O = F_y \cdot x_d - F_x \cdot y_d`]
    },
    hint: {
      text: "Identify the line of action of the force. Draw a perpendicular line from your pivot point to this force vector line. This distance is your moment arm.",
    },
    stepbystep: {
      text: "Calculating Moment about a Point:\n1. Resolve force vector into components \(F_x\) and \(F_y\) at the contact coordinates.\n2. Note horizontal and vertical distance from pivot O to the force coordinate.\n3. Apply Varignon's equation. Use sign convention (standard CCW is positive, CW is negative).",
      formulas: [String.raw`M_O = -(F_x \cdot y) + (F_y \cdot x)`]
    },
    revision: {
      text: "Couple Moment: Two equal and opposite parallel forces separated by distance \(d\) create a couple moment which is uniform about any point on the plane.",
      formulas: [String.raw`M_{\text{couple}} = F \cdot d`]
    }
  },
  equilibrium: {
    beginner: {
      text: "A structure is in Static Equilibrium when it is completely at rest and has zero net forces and zero net turning moments acting on it. Imagine a balanced seesaw: the forces up match the forces down, and turning moments on the left balance turning moments on the right.",
      formulas: [String.raw`\Sigma F_x = 0, \quad \Sigma F_y = 0, \quad \Sigma M_O = 0`]
    },
    exam: {
      text: "Tip: When picking a point to take moments, choose a support joint that has the most unknown reactions (like a hinge or pin joint). Since their moment arms are zero, those unknowns disappear from the equation, letting you solve for other reactions immediately!",
    },
    hint: {
      text: "Draw a clean Free Body Diagram (FBD) replacing support joints with vertical/horizontal reaction force arrows. Write out equations of equilibrium to find reactions.",
    },
    stepbystep: {
      text: "Solving Beam Equilibrium:\n1. Replace supports with reaction forces (roller has 1 normal force, pin has 2 components, fixed has 2 components plus a moment).\n2. Take moment about one support to find vertical reaction of the opposite support.\n3. Sum vertical forces to find the remaining support vertical reaction.\n4. Sum horizontal forces to find horizontal reaction component.",
      formulas: [String.raw`\Sigma M_A = 0 \implies R_B, \quad \Sigma F_y = 0 \implies R_A`]
    },
    revision: {
      text: "Equilibrium Equations:\n- Plane truss/beams: 3 equations maximum for determinacy.",
      formulas: [String.raw`\Sigma F_x = 0, \quad \Sigma F_y = 0, \quad \Sigma M = 0`]
    }
  },
  trusses: {
    beginner: {
      text: "Trusses are structures made of triangles connected at joint pins. Because triangles are rigid, member bars only experience direct push (compression, colored red) or pull (tension, colored blue) along their lengths, with no bending stresses! We solve them using the Method of Joints or Method of Sections.",
      formulas: [String.raw`m = 2j - 3`]
    },
    exam: {
      text: "Zero-Force Members are common exam questions! Look for: 1. Two non-collinear members meeting at a joint with no external load: both are zero-force. 2. Three members meeting at a joint where two are collinear and no load: the third member is zero-force.",
    },
    hint: {
      text: "Method of Joints is best for finding all member forces. Start at a joint with at most two unknown member forces and solve equilibrium.",
    },
    stepbystep: {
      text: "Method of Joints step-by-step:\n1. Solve global beam support reactions for the entire truss first.\n2. Pick a joint with at most 2 unknown member forces.\n3. Draw the joint FBD showing unknown forces pulling away (assuming tension).\n4. Solve \(\Sigma F_x = 0\) and \(\Sigma F_y = 0\).\n5. Positive result means Tension (T), negative means Compression (C).",
      formulas: [String.raw`\Sigma F_y = 0 \implies F_1 \sin\theta + R_y = 0`]
    },
    revision: {
      text: "Truss determinacy:\n- Stable & Determinate: \(m = 2j - 3\).\n- Indeterminate: \(m > 2j - 3\).",
      formulas: [String.raw`m = 2j - 3`]
    }
  },
  beams: {
    beginner: {
      text: "Beams are structural horizontal members supporting vertical loads. When loaded, they bend, creating internal shearing forces and bending stresses along the length. We represent these internal forces visually using Shear Force Diagrams (SFD) and Bending Moment Diagrams (BMD) to locate where the beam is under maximum stress.",
      formulas: [String.raw`V = \frac{dM}{dx}, \quad w = -\frac{dV}{dx}`]
    },
    exam: {
      text: "Exam Secret: The maximum bending moment always occurs where the shear force diagram crosses zero! If you need to find maximum bending moment, locate where shear force equals zero first, then calculate the bending moment at that exact coordinate.",
      formulas: [String.raw`V(x_0) = 0 \implies M_{\text{max}} = M(x_0)`]
    },
    hint: {
      text: "Stiffness method solver handles multiple supports and internal hinges. Hinges decouple rotation and enforce zero internal moment at that coordinate point.",
    },
    stepbystep: {
      text: "Drawing Shear and Moment Diagrams:\n1. Compute support reaction values.\n2. Establish equations of shear \(V(x)\) by integrating load intensity from left node.\n3. Find bending moment \(M(x)\) by integrating shear profile.\n4. Plot shear and moment profiles. Note locations of point loads (cause step changes in SFD) and couple moments (cause step changes in BMD).",
      formulas: [String.raw`V(x) = V_0 - \int w(x) \, dx, \quad M(x) = M_0 + \int V(x) \, dx`]
    },
    revision: {
      text: "Differential beam relations:\n- Slope of SFD = negative load intensity.\n- Slope of BMD = shear force value.",
      formulas: [String.raw`\frac{dV}{dx} = -w(x), \quad \frac{dM}{dx} = V`]
    }
  },
  'stress-strain': {
    beginner: {
      text: "Stress measures internal force concentration per unit cross-sectional area, while Strain measures the relative stretch or change in length. Elastic materials follow Hooke's Law: stretch is proportional to pulling force, just like a spring, up to the yield stress point. If you pull past yield, it permanently deforms.",
      formulas: [String.raw`\sigma = \frac{P}{A}, \quad \epsilon = \frac{\delta}{L}`]
    },
    exam: {
      text: "Thermal Stress formula contains a trap: if the bar is completely free to expand, thermal stress is ZERO! Stress only builds up if the expansion is restricted by walls or boundaries.",
      formulas: [String.raw`\sigma_{\text{thermal}} = E \cdot \alpha \cdot \Delta T \quad (\text{if fully constrained})`]
    },
    hint: {
      text: "For shear joints, identify if it is single shear (bolt resists force on 1 area) or double shear (bolt resists force on 2 cross-sectional areas). Adjust resisting area term accordingly.",
    },
    stepbystep: {
      text: "Solving Axial Deformation:\n1. Calculate cross-sectional area \(A\) (e.g. \(\pi d^2/4\) for circle).\n2. Compute normal stress \(\sigma = P / A\).\n3. Find strain using Hooke's law: \(\epsilon = \sigma / E\) (ensure unit matching!).\n4. Calculate total elongation: \(\delta = \epsilon \cdot L\).",
      formulas: [String.raw`\sigma = \frac{P}{A}, \quad \delta = \frac{P \cdot L}{A \cdot E}`]
    },
    revision: {
      text: "Strength of materials cheat sheet:\n- Shear stress: \(\tau = V / A_s\).\n- Safety Factor: \(FOS = \sigma_{\text{ultimate}} / \sigma_{\text{allow}}\).",
      formulas: [String.raw`\delta = \alpha \cdot L \cdot \Delta T`]
    }
  }
};

const prePopulatedQuestions = [
  "Explain the difference between Pin and Roller supports",
  "How do I locate zero-force members in a truss?",
  "What is the difference between Centroid and Centre of Mass?",
  "Explain Varignon's Theorem with equations",
  "What happens to thermal stress when a bar is unconstrained?"
];

export const AIAssistant: React.FC = () => {
  const [topic, setTopic] = useState('forces');
  const [mode, setMode] = useState('beginner');
  const [inputVal, setInputVal] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'assistant',
      text: 'Hello! I am your Engineering Mechanics AI Assistant. Select a topic and explanation mode, or type your question below!'
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const triggerResponse = (selectedTopic: string, selectedMode: string) => {
    setIsTyping(true);
    setTimeout(() => {
      const responseData = aiResponses[selectedTopic]?.[selectedMode] || {
        text: "I'm ready to assist with that topic! Please configure your question or enter search parameters."
      };
      setMessages(prev => [
        ...prev,
        {
          sender: 'assistant',
          text: responseData.text,
          latexFormulas: responseData.formulas
        }
      ]);
      setIsTyping(false);
    }, 600);
  };

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = { sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInputVal('');

    let matchedTopic = topic;
    let matchedMode = mode;

    const lowerText = text.toLowerCase();
    if (lowerText.includes('friction') || lowerText.includes('slip') || lowerText.includes('slope')) matchedTopic = 'friction';
    else if (lowerText.includes('truss') || lowerText.includes('joint') || lowerText.includes('member')) matchedTopic = 'trusses';
    else if (lowerText.includes('beam') || lowerText.includes('shear') || lowerText.includes('bending') || lowerText.includes('sfd') || lowerText.includes('bmd')) matchedTopic = 'beams';
    else if (lowerText.includes('centroid') || lowerText.includes('axis')) matchedTopic = 'centroid';
    else if (lowerText.includes('mass') || lowerText.includes('com')) matchedTopic = 'centre-of-mass';
    else if (lowerText.includes('moment') || lowerText.includes('varignon') || lowerText.includes('torque')) matchedTopic = 'moments';
    else if (lowerText.includes('equilibrium') || lowerText.includes('balance') || lowerText.includes('reaction')) matchedTopic = 'equilibrium';
    else if (lowerText.includes('stress') || lowerText.includes('strain') || lowerText.includes('thermal') || lowerText.includes('deformation')) matchedTopic = 'stress-strain';
    else if (lowerText.includes('force') || lowerText.includes('vector') || lowerText.includes('resultant')) matchedTopic = 'forces';

    if (lowerText.includes('exam') || lowerText.includes('pitfall') || lowerText.includes('score') || lowerText.includes('mistake')) matchedMode = 'exam';
    else if (lowerText.includes('hint') || lowerText.includes('clue') || lowerText.includes('start')) matchedMode = 'hint';
    else if (lowerText.includes('step') || lowerText.includes('solve') || lowerText.includes('how to')) matchedMode = 'stepbystep';
    else if (lowerText.includes('cheat') || lowerText.includes('revision') || lowerText.includes('formula')) matchedMode = 'revision';
    else if (lowerText.includes('explain') || lowerText.includes('concept') || lowerText.includes('beginner')) matchedMode = 'beginner';

    setTopic(matchedTopic);
    setMode(matchedMode);
    triggerResponse(matchedTopic, matchedMode);
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 min-h-screen pt-20 pb-12 px-4 transition-colors duration-200">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-900 to-indigo-950 p-6 rounded-2xl border border-slate-800 text-white shadow-xl">
          <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400">
            <Brain className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black">Engineering AI Learning Assistant</h1>
            <p className="text-xs text-slate-350">
              Interactive homework partner explaining concepts, highlighting traps, and formatting solutions for PES University coursework reference.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <span className="block font-bold text-slate-700 dark:text-slate-300 text-xs uppercase tracking-wider">Select Mechanics Subject</span>
            <select
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                triggerResponse(e.target.value, mode);
              }}
              className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="forces">1. Vector Forces & Components</option>
              <option value="friction">2. Friction & Impending Slip</option>
              <option value="centroid">3. Geometric Centroid</option>
              <option value="centre-of-mass">4. Centre of Mass</option>
              <option value="moments">5. Moments & Couple Forces</option>
              <option value="equilibrium">6. Structural Equilibrium</option>
              <option value="trusses">7. Truss Member Analysis</option>
              <option value="beams">8. Beam SFD/BMD stiffness</option>
              <option value="stress-strain">9. Stress & Strain Deformation</option>
            </select>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <span className="block font-bold text-slate-700 dark:text-slate-300 text-xs uppercase tracking-wider">Select Explanation Mode</span>
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                triggerResponse(topic, e.target.value);
              }}
              className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="beginner">Beginner Mode (Intuitive Analogy)</option>
              <option value="exam">Exam Mode (Traps & Scoring marks)</option>
              <option value="hint">Hint Mode (Incremental clues)</option>
              <option value="stepbystep">Step-by-Step Mode (Solved steps)</option>
              <option value="revision">Concept Revision Mode (Cheat sheet)</option>
            </select>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-center shadow-sm">
            <div className="flex gap-2 items-center text-xs text-indigo-500 font-bold bg-indigo-50 dark:bg-indigo-950/20 p-3 rounded-lg border border-indigo-150 dark:border-indigo-900">
              <Bot className="w-5 h-5 flex-shrink-0" />
              <span>Active Subject: {topic.toUpperCase()} ({mode.toUpperCase()} MODE)</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg flex flex-col h-[420px] overflow-hidden">
          <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">Chat Log Session</span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 font-bold">ONLINE</span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-300 border border-slate-100 dark:border-slate-850 rounded-bl-none'
                }`}>
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.latexFormulas && msg.latexFormulas.length > 0 && (
                    <div className="mt-2.5 p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-150 dark:border-slate-800 space-y-1.5 animate-in fade-in duration-300">
                      <span className="block font-bold text-[9px] text-slate-400 uppercase tracking-wider">Governing Equations:</span>
                      {msg.latexFormulas.map((form, idx) => (
                        <div key={idx} className="font-mono text-xs overflow-x-auto py-0.5">
                          <Latex formula={form} block />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl rounded-bl-none border border-slate-100 dark:border-slate-850 flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 px-4 py-2 border-t border-slate-150 dark:border-slate-850 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
            {prePopulatedQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q)}
                className="text-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 px-2.5 py-1 rounded-full text-slate-600 dark:text-slate-400 hover:border-indigo-500 hover:text-indigo-500 transition-colors font-medium"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              placeholder="Ask anything about mechanics (e.g. explain Varignon's Theorem, help with friction...)"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend(inputVal);
              }}
              className="flex-1 px-4 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-200"
            />
            <button
              onClick={() => handleSend(inputVal)}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/10 flex items-center justify-center transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
