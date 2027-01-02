import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X, Sun, Moon } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from '@/components/common/BrandLogo';
import { SignOutButton } from '@/components/common/SignOutButton';
import { PageTransition } from '@/components/common/MotionKit';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/helpers';

const PRIMARY_LINKS = [
  { label: 'Platform', path: '/platform' }, { label: 'How it works', path: '/how-it-works' },
  { label: 'FAQ', path: '/faq' },
];

export function MarketingLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(() => window.scrollY > 16);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const authUser = useAppStore((s) => s.authUser);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isDark = theme === 'dark';
  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 16);
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);
  const homeForUser = authUser?.role === 'parent' ? '/parent/dashboard' : ['platform_admin', 'school_admin'].includes(authUser?.role) ? '/admin/dashboard' : '/app/dashboard';
  const themeControl = <button type="button" className="theme-orbit-toggle" onClick={toggleTheme} aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`} aria-pressed={isDark} title={`Switch to ${isDark ? 'light' : 'dark'} theme`}>
    <span className="theme-orbit-icons"><Sun size={13}/><Moon size={13}/></span><motion.i className="theme-orbit-knob" animate={{ x: isDark ? 27 : 0 }} transition={{ type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}><motion.span key={isDark ? 'dark' : 'light'} initial={{ opacity: 0, rotate: -35, scale: 0.75 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} transition={{ duration: 0.18, ease: 'easeOut' }}>{isDark ? <Moon size={12}/> : <Sun size={12}/>}</motion.span></motion.i>
  </button>;

  return <div className={cn('marketing-shell', isHome && 'marketing-home-shell')}>
      <header className={cn('marketing-header', isHome && 'home-header', isScrolled && 'is-scrolled')}><div className="marketing-header-inner">
      <Link to="/" aria-label="MindTrace home" className="brand-link"><BrandLogo variant={theme === 'dark' || isHome || isScrolled ? 'dark' : 'light'} size="md" /></Link>
      <nav className="marketing-nav" aria-label="Primary navigation">{PRIMARY_LINKS.map((item) => <NavLink key={item.path} to={item.path} className={({isActive})=>cn('marketing-nav-link',isActive&&'active')}>{item.label}</NavLink>)}</nav>
      <div className="marketing-actions">{themeControl}{authUser ? <><Link to={homeForUser} className="sign-in-link">{authUser.name}</Link><SignOutButton /></> : <><Link to="/login" className="sign-in-link">Sign in</Link><Link to="/register" className="header-cta">Start learning <ArrowUpRight size={14}/></Link></>}</div>
      <Link to={authUser ? homeForUser : '/login'} className="mobile-sign-in-link">{authUser ? 'Account' : 'Sign in'}</Link>
      <button type="button" className="mobile-menu-toggle" onClick={()=>setMobileOpen((open)=>!open)} aria-label={mobileOpen?'Close navigation':'Open navigation'} aria-expanded={mobileOpen}>{mobileOpen?<X size={19}/>:<Menu size={19}/>}</button>
    </div><AnimatePresence>{mobileOpen&&<motion.nav className="mobile-menu" aria-label="Mobile navigation" initial={{opacity:0,y:-9,scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-7,scale:.985}} transition={{duration:.24,ease:[.22,1,.36,1]}}>{PRIMARY_LINKS.map((item)=><NavLink key={item.path} to={item.path}>{item.label}<ArrowUpRight size={14}/></NavLink>)}<div className="mobile-theme"><span>Appearance</span>{themeControl}</div><div className="mobile-account">{authUser ? <><Link to={homeForUser}>{authUser.name}</Link><SignOutButton compact /></> : <><Link to="/login">Sign in</Link><Link to="/register">Start learning <ArrowRightIcon/></Link></>}</div></motion.nav>}</AnimatePresence></header>
    <main className="marketing-main"><PageTransition routeKey={location.pathname}><Outlet/></PageTransition></main>
    <footer className="premium-footer"><div className="footer-main"><div className="footer-brand"><Link to="/" aria-label="MindTrace home"><BrandLogo variant={theme==='dark'?'dark':'light'} size="md"/></Link><p>Make every mistake a little more useful.<br/>Build toward exams with a clearer plan.</p></div><nav aria-label="Footer platform links"><span>EXPLORE</span><Link to="/platform">The platform</Link><Link to="/how-it-works">How it works</Link></nav><nav aria-label="Footer resources"><span>RESOURCES</span><Link to="/faq">Questions</Link><Link to="/privacy">Privacy</Link><Link to="/contact">Contact</Link></nav><div className="footer-note"><span>FOR THE WORK BETWEEN CLASSES</span><p>Thoughtful tools for<br/>serious learning.</p><Link to="/register">Begin your record <ArrowUpRight size={14}/></Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} MindTrace</span><span>Student-first by design.</span><Link to="/terms">Terms & privacy</Link></div></footer>
  </div>;
}

function ArrowRightIcon(){return <span aria-hidden="true">→</span>;}
