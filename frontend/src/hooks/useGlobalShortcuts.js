import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Supports Gmail/Linear-style two-key navigation sequences (G then D/M/R/C/K/P)
 */
export function useGlobalShortcuts() {
  const navigate = useNavigate();
  const pendingRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (pendingRef.current === 'g') {
        pendingRef.current = null;
        const map = {
          d: '/app/dashboard',
          m: '/app/mistakes',
          r: '/app/revision/today',
          c: '/app/mistakes/capture',
          k: '/app/intelligence/knowledge-graph',
          p: '/app/study-planner',
        };
        if (map[key]) {
          e.preventDefault();
          navigate(map[key]);
        }
        return;
      }

      if (key === 'g') {
        pendingRef.current = 'g';
        setTimeout(() => {
          pendingRef.current = null;
        }, 900);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);
}
