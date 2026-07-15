import type { FormulaItem } from '../types';

export const formulaHandbook: FormulaItem[] = [
  // MODULE 1: FORCES
  {
    id: 'forces-x',
    title: 'Horizontal Component of Force',
    category: 'forces',
    formula: String.raw`F_x = F \cdot \cos\theta`,
    symbols: [
      { symbol: 'F_x', meaning: 'Horizontal component of force', unit: 'N' },
      { symbol: 'F', meaning: 'Magnitude of the force', unit: 'N' },
      { symbol: '\theta', meaning: 'Angle of inclination with the horizontal', unit: 'degrees' },
    ],
    unit: 'N',
    whenToUse: 'Use when resolving an inclined force into its horizontal component.',
    example: {
      given: 'Force magnitude F = 100 N, angle with horizontal θ = 30°.',
      solution: String.raw`F_x = 100 \cdot \cos(30^\circ) = 100 \cdot 0.8660`,
      result: String.raw`F_x = 86.60 \text{ N}`,
    },
    assumptions: 'Assumes the coordinate system aligns with standard horizontal axis.',
    applications: 'Used in structural analysis and computing horizontal wind/push loads.',
    commonMistakes: 'Using the vertical angle (with y-axis) instead of inclination with the horizontal.'
  },
  {
    id: 'forces-y',
    title: 'Vertical Component of Force',
    category: 'forces',
    formula: String.raw`F_y = F \cdot \sin\theta`,
    symbols: [
      { symbol: 'F_y', meaning: 'Vertical component of force', unit: 'N' },
      { symbol: 'F', meaning: 'Magnitude of the force', unit: 'N' },
      { symbol: '\theta', meaning: 'Angle of inclination with the horizontal', unit: 'degrees' },
    ],
    unit: 'N',
    whenToUse: 'Use when resolving an inclined force into its vertical component.',
    example: {
      given: 'Force magnitude F = 100 N, angle with horizontal θ = 30°.',
      solution: String.raw`F_y = 100 \cdot \sin(30^\circ) = 100 \cdot 0.5`,
      result: String.raw`F_y = 50.00 \text{ N}`,
    },
    assumptions: 'Assumes the vertical axis is orthogonal to the horizontal baseline.',
    applications: 'Used to determine gravity-aligned forces and support reaction inputs.',
    commonMistakes: 'Confusing sine and cosine when the angle is measured from the vertical axis.'
  },
  {
    id: 'forces-resultant',
    title: 'Resultant Force',
    category: 'forces',
    formula: String.raw`R = \sqrt{(\Sigma F_x)^2 + (\Sigma F_y)^2}`,
    symbols: [
      { symbol: 'R', meaning: 'Magnitude of resultant force', unit: 'N' },
      { symbol: '\Sigma F_x', meaning: 'Algebraic sum of horizontal forces', unit: 'N' },
      { symbol: '\Sigma F_y', meaning: 'Algebraic sum of vertical forces', unit: 'N' },
    ],
    unit: 'N',
    whenToUse: 'Use to find the single equivalent force replacing a system of coplanar concurrent forces.',
    example: {
      given: 'Sum of horizontal components ΣFx = 60 N, sum of vertical components ΣFy = 80 N.',
      solution: String.raw`R = \sqrt{60^2 + 80^2} = \sqrt{3600 + 6400} = \sqrt{10000}`,
      result: String.raw`R = 100.00 \text{ N}`,
    },
    assumptions: 'Forces must be concurrent (acting at the same point) or resolved about a single point.',
    applications: 'Simplifying complex vector force maps into a single equivalent force.',
    commonMistakes: 'Summing vector magnitudes directly instead of summing their orthogonal components.'
  },

  // MODULE 2: FRICTION
  {
    id: 'friction-max-static',
    title: 'Limiting (Maximum Static) Friction Force',
    category: 'friction',
    formula: String.raw`f_{s,\text{max}} = \mu_s \cdot N`,
    symbols: [
      { symbol: 'f_{s,\text{max}}', meaning: 'Maximum static friction force', unit: 'N' },
      { symbol: '\mu_s', meaning: 'Coefficient of static friction', unit: 'dimensionless' },
      { symbol: 'N', meaning: 'Normal reaction force', unit: 'N' },
    ],
    unit: 'N',
    whenToUse: 'Use to find the friction force threshold. If applied force exceeds this, the body will slide.',
    example: {
      given: 'Static friction coefficient μs = 0.4, Normal force N = 100 N.',
      solution: String.raw`f_{s,\text{max}} = 0.4 \cdot 100`,
      result: String.raw`f_{s,\text{max}} = 40.00 \text{ N}`,
    },
    assumptions: 'Assumes uniform contact surfaces and clean dry friction conditions (Coulomb Friction model).',
    applications: 'Determining the stability of blocks on slope walls and brake pad calculations.',
    commonMistakes: 'Assuming friction is always equal to μs * N even when the block is static and the pull force is smaller.'
  },

  // MODULE 3: CENTROID
  {
    id: 'centroid-rect',
    title: 'Centroid of a Rectangle',
    category: 'centroid',
    formula: String.raw`\bar{x} = \frac{b}{2}, \quad \bar{y} = \frac{h}{2}`,
    symbols: [
      { symbol: '\bar{x}', meaning: 'X-coordinate of the centroid', unit: 'm' },
      { symbol: '\bar{y}', meaning: 'Y-coordinate of the centroid', unit: 'm' },
      { symbol: 'b', meaning: 'Base width of the rectangle', unit: 'm' },
      { symbol: 'h', meaning: 'Height of the rectangle', unit: 'm' },
    ],
    unit: 'm',
    whenToUse: 'Use to locate the geometric center of a rectangular plate/area.',
    example: {
      given: 'A rectangle of width b = 6 m and height h = 4 m, base aligned with x-axis.',
      solution: String.raw`\bar{x} = \frac{6}{2} = 3 \text{ m}, \quad \bar{y} = \frac{4}{2} = 2 \text{ m}`,
      result: String.raw`(\bar{x}, \bar{y}) = (3.0, 2.0) \text{ m}`,
    },
    assumptions: 'The rectangle is uniform and flat.',
    applications: 'Finding the center of standard structural beams (I-sections, T-sections).',
    commonMistakes: 'Forgetting to shift coordinates relative to the global origin of the composite shape.'
  },

  // MODULE 4: CENTRE OF MASS
  {
    id: 'com-discrete',
    title: 'Centre of Mass of Discrete Particles',
    category: 'centre-of-mass',
    formula: String.raw`X_{\text{cm}} = \frac{\Sigma m_i \cdot x_i}{\Sigma m_i}`,
    symbols: [
      { symbol: 'X_{\text{cm}}', meaning: 'X-coordinate of Centre of Mass', unit: 'm' },
      { symbol: 'm_i', meaning: 'Mass of the i-th particle', unit: 'kg' },
      { symbol: 'x_i', meaning: 'X-coordinate of the i-th particle', unit: 'm' },
    ],
    unit: 'm',
    whenToUse: 'Use to find the center of mass for a system of point masses.',
    example: {
      given: 'Two masses: m1 = 2 kg at x1 = 1 m, m2 = 3 kg at x2 = 4 m.',
      solution: String.raw`X_{\text{cm}} = \frac{(2 \cdot 1) + (3 \cdot 4)}{2 + 3} = \frac{2 + 12}{5} = \frac{14}{5}`,
      result: String.raw`X_{\text{cm}} = 2.80 \text{ m}`,
    },
    assumptions: 'Assumes particles are point masses with negligible size relative to coordinate offsets.',
    applications: 'Balancing rotating shafts, satellite coordinate centers, and spacecraft calculations.',
    commonMistakes: 'Summing position coordinates directly without weighing them by their mass values.'
  },

  // MODULE 5: MOMENTS
  {
    id: 'moment-force',
    title: 'Moment of a Force (Scalar)',
    category: 'moments',
    formula: String.raw`M = F \cdot d`,
    symbols: [
      { symbol: 'M', meaning: 'Moment of force', unit: 'N·m' },
      { symbol: 'F', meaning: 'Magnitude of the force', unit: 'N' },
      { symbol: 'd', meaning: 'Perpendicular distance from the pivot to the line of action', unit: 'm' },
    ],
    unit: 'N·m',
    whenToUse: 'Use to find the rotational tendency of a force about a specific point.',
    example: {
      given: 'Force F = 50 N acting perpendicularly at distance d = 2.5 m.',
      solution: String.raw`M = 50 \cdot 2.5`,
      result: String.raw`M = 125.00 \text{ N}\cdot\text{m}`,
    },
    assumptions: 'Assumes the line of force is coplanar with the pivot point.',
    applications: 'Lever systems, wrench torque calculations, and gear teeth load vectors.',
    commonMistakes: 'Using the straight-line distance to the force coordinates instead of the perpendicular line of action distance.'
  },

  // MODULE 6: EQUILIBRIUM
  {
    id: 'equilibrium-equations',
    title: '2D Equations of Equilibrium',
    category: 'equilibrium',
    formula: String.raw`\Sigma F_x = 0, \quad \Sigma F_y = 0, \quad \Sigma M_z = 0`,
    symbols: [
      { symbol: '\Sigma F_x', meaning: 'Sum of horizontal forces', unit: 'N' },
      { symbol: '\Sigma F_y', meaning: 'Sum of vertical forces', unit: 'N' },
      { symbol: '\Sigma M_z', meaning: 'Sum of moments about any point', unit: 'N·m' },
    ],
    unit: 'various',
    whenToUse: 'Use when a rigid body remains in static equilibrium under coplanar forces.',
    example: {
      given: 'A beam is in static equilibrium with reactions.',
      solution: String.raw`\text{Satisfying } \Sigma F_y = 0 \text{ and } \Sigma M = 0 \text{ allows solving reactions.}`,
      result: String.raw`\text{Equilibrium Verified}`,
    },
    assumptions: 'Assumes a completely rigid body with zero elastic deflections under load.',
    applications: 'Civil foundation designs, bridge structural supports, and machine frames.',
    commonMistakes: 'Writing conflicting direction signs for clockwise vs counterclockwise turning moments.'
  },

  // MODULE 7: TRUSSES
  {
    id: 'truss-determinacy',
    title: 'Truss Determinacy Condition',
    category: 'trusses',
    formula: String.raw`m = 2j - 3`,
    symbols: [
      { symbol: 'm', meaning: 'Number of members', unit: 'dimensionless' },
      { symbol: 'j', meaning: 'Number of joints', unit: 'dimensionless' },
    ],
    unit: 'dimensionless',
    whenToUse: 'Use to check if a planar truss is statically determinate.',
    example: {
      given: 'A truss with 5 joints (j = 5) and 7 members (m = 7).',
      solution: String.raw`2j - 3 = 2(5) - 3 = 7 \quad (\text{Since } m = 7)`,
      result: String.raw`m = 2j - 3 \implies \text{Statically Determinate Perfect Truss}`,
    },
    assumptions: 'Truss members are straight, connected at pin joints, and loaded only at joints.',
    applications: 'Roof trusses, crane booms, and architectural space frames.',
    commonMistakes: 'Including redundant members or support reactions in the member count.'
  },

  // MODULE 8: BEAMS
  {
    id: 'beam-udl-load',
    title: 'Equivalent Concentrated Load of UDL',
    category: 'beams',
    formula: String.raw`W_{\text{eq}} = w \cdot L_{\text{udl}}`,
    symbols: [
      { symbol: 'W_{\text{eq}}', meaning: 'Equivalent point load', unit: 'N' },
      { symbol: 'w', meaning: 'Intensity of UDL', unit: 'N/m' },
      { symbol: 'L_{\text{udl}}', meaning: 'Length over which UDL is distributed', unit: 'm' },
    ],
    unit: 'N',
    whenToUse: 'Use when replacing a Uniformly Distributed Load (UDL) with a single equivalent point load.',
    example: {
      given: 'UDL intensity w = 15 kN/m over length L = 4 m.',
      solution: String.raw`W_{\text{eq}} = 15 \cdot 4`,
      result: String.raw`W_{\text{eq}} = 60.00 \text{ kN}`,
    },
    assumptions: 'The load intensity is uniform and acts normal to the beam axis.',
    applications: 'Simplifying distributed floor weight and water pressure load maps for reaction calculations.',
    commonMistakes: 'Using the equivalent point load to draw the bending moment diagram (which turns it into a linear slope instead of a parabolic curve).'
  },

  // MODULE 9: STRESS & STRAIN
  {
    id: 'stress-axial',
    title: 'Normal Stress',
    category: 'stress-strain',
    formula: String.raw`\sigma = \frac{F}{A}`,
    symbols: [
      { symbol: '\sigma', meaning: 'Normal stress', unit: 'Pa (or N/m²)' },
      { symbol: 'F', meaning: 'Applied axial force', unit: 'N' },
      { symbol: 'A', meaning: 'Cross-sectional area', unit: 'm²' },
    ],
    unit: 'Pa',
    whenToUse: 'Use to calculate the stress in a bar subjected to tensile or compressive axial forces.',
    example: {
      given: 'Load F = 50,000 N, cross-sectional area A = 0.002 m².',
      solution: String.raw`\sigma = \frac{50000}{0.002}`,
      result: String.raw`\sigma = 25,000,000 \text{ Pa} = 25 \text{ MPa}`,
    },
    assumptions: 'Assumes uniform load distribution across the entire cross-sectional plane.',
    applications: 'Sizing tension rods, support columns, and structural trusses.',
    commonMistakes: 'Not converting diameter from millimeters to meters before calculating the area.'
  },
  {
    id: 'strain-axial',
    title: 'Normal Strain',
    category: 'stress-strain',
    formula: String.raw`\epsilon = \frac{\Delta L}{L}`,
    symbols: [
      { symbol: '\epsilon', meaning: 'Normal strain', unit: 'dimensionless' },
      { symbol: '\Delta L', meaning: 'Elongation or deformation of the bar', unit: 'm' },
      { symbol: 'L', meaning: 'Original length of the bar', unit: 'm' },
    ],
    unit: 'dimensionless',
    whenToUse: 'Use to determine the strain (fractional change in length) in a deformed body.',
    example: {
      given: 'Original length L = 2.0 m, elongation ΔL = 0.001 m.',
      solution: String.raw`\epsilon = \frac{0.001}{2.0}`,
      result: String.raw`\epsilon = 0.0005`,
    },
    assumptions: 'Assumes small deformations and uniform strain along the length.',
    applications: 'Extensometer measurements and structural health monitoring.',
    commonMistakes: 'Mixing units, e.g. dividing elongation in millimeters by length in meters without converting.'
  }
];
