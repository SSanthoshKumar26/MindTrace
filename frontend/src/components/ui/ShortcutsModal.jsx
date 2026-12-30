import { KEYBOARD_SHORTCUTS } from '@/constants/taxonomy';
import { useAppStore } from '@/store/useAppStore';
import { Modal } from './Primitives';

export function ShortcutsModal() {
  const open = useAppStore((s) => s.shortcutsOpen);
  const setOpen = useAppStore((s) => s.setShortcutsOpen);

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Keyboard Shortcuts" code="NAVIGATION INDEX" size="sm">
      <div className="divide-y divide-line">
        {KEYBOARD_SHORTCUTS.map((s) => (
          <div key={s.action} className="py-2.5 flex items-center justify-between gap-4">
            <span className="text-[13px] text-ink-secondary">{s.action}</span>
            <div className="flex items-center gap-1 shrink-0">
              {s.keys.map((k) => (
                <kbd
                  key={k}
                  className="font-mono text-[10px] px-2 py-0.5 bg-elevated border border-line-strong text-ink"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
