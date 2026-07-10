'use client';

import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { cn } from './cn';

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function Modal({ open, onOpenChange, title, children, footer, className }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-50"
          style={{
            background: 'rgba(11, 15, 16, 0.32)',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 150ms ease-out',
          }}
        />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-full bg-[var(--surface)] border border-[var(--border)] focus:outline-none',
            className || null
          )}
          style={{
            transform: 'translate(-50%, -50%)',
            maxWidth: 404,
            borderRadius: 'var(--radius-modal)',
            boxShadow: 'var(--shadow-hover)',
            animation: 'fadeUp 180ms ease-out',
            padding: 20,
          }}
        >
          {title ? (
            <Dialog.Title className="text-[var(--ink)]" style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
              {title}
            </Dialog.Title>
          ) : (
            <Dialog.Title className="sr-only">Dialog</Dialog.Title>
          )}
          <div className="text-[var(--ink-secondary)]" style={{ fontSize: 13 }}>
            {children}
          </div>
          {footer ? (
            <div className="flex items-center justify-end gap-2" style={{ marginTop: 20 }}>
              {footer}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default Modal;
