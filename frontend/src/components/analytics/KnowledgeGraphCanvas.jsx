import { useMemo, useRef, useState } from 'react';
import { RotateCcw, Search, ZoomIn, ZoomOut, ArrowRight } from 'lucide-react';
import { getMasteryBand, SUBJECT_MAP } from '@/constants/taxonomy';
import { cn } from '@/utils/helpers';

export function KnowledgeGraphCanvas({ chapters = [], mistakes = [], onOpenChapter, height = 460, compact = false }) {
  const [selectedId, setSelectedId] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [search, setSearch] = useState('');
  const dragRef = useRef(null);
  const selected = chapters.find((chapter) => chapter.id === selectedId) || chapters[0];
  const positions = useMemo(() => {
    const groups = new Map();
    chapters.forEach((chapter) => groups.set(chapter.subjectId, [...(groups.get(chapter.subjectId) || []), chapter]));
    const result = {};
    [...groups.values()].forEach((group, subjectIndex) => group.forEach((chapter, index) => {
      result[chapter.id] = { x: 120 + (index % 7) * 140, y: 75 + subjectIndex * 150 + Math.floor(index / 7) * 62 };
    }));
    return result;
  }, [chapters]);
  const selectedMistakes = mistakes.filter((mistake) => mistake.chapterId === selected?.id || mistake.chapter === selected?.name);
  const q = search.trim().toLowerCase();

  const handlePointerDown = (event) => {
    if (event.target.closest('g[data-node]')) return;
    dragRef.current = { x: event.clientX - pan.x, y: event.clientY - pan.y };
  };
  const handlePointerMove = (event) => {
    if (dragRef.current) setPan({ x: event.clientX - dragRef.current.x, y: event.clientY - dragRef.current.y });
  };
  const handlePointerUp = () => { dragRef.current = null; };

  return <div className={cn('grid gap-0 rounded-2xl border border-line bg-surface shadow-paper overflow-hidden', compact ? 'grid-cols-1 lg:grid-cols-[1fr_300px]' : 'grid-cols-1 xl:grid-cols-[1fr_330px]')}>
    <div className="relative bg-void bg-dot-dark bg-dot overflow-hidden" style={{ height }}>
      <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-2 pointer-events-none flex-wrap">
        {!compact && <div className="relative pointer-events-auto"><Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a syllabus chapter…" className="bg-surface/95 border border-line rounded-lg pl-8 pr-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-signal focus:outline-none w-52 shadow-paper" /></div>}
        <div className="flex items-center gap-0.5 pointer-events-auto bg-surface/95 border border-line rounded-lg p-1 shadow-paper">
          <button type="button" onClick={() => setZoom((value) => Math.min(1.8, Number((value + 0.15).toFixed(2))))} aria-label="Zoom in" className="p-1.5 rounded-md text-ink-secondary hover:text-ink hover:bg-elevated"><ZoomIn className="w-3.5 h-3.5" /></button>
          <span className="font-mono text-[10px] text-ink-muted px-1.5 tabular-nums">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((value) => Math.max(0.65, Number((value - 0.15).toFixed(2))))} aria-label="Zoom out" className="p-1.5 rounded-md text-ink-secondary hover:text-ink hover:bg-elevated"><ZoomOut className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} aria-label="Reset view" className="p-1.5 rounded-md text-ink-secondary hover:text-signal hover:bg-elevated ml-0.5"><RotateCcw className="w-3.5 h-3.5" /></button>
        </div>
      </div>
      {chapters.length ? <svg viewBox="0 0 1080 540" className="w-full h-full cursor-grab active:cursor-grabbing select-none" onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {chapters.map((chapter) => {
            const pos = positions[chapter.id];
            const band = getMasteryBand(chapter.mastery);
            const active = chapter.id === selected?.id;
            const matches = !q || chapter.name.toLowerCase().includes(q) || chapter.id.toLowerCase().includes(q);
            const stroke = active ? '#C47891' : band.id === 'critical' ? '#B96B77' : band.id === 'developing' ? '#BC9A6F' : '#779984';
            return <g key={chapter.id} data-node="true" transform={`translate(${pos.x}, ${pos.y})`} onClick={() => setSelectedId(chapter.id)} className="cursor-pointer transition-opacity duration-200" opacity={matches ? 1 : 0.16}>
              <rect x="-58" y="-25" width="116" height="50" rx="10" fill="#FFFFFF" stroke={stroke} strokeWidth={active ? 2.2 : 1.2} />
              <circle cx="-43" cy="-9" r="3" fill={SUBJECT_MAP[chapter.subjectId]?.color || stroke} />
              <text x="-35" y="-6" fill="#948897" fontSize="9" fontFamily="monospace">{chapter.id.slice(-6)}</text>
              <text x="47" y="-6" textAnchor="end" fill={stroke} fontSize="10" fontWeight="600" fontFamily="monospace">{chapter.mastery}%</text>
              <text x="-46" y="12" fill="#251F27" fontSize="11" fontWeight="600" fontFamily="sans-serif">{chapter.shortName || chapter.name.slice(0, 17)}</text>
            </g>;
          })}
        </g>
      </svg> : <div className="flex h-full items-center justify-center px-8 text-center text-sm text-ink-muted">No syllabus chapters are available for this account yet.</div>}
      {chapters.length > 0 && <div className="absolute bottom-3.5 left-4 text-[11px] text-ink-muted bg-surface/90 border border-line/80 rounded-full px-3 py-1">Drag to pan · Click a chapter to inspect saved records</div>}
    </div>
    <aside className="bg-surface border-t lg:border-t-0 lg:border-l border-line p-5 flex flex-col justify-between gap-4 overflow-y-auto" style={{ maxHeight: height }}>
      {selected ? <div className="space-y-4">
        <div className="pb-3.5 border-b border-line"><div className="flex items-center justify-between gap-2"><span className="font-mono text-[11px] font-medium text-signal">{selected.id}</span><span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-elevated text-ink-secondary">{getMasteryBand(selected.mastery).label}</span></div><h3 className="font-serif text-[22px] text-ink mt-1.5 leading-tight">{selected.name}</h3><p className="text-[12px] text-ink-muted mt-1">{SUBJECT_MAP[selected.subjectId]?.name || selected.subject || 'Subject not set'}</p></div>
        <div className="grid grid-cols-3 gap-2">{[{ label: 'Mastery', value: `${selected.mastery}%` }, { label: 'Attempts', value: selected.attempts ?? 0 }, { label: 'Open mistakes', value: selectedMistakes.length }].map((metric) => <div key={metric.label} className="bg-elevated/70 rounded-xl p-2.5 text-center"><div className="text-[10.5px] text-ink-muted">{metric.label}</div><div className="font-serif text-[19px] font-medium text-ink tabular-nums mt-0.5">{metric.value}</div></div>)}</div>
        <div><div className="text-[11.5px] font-semibold text-ink-secondary mb-2">Other chapters in this subject</div><div className="space-y-1.5">{chapters.filter((chapter) => chapter.subjectId === selected.subjectId && chapter.id !== selected.id).length ? chapters.filter((chapter) => chapter.subjectId === selected.subjectId && chapter.id !== selected.id).map((chapter) => <button key={chapter.id} type="button" onClick={() => setSelectedId(chapter.id)} className="w-full text-left bg-void hover:bg-elevated rounded-xl px-3 py-2.5 border border-line/60"><div className="flex justify-between text-[10.5px] font-semibold text-cyan-intel"><span>Same subject</span><span>{chapter.mastery}%</span></div><div className="text-[12.5px] font-medium text-ink mt-0.5">{chapter.name}</div></button>) : <p className="text-[12px] text-ink-muted">No other chapters for this subject.</p>}</div></div>
        <div><div className="text-[11.5px] font-semibold text-ink-secondary mb-1.5">Linked saved mistakes ({selectedMistakes.length})</div>{selectedMistakes.length ? <div className="space-y-1.5">{selectedMistakes.slice(0, 3).map((mistake) => <div key={mistake.id || mistake._id} className="bg-elevated/60 rounded-xl px-3 py-2"><div className="text-[12px] font-medium text-ink truncate">{mistake.topic || mistake.chapter}</div><div className="text-[10px] text-ink-muted">{mistake.status === 'RESOLVED' || mistake.status === 'resolved' ? 'Resolved' : 'Open'}</div></div>)}</div> : <p className="text-[12px] text-ink-muted">No saved mistakes are linked to this chapter.</p>}</div>
      </div> : <p className="text-sm text-ink-muted">Select a syllabus chapter to see its recorded mastery and mistakes.</p>}
      {onOpenChapter && selected && <button type="button" onClick={() => onOpenChapter(selected.id)} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-signal text-white text-[13px] font-semibold hover:bg-signal-muted transition-colors shadow-soft">Inspect chapter detail <ArrowRight className="w-4 h-4" /></button>}
    </aside>
  </div>;
}
