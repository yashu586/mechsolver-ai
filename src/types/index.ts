export type ModuleId =
  | 'forces'
  | 'friction'
  | 'centroid'
  | 'centre-of-mass'
  | 'moments'
  | 'equilibrium'
  | 'trusses'
  | 'beams'
  | 'stress-strain';

export interface FormulaSymbol {
  symbol: string;
  meaning: string;
  unit: string;
}

export interface FormulaItem {
  id: string;
  title: string;
  category: ModuleId;
  formula: string; // LaTeX formula string
  symbols: FormulaSymbol[];
  unit: string;
  whenToUse: string;
  example: {
    given: string;
    solution: string; // LaTeX detailed steps
    result: string;  // LaTeX result
  };
  assumptions?: string;
  applications?: string;
  commonMistakes?: string;
}

export interface PracticeProblem {
  id: string;
  category: ModuleId;
  title: string;
  description: string;
  givenData: Record<string, number | string>;
  givenText: string;
  steps: string[]; // Step-by-step LaTeX solution strings
  finalAnswer: string; // LaTeX final answer
}
