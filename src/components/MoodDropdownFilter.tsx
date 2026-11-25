'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MoodChips } from '@/components/MoodChips';

interface MoodDropdownFilterProps {
  moods: string[];
  selectedMoods: string[];
  onToggle: (mood: string) => void;
  onReset: () => void;
  className?: string;
}

export function MoodDropdownFilter({
  moods,
  selectedMoods,
  onToggle,
  onReset,
  className = '',
}: MoodDropdownFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown saat klik di luar area
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const hasActive = selectedMoods.length > 0;

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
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

      {/* Popover Dropdown Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Panel Filter Mood"
          className="absolute left-0 mt-2 w-[300px] sm:w-[380px] p-4 bg-surface-elevated border border-line-subtle rounded-2xl shadow-2xl shadow-bg/80 z-30 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
        >
          {/* Header Panel */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-line">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-neon-magenta" />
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
        </div>
      )}
    </div>
  );
}
