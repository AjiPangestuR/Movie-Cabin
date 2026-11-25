'use client';

import React, { useState, useRef, useEffect } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { useToast } from '@/components/Toast';

export interface CopyButtonProps {
  text?: string;
  getText?: () => string;
  label?: string;
  copiedLabel?: string;
  toastMessage?: string;
  className?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'icon';
  size?: 'xs' | 'sm' | 'md';
  title?: string;
  'aria-label'?: string;
  onCopySuccess?: () => void;
  onCopyError?: () => void;
}

export function CopyButton({
  text,
  getText,
  label,
  copiedLabel = 'Tersalin!',
  toastMessage,
  className = '',
  variant = 'secondary',
  size = 'sm',
  title = 'Salin ke clipboard',
  'aria-label': ariaLabel,
  onCopySuccess,
  onCopyError,
}: CopyButtonProps) {
  const { showToast } = useToast();
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const textToCopy = getText ? getText() : text || '';
    if (!textToCopy.trim()) {
      showToast('Tidak ada teks untuk disalin.', true);
      return;
    }

    const success = await copyToClipboard(textToCopy);
    if (success) {
      setIsCopied(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setIsCopied(false);
      }, 2000);

      if (toastMessage) {
        showToast(toastMessage);
      } else if (!label) {
        showToast('Teks berhasil disalin ke clipboard.');
      }

      if (onCopySuccess) {
        onCopySuccess();
      }
    } else {
      showToast('Gagal menyalin ke clipboard. Coba salin manual.', true);
      if (onCopyError) {
        onCopyError();
      }
    }
  };

  // Size styling
  const sizeClasses = {
    xs: 'px-2 py-1 text-[11px] gap-1 rounded-md min-h-[28px]',
    sm: 'px-2.5 py-1.5 text-xs gap-1.5 rounded-lg min-h-[36px]',
    md: 'px-3.5 py-2 text-xs sm:text-sm gap-2 rounded-xl min-h-[44px]',
  }[size];

  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
  }[size];

  // Variant styling
  const variantClasses = {
    primary:
      'bg-primary/20 hover:bg-primary/30 border border-primary/40 text-primary-bright font-semibold shadow-xs',
    secondary:
      'bg-surface-elevated hover:bg-surface border border-line text-text-subtle hover:text-text font-medium',
    ghost:
      'bg-transparent hover:bg-surface-elevated text-muted hover:text-text border border-transparent',
    icon:
      'p-1.5 rounded-lg border border-line/60 bg-surface/80 hover:bg-surface-elevated text-muted hover:text-text min-h-[32px] min-w-[32px] justify-center',
  }[variant];

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={isCopied ? copiedLabel : title}
      aria-label={ariaLabel || (isCopied ? copiedLabel : label || title)}
      className={`inline-flex items-center cursor-pointer transition-all duration-150 active:scale-95 select-none focus-visible:outline-2 focus-visible:outline-primary ${
        isCopied
          ? 'bg-ok/15 border-ok/40 text-ok font-semibold'
          : variantClasses
      } ${variant !== 'icon' ? sizeClasses : ''} ${className}`}
    >
      {isCopied ? (
        <svg
          viewBox="0 0 16 16"
          className={`${iconSizes} fill-current text-ok flex-none transition-transform scale-110`}
          aria-hidden="true"
        >
          <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          className={`${iconSizes} stroke-current fill-none stroke-[2] flex-none`}
          aria-hidden="true"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      )}

      {variant !== 'icon' && (
        <span className="truncate">
          {isCopied ? copiedLabel : label}
        </span>
      )}
    </button>
  );
}
