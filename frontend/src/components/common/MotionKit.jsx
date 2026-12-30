import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';

export const EASE_PREMIUM = [0.22, 1, 0.36, 1];

export function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-signal origin-left z-50 pointer-events-none"
      aria-hidden="true"
    />
  );
}

export function Reveal({ children, delay = 0, y = 20, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: 'blur(2px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.6, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageTransition({ children, className }) {
  return <div className={className}>{children}</div>;
}

export function MindTraceLoader({ fullScreen = true }) {
  return (
    <div className={fullScreen ? 'mindtrace-loader mindtrace-loader-full' : 'mindtrace-loader mindtrace-loader-inline'} role="status" aria-live="polite" aria-label="Loading MindTrace">
      <div className="mindtrace-loader-content">
        <div className="mindtrace-loader-map" aria-hidden="true">
          <motion.div className="mindtrace-loader-orbit orbit-one" animate={{ rotate: 360 }} transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}><i /></motion.div>
          <motion.div className="mindtrace-loader-orbit orbit-two" animate={{ rotate: -360 }} transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}><i /></motion.div>
          <div className="mindtrace-loader-core">
            <svg viewBox="0 0 48 48" fill="none"><path d="M8 33 18 22l7 6 15-16" /><circle cx="8" cy="33" r="2.5" /><circle cx="18" cy="22" r="2.5" /><circle cx="25" cy="28" r="2.5" /><circle cx="40" cy="12" r="3" /></svg>
          </div>
          <motion.span className="mindtrace-loader-pulse" animate={{ scale: [0.72, 1.3, 0.72], opacity: [0.45, 0.95, 0.45] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
        </div>
        <div className="mindtrace-loader-copy"><strong>MindTrace</strong><span>Connecting your learning path</span></div>
        <div className="mindtrace-loader-track" aria-hidden="true">
          <motion.i initial={{ scaleX: 0.08 }} animate={{ scaleX: [0.08, 0.72, 0.35, 0.92] }} transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }} />
        </div>
      </div>
    </div>
  );
}

export function NavigationLoader() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (previousPath.current === pathname) return undefined;
    previousPath.current = pathname;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 420);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="mindtrace-navigation-loader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14, ease: 'easeOut' }}>
          <MindTraceLoader />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
