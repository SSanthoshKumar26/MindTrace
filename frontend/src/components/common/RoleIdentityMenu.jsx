import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, UserRound } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { SignOutButton } from '@/components/common/SignOutButton';
import { roleIdentityForUser } from '@/utils/roleNavigation';

export function RoleIdentityMenu({ profilePath }) {
  const [open, setOpen] = useState(false);
  const user = useAppStore((state) => state.authUser);
  const label = roleIdentityForUser(user).displayName;
  return <div className="relative">
    <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-signal/50">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-signal/12 text-signal"><UserRound className="h-3.5 w-3.5" /></span>
      <span className="max-w-32 truncate">{label}</span><ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
    </button>
    {open && <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-float">
      <div className="border-b border-line px-3 py-2"><div className="text-sm font-semibold text-ink">{label}</div><div className="mt-0.5 truncate text-xs text-ink-muted">{user?.email}</div></div>
      <Link to={profilePath} onClick={() => setOpen(false)} className="my-1 block rounded-lg px-3 py-2 text-xs text-ink-secondary hover:bg-elevated hover:text-ink">Account profile</Link>
      <SignOutButton compact />
    </div>}
  </div>;
}
