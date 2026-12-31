import React from 'react';

const superscripts = { '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079', '+': '\u207a', '-': '\u207b', n: '\u207f' };
const subscripts = { '0': '\u2080', '1': '\u2081', '2': '\u2082', '3': '\u2083', '4': '\u2084', '5': '\u2085', '6': '\u2086', '7': '\u2087', '8': '\u2088', '9': '\u2089', '+': '\u208a', '-': '\u208b' };
const mathSymbols = {
  rho: '\u03c1', theta: '\u03b8', omega: '\u03c9', lambda: '\u03bb', Delta: '\u0394',
  mu: '\u03bc', phi: '\u03c6', pi: '\u03c0', sigma: '\u03c3', alpha: '\u03b1',
  beta: '\u03b2', gamma: '\u03b3', epsilon: '\u03b5', infinity: '\u221e',
  times: '\u00d7', cdot: '\u00b7', pm: '\u00b1', approx: '\u2248', degree: '\u00b0',
  rightarrow: '\u2192', to: '\u2192', Rightarrow: '\u21d2', Longrightarrow: '\u21d2',
};

function readableMath(value) {
  return value
    .replace(/\\boxed\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$1')
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, '$1')
    .replace(/\\frac\{((?:[^{}]|\{[^{}]*\})+)\}\{((?:[^{}]|\{[^{}]*\})+)\}/g, '($1) / ($2)')
    .replace(/\\(?:displaystyle|left|right)/g, '')
    .replace(/\\(?:quad|qquad|,|;|!)/g, ' ')
    .replace(/\\([A-Za-z]+)/g, (_command, name) => mathSymbols[name] || name)
    .replace(/\^\{([^{}]+)\}/g, (_match, chars) => [...chars].map((char) => superscripts[char] || char).join(''))
    .replace(/\^([0-9]+)/g, (_match, chars) => [...chars].map((char) => superscripts[char] || char).join(''))
    .replace(/_\{([^{}]+)\}/g, (_match, chars) => [...chars].every((char) => subscripts[char])
      ? [...chars].map((char) => subscripts[char]).join('')
      : `_${chars}`)
    .replace(/\\[\[\]()]/g, '')
    .replace(/\$\$?|\\\\/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function InlineText({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => part.startsWith('**') && part.endsWith('**')
    ? <strong key={index} className="font-semibold text-ink">{readableMath(part.slice(2, -2))}</strong>
    : <React.Fragment key={index}>{readableMath(part)}</React.Fragment>);
}

export function StructuredText({ children, className = '' }) {
  const lines = String(children || '').replace(/\r/g, '').split('\n');
  const blocks = [];
  let formulaLines = [];
  let inFormula = false;

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (inFormula && (line === '\\]' || line === '$$')) {
      if (formulaLines.length) blocks.push({ type: 'formula', text: formulaLines.join(' ') });
      formulaLines = [];
      inFormula = false;
      return;
    }
    if (line === '\\[' || line === '$$') { inFormula = true; return; }
    if (!line) return;

    const heading = line.match(/^#{1,6}\s+(.+)$/) || line.match(/^\*\*(.+?)\*\*:?$/);
    if (heading) {
      blocks.push({ type: 'heading', text: heading[1].replace(/:$/, '') });
      return;
    }

    if (/^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/.test(line)) return;
    if (line.includes('|')) {
      const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
      if (cells.length > 1) {
        blocks.push({ type: 'record', title: cells[0], text: cells.slice(1).join(' ') });
        return;
      }
    }

    if (inFormula || /\\(?:frac|approx)|\^\{|\s(?:=|≈|→)\s/.test(line)) {
      formulaLines.push(line.replace(/^\\|\$$/g, ''));
      if (inFormula) return;
      blocks.push({ type: 'formula', text: formulaLines.join(' ') });
      formulaLines = [];
      return;
    }

    const numbered = line.match(/^(\d+)[.)]\s*(.*)$/);
    const bullet = line.match(/^(?:[-*•])\s+(.*)$/);
    blocks.push(numbered
      ? { type: 'step', number: numbered[1], text: numbered[2] }
      : bullet
        ? { type: 'bullet', text: bullet[1] }
        : { type: 'paragraph', text: line, key: index });
  });

  if (formulaLines.length) blocks.push({ type: 'formula', text: formulaLines.join(' ') });

  return <div className={`space-y-3 ${className}`}>
    {blocks.map((block, index) => {
      if (block.type === 'heading') return <h4 key={index} className="pt-1 text-sm font-semibold text-ink"><InlineText text={block.text} /></h4>;
      if (block.type === 'step') return <div key={index} className="flex min-w-0 gap-3 rounded-lg border border-line bg-elevated/40 p-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-signal/15 font-mono text-xs font-semibold text-signal">{block.number}</span><p className="min-w-0 text-sm leading-relaxed text-ink-secondary"><InlineText text={block.text} /></p></div>;
      if (block.type === 'record') return <section key={index} className="min-w-0 rounded-lg border border-line bg-elevated/35 p-3"><h4 className="mb-1 text-sm font-semibold text-ink"><InlineText text={block.title} /></h4><p className="min-w-0 text-sm leading-relaxed text-ink-secondary"><InlineText text={block.text} /></p></section>;
      if (block.type === 'formula') return <div key={index} className="min-w-0 max-w-full rounded-lg border border-cyan-intel/25 bg-cyan-intel/5 px-4 py-3 font-mono text-sm leading-relaxed text-ink"><InlineText text={block.text} /></div>;
      if (block.type === 'bullet') return <div key={index} className="flex min-w-0 gap-2 text-sm leading-relaxed text-ink-secondary"><span className="shrink-0 text-signal">\u2022</span><p className="min-w-0"><InlineText text={block.text} /></p></div>;
      return <p key={index} className="min-w-0 text-sm leading-relaxed text-ink-secondary"><InlineText text={block.text} /></p>;
    })}
  </div>;
}
