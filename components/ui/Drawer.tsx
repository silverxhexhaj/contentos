'use client';

import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { cn } from './cn';

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  headerRight?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onOpenChange,
  title,
  headerRight,
  children,
  footer,
  className,
}: DrawerProps) {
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
            'fixed right-0 top-0 z-50 flex h-full flex-col bg-[var(--surface)] border-l border-[var(--border)] focus:outline-none',
            className || null
          )}
          style={{
            width: 364,
            boxShadow: '-16px 0 40px rgba(11, 15, 16, 0.12)',
            animation: 'fadeIn 200ms ease-out',
          }}
        >
          <div
            className="flex items-center justify-between border-b border-[var(--border-hairline)]"
            style={{ padding: '16px 20px' }}
          >
            {title ? (
              <Dialog.Title className="text-[var(--ink)]" style={{ fontSize: 15, fontWeight: 600 }}>
                {title}
              </Dialog.Title>
            ) : (
              <Dialog.Title className="sr-only">Drawer</Dialog.Title>
            )}
            {headerRight ? <div className="flex items-center gap-2">{headerRight}</div> : null}
          </div>
          <div className="flex-1 overflow-y-auto text-[var(--ink-secondary)]" style={{ padding: 20, fontSize: 13 }}>
            {children}
          </div>
          {footer ? (
            <div
              className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)]"
              style={{ padding: '14px 20px' }}
            >
              {footer}
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default Drawer;
