'use client';

import React, { useState, useRef, useEffect, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { MoodChips } from '@/components/MoodChips';

interface MoodDropdownFilterProps {
  moods: string[];
  selectedMoods: string[];
  onToggle: (mood: string) => void;
  onReset: () => void;
  className?: string;
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
}

const emptySubscribe = () => () => {};

export function MoodDropdownFilter({
  moods,
  selectedMoods,
  onToggle,
  onReset,
  className = '',
}: MoodDropdownFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [position, setPosition] = useState<DropdownPosition>({ top: 0, left: 0, width: 340 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Update dynamic anchored positioning relative to trigger button
  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const gap = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Responsive panel width: min 280px, max 380px, clamped to viewport width - 32px
    const panelWidth = Math.min(380, Math.max(280, viewportWidth - 32));

    // Calculate horizontal position, clamping to prevent horizontal overflow
    let left = rect.left;
    if (left + panelWidth > viewportWidth - 16) {
      left = viewportWidth - panelWidth - 16;
    }
    left = Math.max(16, left);

    // Calculate vertical position
    let top = rect.bottom + gap;
    const estimatedHeight = 360;
    // If overflowing below and enough room above, flip upward
    if (top + estimatedHeight > viewportHeight - 16 && rect.top > estimatedHeight + gap) {
      top = rect.top - estimatedHeight - gap;
    }

    setPosition({
      top,
      left,
      width: panelWidth,
    });
  }, []);

  // Recalculate position on open, window resize, and scroll
  useEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updatePosition]);

  // Click-outside and Escape key handlers
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const clickedTrigger = triggerRef.current && triggerRef.current.contains(target);
      const clickedPanel = panelRef.current && panelRef.current.contains(target);

      if (!clickedTrigger && !clickedPanel) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const hasActive = selectedMoods.length > 0;

  // Dropdown panel content rendered via React Portal directly into document.body
  // to escape all parent stacking contexts (e.g. .card:hover transform, overflow, z-index traps)
  const dropdownPanel = isOpen && isClient && typeof document !== 'undefined' ? (
    createPortal(
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Panel Filter Mood"
        aria-modal="false"
        style={{
          position: 'fixed',
          top: `${position.top}px`,
          left: `${position.left}px`,
          width: `${position.width}px`,
          backgroundColor: 'var(--surface-elevated)', // 100% solid opaque background
        }}
        className="p-4 bg-surface-elevated border border-line-subtle rounded-2xl shadow-2xl shadow-black/80 z-[60] animate-in fade-in zoom-in-95 duration-150 select-none"
      >
        {/* Header Panel */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-neon-magenta animate-pulse" />
            <span className="text-[10px] font-pixel uppercase tracking-wider text-muted">
              PILIH MOOD ({selectedMoods.length ? `${selectedMoods.length} AKTIF` : 'SEMUA'})
            </span>
          </div>

          {hasActive && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs text-neon-magenta hover:underline cursor-pointer font-medium"
            >
              Reset
            </button>
          )}
        </div>

        {/* Mood Chips Selector */}
        <div className="max-h-60 overflow-y-auto pr-1 py-1">
          <MoodChips
            moods={moods}
            selectedMoods={selectedMoods}
            onToggle={onToggle}
            wrap
          />
        </div>

        {/* Footer Panel */}
        <div className="pt-3 mt-3 border-t border-line flex items-center justify-between">
          <span className="text-[11px] text-muted">
            {hasActive ? `${selectedMoods.length} mood terpilih` : 'Menampilkan semua mood'}
          </span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="btn secondary text-xs py-1.5 px-3 rounded-lg font-pixel tracking-wide cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>,
      document.body
    )
  ) : null;

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Filter berdasarkan mood film"
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-primary ${
          hasActive
            ? 'bg-neon-magenta/15 border-neon-magenta/40 text-neon-magenta shadow-xs shadow-neon-magenta/15 font-semibold'
            : 'bg-surface/90 border-line text-muted hover:border-line-subtle hover:text-text hover:bg-surface-elevated'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 stroke-current fill-none stroke-[2] flex-none"
          aria-hidden="true"
        >
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>

        <span>
          Filter Mood {hasActive ? `(${selectedMoods.length} Aktif)` : '(Semua)'}
        </span>

        <svg
          viewBox="0 0 16 16"
          className={`w-3.5 h-3.5 fill-current transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          <path d="M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z" />
        </svg>
      </button>

      {/* Portaled Dropdown Panel */}
      {dropdownPanel}
    </div>
  );
}
