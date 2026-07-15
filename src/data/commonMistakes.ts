export interface MistakeItem {
  id: string;
  title: string;
  description: string;
}

export const commonMistakes: Record<string, MistakeItem[]> = {
  forces: [
    {
      id: 'forces-1',
      title: 'Angle Reference Error',
      description: 'Assuming Fx is always F cosθ and Fy is always F sinθ. This is only true if θ is measured from the horizontal. If θ is measured from the vertical, Fx = F sinθ and Fy = F cosθ.',
    },
    {
      id: 'forces-2',
      title: 'Sign Conventions',
      description: 'Neglecting the direction of forces. Forces acting leftwards or downwards must be treated as negative in sum equations (ΣFx = 0, ΣFy = 0).',
    },
    {
      id: 'forces-3',
      title: 'Calculator Angle Mode',
      description: 'Having the calculator in Radians mode instead of Degrees. Engineering mechanics problems almost always specify force angles in degrees.',
    },
  ],
  friction: [
    {
      id: 'friction-1',
      title: 'Assuming f = μN Always',
      description: 'Calculating friction force as static friction f_s = μ_s N in all cases. Remember that static friction is self-adjusting. The friction is only equal to μ_s N when the body is on the verge of sliding (limiting friction). Otherwise, f_s is equal to the active shear force.',
    },
    {
      id: 'friction-2',
      title: 'Assuming N = mg Always',
      description: 'Assuming normal force N is always equal to weight W = mg. N is modified by incline angles (W cosθ) and vertical components of pulling or pushing forces (W - F sinθ or W + F sinθ).',
    },
    {
      id: 'friction-3',
      title: 'Mixing Static and Kinetic Coefficients',
      description: 'Using the static coefficient μ_s once the body is already in motion. Once motion begins, kinetic friction coefficient μ_k must be used.',
    },
  ],
  centroid: [
    {
      id: 'centroid-1',
      title: 'Wrong Reference Origin',
      description: 'Calculating centroid distances relative to the shape\'s edge instead of the coordinate system origin. Ensure you add the offset from the coordinate axis.',
    },
    {
      id: 'centroid-2',
      title: 'Cut-out Sign Errors',
      description: 'Adding the area and moment of cut-out sections instead of subtracting them. The area of a hole/cut-out must be treated as negative (A_i = -Area).',
    },
    {
      id: 'centroid-3',
      title: 'Semicircular Orientation',
      description: 'Using 4r/3π from the wrong edge. The centroid of a semicircle is at 4r/3π from its flat diameter base, not from its curved apex.',
    },
  ],
  'centre-of-mass': [
    {
      id: 'com-1',
      title: 'Confusing Centroid with Centre of Mass',
      description: 'Assuming the centroid and center of mass are identical for non-homogeneous bodies. They only coincide if the material has uniform density throughout.',
    },
    {
      id: 'com-2',
      title: 'Integral Bounds for Continuous Bodies',
      description: 'Setting incorrect limits of integration when solving com of rods. The integration must span from x = 0 to x = L, and linear mass density λ(x) must be fully integrated.',
    },
  ],
  moments: [
    {
      id: 'moments-1',
      title: 'Using Shortest Distance instead of Perpendicular Distance',
      description: 'Multiplying the force by the direct distance to the pivot point rather than the perpendicular distance (lever arm) to the force\'s line of action.',
    },
    {
      id: 'moments-2',
      title: 'Incorrect Rotational Direction',
      description: 'Mixing up clockwise (CW) and counter-clockwise (CCW) directions. Clockwise moments are typically negative, and counter-clockwise are positive, in standard cartesian sign conventions.',
    },
  ],
  equilibrium: [
    {
      id: 'equilibrium-1',
      title: 'Missing Reaction Forces',
      description: 'Leaving out support reactions in Free Body Diagrams. A roller support has one normal reaction, a pin/hinge support has two components (Rx, Ry), and a fixed support has three reactions (Rx, Ry, and Moment M).',
    },
    {
      id: 'equilibrium-2',
      title: 'Inconvenient Moment Pivot Selection',
      description: 'Taking moments about a point that still leaves multiple unknown forces in the equation. Pick the support with the most unknown reaction forces as your pivot to eliminate them from the moment equation.',
    },
  ],
  trusses: [
    {
      id: 'trusses-1',
      title: 'Tension vs Compression Sign Errors',
      description: 'Confusing pull-away forces with push-in forces. In Method of Joints, a force pulling away from the joint indicates Tension (positive), while a force pushing towards the joint indicates Compression (negative).',
    },
    {
      id: 'trusses-2',
      title: 'Overlooking Zero-Force Members',
      description: 'Calculating forces for all members manually without applying zero-force inspection rules first. This wastes a lot of time in exams.',
    },
  ],
  beams: [
    {
      id: 'beams-1',
      title: 'UDL equivalent force location',
      description: 'Replacing a UDL with its equivalent point load (wL) and placing it at the start or end of the UDL. It must act exactly at the centroid of the distribution (L/2).',
    },
    {
      id: 'beams-2',
      title: 'Shear Force Diagram Jump Direction',
      description: 'Drawing shear diagram jumps in the opposite direction. A downward concentrated load causes an immediate downward jump in the SFD.',
    },
    {
      id: 'beams-3',
      title: 'Bending Moment Curve Order',
      description: 'Using straight diagonal lines for the bending moment diagram under a UDL. A constant load (UDL) creates a linear shear diagram, which yields a parabolic (2nd-order) bending moment diagram.',
    },
  ],
  'stress-strain': [
    {
      id: 'stress-1',
      title: 'Area Unit Conversion Errors',
      description: 'Failing to convert cross-sectional areas from mm² to m². Remember: 1 mm² = 10⁻⁶ m². Dividing by mm² directly results in stress errors by a factor of 1,000,000.',
    },
    {
      id: 'stress-2',
      title: 'Young\'s Modulus vs Spring Constant',
      description: 'Treating Young\'s Modulus (E) as the spring stiffness constant (k). Young\'s Modulus is an intrinsic material property (independent of shape), whereas k depends on dimensions (k = AE/L).',
    },
  ],
};
