import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-navy-950 text-ash flex items-center justify-center p-6 bg-grid-dark bg-grid">
      <div className="max-w-lg w-full border border-navy-700 bg-navy-900 p-8 sm:p-10 tick-frame space-y-5">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
          <span>ERR / ROUTE 404</span>
          <Compass className="w-4 h-4" />
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl text-ash leading-tight">
          Coordinate not mapped in this console.
        </h1>
        <p className="text-sm text-slateink leading-relaxed">
          The requested path does not exist or has been relocated. Return to the public site or jump directly into the Student Intelligence Console.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/" className="inline-flex items-center gap-2 px-4 py-2.5 border border-navy-600 text-xs font-mono uppercase tracking-[0.1em] hover:border-ash">
            <ArrowLeft className="w-3.5 h-3.5" /> Homepage
          </Link>
          <Link to="/app/dashboard" className="inline-flex items-center gap-2 px-4 py-2.5 bg-signal text-navy-950 text-xs font-mono uppercase tracking-[0.1em] font-semibold">
            Open Student Console
          </Link>
        </div>
      </div>
    </div>
  );
}
