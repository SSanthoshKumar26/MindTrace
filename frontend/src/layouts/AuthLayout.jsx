import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAppStore } from '@/store/useAppStore';

export function AuthLayout() {
  const theme = useAppStore((state) => state.theme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const isDark = theme === 'dark';

  return (
    <div className="auth-shell min-h-screen text-ash grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Index Panel */}
      <aside className="auth-aside hidden lg:flex lg:col-span-5 p-10 xl:p-14 flex-col justify-between relative">
        <div className="flex items-center justify-between">
          <Link to="/">
            <BrandLogo variant={isDark ? 'dark' : 'light'} size="md" showTag />
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-intel">STUDY INTELLIGENCE</span>
        </div>

        <div className="auth-aside-content flex min-h-0 flex-1 flex-col justify-center space-y-6 py-3 max-w-md">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-signal mb-3">
              Academic Intelligence Console
            </div>
            <h1 className="font-serif text-[42px] leading-[1.06] tracking-[-0.02em] text-ash">
              Study with clarity. Prepare with purpose.
            </h1>
          </div>

          <div className="border-t border-navy-700 pt-6 space-y-4 font-mono text-[11px]">
            {[
              { code: '01', text: 'Private academic records isolated per student account' },
              { code: '02', text: 'Explicit minor-aware guardian consent controls' },
              { code: '03', text: 'Human-editable AI diagnosis & transparent estimates' },
            ].map((item) => (
              <div key={item.code} className="flex items-start gap-3 text-slateink">
                <span className="text-signal font-medium">{item.code}</span>
                <span className="leading-relaxed">{item.text}</span>
              </div>
            ))}
          </div>

          <div className="auth-preview-note p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-intel mb-1.5">
              Frontend Preview Notice
            </div>
            <p className="text-xs text-slateink leading-relaxed">
              Sign in to your account. Workspace access and permissions follow your assigned account role.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-slateink/80">
          <span>MindTrace / v1.0 Preview</span>
          <Link to="/student-data-protection" className="hover:text-ash transition-colors">
            Data Protection
          </Link>
        </div>
      </aside>

      {/* Right Form Workspace */}
      <main className="auth-stage lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Link to="/">
              <BrandLogo variant={isDark ? 'dark' : 'light'} size="sm" />
            </Link>
          </div>
          <div className="auth-top-actions ml-auto">
            <button
              type="button"
              className="auth-theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              aria-pressed={isDark}
              title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/"
              className="auth-return inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Return to Site
            </Link>
          </div>
        </div>

        <div className="auth-form w-full max-w-lg mx-auto my-10">
          <Outlet />
        </div>

        <div className="auth-footer flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] pt-4">
          <Link to="/privacy" className="hover:text-charcoal">Privacy</Link>
          <Link to="/terms" className="hover:text-charcoal">Terms</Link>
          <Link to="/responsible-ai" className="hover:text-charcoal">Responsible AI</Link>
          <Link to="/parent/login" className="hover:text-charcoal">Parent sign in</Link>
          <Link to="/admin/login" className="hover:text-charcoal">Admin sign in</Link>
        </div>
      </main>
    </div>
  );
}
