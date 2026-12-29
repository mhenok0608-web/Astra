import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import {
  NavSectionKey,
  NavigationIntent,
  useFoundation,
} from '../context/FoundationContext';
import { DropdownGroup } from '../data/navigationConfig';

/* ============================================================================
 * PART 4 — ACCESSIBLE CLICK-STABLE DROPDOWN MENU
 * Supports outside-click close, Escape close, ArrowDown/ArrowUp/Home/End keys,
 * and never disappears unexpectedly on diagonal mouse movement.
 * ========================================================================== */
export function NavDropdownMenu({
  id,
  label,
  icon: Icon,
  groups,
  isActivePillar,
  isOpen,
  onToggle,
  onClose,
  onNavigate,
  activeSection,
}: {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  groups: DropdownGroup[];
  isActivePillar: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onNavigate: (section: NavSectionKey, intent?: NavigationIntent) => void;
  activeSection: NavSectionKey;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
        return;
      }
      if (!menuRef.current) return;
      const items = Array.from(
        menuRef.current.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')
      );
      if (items.length === 0) return;
      const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = currentIdx < 0 || currentIdx >= items.length - 1 ? 0 : currentIdx + 1;
        items[next]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
        items[prev]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' && !isOpen) {
      e.preventDefault();
      onToggle();
      window.setTimeout(() => {
        const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
        first?.focus();
      }, 20);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        id={`nav-trigger-${id}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={`nav-menu-${id}`}
        onClick={onToggle}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex items-center gap-1.5 px-3 py-2 text-[13px] rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2 active:scale-[0.985] ${
          isActivePillar || isOpen
            ? 'bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium border-[var(--world-border-strong)]'
            : 'world-text-muted border-transparent hover:bg-[var(--world-surface)] hover:text-[var(--world-text)]'
        }`}
      >
        <Icon
          className={`w-3.5 h-3.5 shrink-0 ${
            isActivePillar || isOpen
              ? 'text-[var(--accent-primary)]'
              : 'text-[var(--world-text-soft)]'
          }`}
        />
        <span>{label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[var(--accent-primary)]' : 'opacity-70'
          }`}
        />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id={`nav-menu-${id}`}
          role="menu"
          aria-labelledby={`nav-trigger-${id}`}
          className="world-dropdown-panel motion-dropdown-enter absolute left-0 top-full mt-2 w-[340px] max-w-[90vw] p-3 z-50 space-y-3"
        >
          {groups.map((group, gIdx) => (
            <div
              key={group.heading}
              className={gIdx > 0 ? 'pt-2.5 border-t border-[var(--world-border)]' : ''}
            >
              <div className="px-2.5 pb-1.5 text-[11px] font-medium world-text-soft">
                {group.heading}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const ItemIcon = item.icon;
                  const isCurrentSection = activeSection === item.section && !item.intent;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onNavigate(item.section, item.intent);
                        onClose();
                      }}
                      className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                        isCurrentSection
                          ? 'bg-[var(--accent-primary-soft)] text-[var(--world-text)]'
                          : 'hover:bg-[var(--world-surface-soft)] text-[var(--world-text)]'
                      }`}
                    >
                      <span
                        className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-[var(--world-border)]"
                        style={{
                          backgroundColor: isCurrentSection
                            ? 'var(--world-surface)'
                            : 'var(--world-surface-soft)',
                        }}
                      >
                        <ItemIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium world-text leading-snug">
                          {item.label}
                        </span>
                        <span className="block text-[11px] world-text-muted leading-snug mt-0.5">
                          {item.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * PART 5 — GLOBAL INTERACTION FEEDBACK TOAST STACK
 * ========================================================================== */
export function ToastNotificationStack() {
  const { toasts, dismissToast } = useFoundation();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-20 right-4 z-[60] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
      aria-label="Action notifications"
    >
      {toasts.map((toast) => {
        const accentColor =
          toast.kind === 'success'
            ? 'var(--accent-sage)'
            : toast.kind === 'error'
            ? 'var(--accent-primary)'
            : toast.kind === 'warning'
            ? 'var(--accent-earth)'
            : 'var(--accent-sky)';

        const Icon =
          toast.kind === 'success'
            ? CheckCircle2
            : toast.kind === 'error'
            ? XCircle
            : toast.kind === 'warning'
            ? AlertTriangle
            : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto world-dropdown-panel motion-toast-enter p-3.5 flex items-start gap-2.5 text-xs"
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold world-text">{toast.title}</div>
              {toast.detail && (
                <div className="world-text-muted mt-0.5 leading-snug">{toast.detail}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-lg world-text-soft hover:text-[var(--world-text)] hover:bg-[var(--world-surface-soft)] cursor-pointer shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * PART 5 — GLOBAL ACCESSIBLE CONFIRMATION MODAL
 * Replaces abrupt deletions and avoids browser window.confirm / window.alert
 * ========================================================================== */
export function GlobalConfirmDialog() {
  const { confirmDialog, resolveConfirm } = useFoundation();
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!confirmDialog) return;
    confirmBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        resolveConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog, resolveConfirm]);

  if (!confirmDialog) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs motion-modal-backdrop"
        onClick={() => resolveConfirm(false)}
        aria-hidden="true"
      />
      <div className="relative z-10 world-dropdown-panel motion-modal-enter w-full max-w-md p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor:
                confirmDialog.tone === 'danger'
                  ? 'var(--accent-primary-soft)'
                  : 'var(--accent-secondary-soft)',
              color:
                confirmDialog.tone === 'danger'
                  ? 'var(--accent-primary)'
                  : 'var(--accent-secondary)',
            }}
          >
            <AlertTriangle className="w-4 h-4" />
          </span>
          <div className="space-y-1">
            <h2
              id="confirm-dialog-title"
              className="font-serif-display text-base font-semibold world-text"
            >
              {confirmDialog.title}
            </h2>
            <p id="confirm-dialog-desc" className="text-xs world-text-muted leading-relaxed">
              {confirmDialog.message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => resolveConfirm(false)}
            className="world-btn-soft px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
          >
            {confirmDialog.cancelLabel ?? 'Cancel'}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={() => resolveConfirm(true)}
            className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
          >
            {confirmDialog.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
