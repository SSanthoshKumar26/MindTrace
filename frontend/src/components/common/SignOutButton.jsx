import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { authApi } from '@/services/authApi';

export function SignOutButton({ compact = false }) {
  const navigate = useNavigate();
  const setAuthUser = useAppStore((state) => state.setAuthUser);
  const signOut = async () => {
    try { await authApi.logout(); } catch { /* Clear local UI state even if the server session already expired. */ }
    setAuthUser(null);
    navigate('/login', { replace: true });
  };

  return <button type="button" onClick={signOut} className={compact ? 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink' : 'inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-elevated hover:text-ink'}><LogOut className="h-3.5 w-3.5" /> Sign out</button>;
}
