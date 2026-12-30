import React from 'react';

const superscripts = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', 'n': 'ⁿ' };
const subscripts = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋' };

function readableMath(value) {
  return value
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\frac\{((?:[^{}]|\{[^{}]*\})+)\}\{((?:[^{}]|\{[^{}]*\})+)\}/g, '($1) / ($2)')
    .replace(/\\(?:displaystyle|left|right)/g, '')
    .replace(/\\quad|\\,|\\;/g, ' ')
    .replace(/\\Longrightarrow|\\Rightarrow/g, ' ⇒ ')
    .replace(/\\rightarrow|\\to/g, ' → ')
    .replace(/\\approx/g, '≈')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\pm/g, '±')
    .replace(/\\degree/g, '°')
    .replace(/\^\{([^{}]+)\}/g, (_match, digits) => [...digits].map((char) => superscripts[char] || char).join(''))
    .replace(/\^([0-9]+)/g, (_match, digits) => [...digits].map((char) => superscripts[char] || char).join(''))
    .replace(/_\{([^{}]+)\}/g, (_match, digits) => [...digits].map((char) => subscripts[char] || char).join(''))
    .replace(/\\[\[\]()]/g, '')
    .replace(/\\\\/g, '')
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
    if (inFormula && (line === '\\]' || line === '$$')) { if (formulaLines.length) blocks.push({ type: 'formula', text: formulaLines.join(' ') }); formulaLines = []; inFormula = false; return; }
    if (line === '\\[' || line === '$$') { inFormula = true; return; }
    if (!line) return;
    if (inFormula || /\\frac|\\approx|\^\{|=/.test(line)) {
      formulaLines.push(line.replace(/^\\|\\$/g, ''));
      if (inFormula) return;
      blocks.push({ type: 'formula', text: formulaLines.join(' ') }); formulaLines = []; return;
    }
    const heading = line.match(/^\*\*(.+?)\*\*:?$/);
    const numbered = line.match(/^(\d+)[.)]\s*(.*)$/);
    const bullet = line.match(/^[-*]\s+(.*)$/);
    blocks.push(heading ? { type: 'heading', text: heading[1] } : numbered ? { type: 'step', number: numbered[1], text: numbered[2] } : bullet ? { type: 'bullet', text: bullet[1] } : { type: 'paragraph', text: line, key: index });
  });
  if (formulaLines.length) blocks.push({ type: 'formula', text: formulaLines.join(' ') });
  return <div className={`space-y-3 ${className}`}>{blocks.map((block, index) => {
    if (block.type === 'heading') return <h4 key={index} className="pt-1 text-sm font-semibold text-ink"><InlineText text={block.text} /></h4>;
    if (block.type === 'step') return <div key={index} className="flex gap-3 rounded-lg border border-line bg-elevated/40 p-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-signal/15 font-mono text-xs font-semibold text-signal">{block.number}</span><p className="min-w-0 text-sm leading-relaxed text-ink-secondary"><InlineText text={block.text} /></p></div>;
    if (block.type === 'formula') return <div key={index} className="overflow-x-auto rounded-lg border border-cyan-intel/25 bg-cyan-intel/5 px-4 py-3 font-mono text-sm leading-relaxed text-ink"><InlineText text={block.text} /></div>;
    if (block.type === 'bullet') return <div key={index} className="flex gap-2 text-sm leading-relaxed text-ink-secondary"><span className="text-signal">•</span><p><InlineText text={block.text} /></p></div>;
    return <p key={index} className="text-sm leading-relaxed text-ink-secondary"><InlineText text={block.text} /></p>;
  })}</div>;
}
