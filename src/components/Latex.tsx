import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface LatexProps {
  formula: string;
  block?: boolean;
  className?: string;
}

export const Latex: React.FC<LatexProps> = ({ formula, block = false, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(formula, {
        displayMode: block,
        throwOnError: false,
        trust: true,
      });
    } catch (error) {
      console.error('KaTeX rendering error:', error);
      return `<span>${formula}</span>`;
    }
  }, [formula, block]);

  return (
    <span
      className={`katex-render ${block ? 'block my-4 overflow-x-auto py-2' : 'inline'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
