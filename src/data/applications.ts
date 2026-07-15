export interface AppItem {
  id: string;
  title: string;
  description: string;
  imageAlt?: string;
}

export const realWorldApplications: Record<string, AppItem[]> = {
  forces: [
    {
      id: 'forces-app-1',
      title: 'Tower Cranes and Rigging',
      description: 'Resolving tension vectors in multiple support cables is critical. Engineers calculate horizontal and vertical components of forces in crane jibs to prevent structural tipping or cable snaps under heavy load lifts.',
    },
    {
      id: 'forces-app-2',
      title: 'Power Transmission Lines',
      description: 'High-voltage power line cables suspended between pylons exert concurrent force vectors on the cross-arms. Engineers resolve these forces under wind and ice loading to design the steel tower framework.',
    },
  ],
  friction: [
    {
      id: 'friction-app-1',
      title: 'Automotive Braking Systems',
      description: 'Disc brakes use calipers to press brake pads against a spinning rotor. The kinetic friction force (f_k = μ_k * N) converts the vehicle\'s kinetic energy into heat, bringing the vehicle to a halt.',
    },
    {
      id: 'friction-app-2',
      title: 'Belt Conveyors and Sloped Chutes',
      description: 'In sorting facilities, packages travel up inclined conveyor belts. Engineers calculate the minimum static friction coefficient (μ_s = tanθ) to ensure boxes do not slip backward under gravity.',
    },
  ],
  centroid: [
    {
      id: 'centroid-app-1',
      title: 'I-Beam Structural Design',
      description: 'Structural members like steel I-beams are designed to carry bending moments. To compute bending stresses, engineers must first find the centroid of the composite cross-section, which defines the "neutral axis" where stress is zero.',
    },
    {
      id: 'centroid-app-2',
      title: 'Naval Ship Stability',
      description: 'A ship\'s stability depends on the relative positions of its center of gravity and its center of buoyancy. The center of buoyancy is the centroid of the volume of water displaced by the hull.',
    },
  ],
  'centre-of-mass': [
    {
      id: 'com-app-1',
      title: 'Automobile Roll Stability',
      description: 'Sports cars and racing vehicles are designed with a low chassis to keep the overall centre of mass close to the ground. This minimizes the risk of rollover when cornering at high speeds.',
    },
    {
      id: 'com-app-2',
      title: 'Aerospace Attitude Control',
      description: 'For satellites and spacecraft, knowing the exact 3D center of mass is crucial for thruster alignment. If thrust lines do not pass directly through the centre of mass, the spacecraft will spin instead of moving straight.',
    },
  ],
  moments: [
    {
      id: 'moments-app-1',
      title: 'High-Torque Hand Tools',
      description: 'A simple wrench utilizes the concept of moment (M = F * d). By increasing the length of the handle (d), you generate a larger moment (torque) on the bolt with the same applied muscular force (F).',
    },
    {
      id: 'moments-app-2',
      title: 'Balancing Tower Crane Counterweights',
      description: 'A crane\'s lifting arm carries heavy loads at variable distances. To balance this moment, a heavy concrete counterweight is positioned on the opposite side, keeping the net moment at the central pylon safe.',
    },
  ],
  equilibrium: [
    {
      id: 'equilibrium-app-1',
      title: 'Bridge Abutments and Foundations',
      description: 'Piers and abutments under highway bridges are designed using equilibrium equations. The sum of vertical forces and moments must equal zero, allowing engineers to size the concrete foundations to resist settling or rotating.',
    },
    {
      id: 'equilibrium-app-2',
      title: 'Static Ladder Calculations',
      description: 'Ladders resting on walls are classic examples of rigid body equilibrium. Calculating reactions at the wall and ground prevents the ladder from sliding out when a person climbs to the top.',
    },
  ],
  trusses: [
    {
      id: 'trusses-app-1',
      title: 'Roof Trusses in Housing',
      description: 'Triangular roof trusses (such as Howe or Pratt trusses) support roof tiles and snow loads. Since triangles are naturally rigid, the members carry axial forces (tension and compression), distributing loads efficiently to the support walls.',
    },
    {
      id: 'trusses-app-2',
      title: 'Steel Railway Bridges',
      description: 'Warren trusses are extensively used in railway bridge spans. They provide high load-bearing capacity and rigidity while keeping the structural weight low by using open, pin-connected member webs.',
    },
  ],
  beams: [
    {
      id: 'beams-app-1',
      title: 'Floor Joists in Buildings',
      description: 'Beams span across rooms to support floor loads. Engineers analyze the Shear Force (SFD) and Bending Moment (BMD) diagrams to select the appropriate material and size, preventing sag (deflection) or shear failure.',
    },
    {
      id: 'beams-app-2',
      title: 'Cantilever Balconies',
      description: 'Balconies are cantilever beams fixed at one end and free at the other. The maximum bending moment occurs at the fixed wall interface, requiring heavy reinforcement at the top of the concrete slab.',
    },
  ],
  'stress-strain': [
    {
      id: 'stress-app-1',
      title: 'Suspension Bridge Hangers',
      description: 'Vertical steel cables (hangers) that suspend the bridge deck carry massive axial tensile forces. Engineers divide this force by the cable area to ensure the tensile stress stays well below the material\'s yield strength.',
    },
    {
      id: 'stress-app-2',
      title: 'Structural Steel Safety Factors',
      description: 'Using Hooke\'s law and Young\'s modulus, engineers calculate how much structural columns compress under a building\'s weight. Elastic limits are checked to ensure members return to their original shape after temporary loads (like crowds or wind) pass.',
    },
  ],
};
