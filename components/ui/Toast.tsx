'use client';

import * as React from 'react';

export interface ToastProps {
  message: string;
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      className="fixed bottom-6 left-1/2 z-[100] flex items-center gap-2 text-white"
      style={{
        transform: 'translateX(-50%)',
        background: '#0b0f10',
        borderRadius: 'var(--radius-pill)',
        padding: '10px 18px',
        fontSize: 12.5,
        fontWeight: 500,
        boxShadow: 'var(--shadow-hover)',
        animation: 'fadeUp 200ms ease-out',
      }}
      role="status"
    >
      <CheckIcon />
      <span>{message}</span>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <circle cx="8" cy="8" r="8" fill="var(--accent-on-dark, #4fd1c5)" />
      <path
        d="M5 8.2L7 10.2L11 6"
        stroke="#0b0f10"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface ToastViewportProps {
  message?: string | null;
}

export function ToastViewport({ message }: ToastViewportProps) {
  if (!message) return null;
  return <Toast message={message} />;
}

export default Toast;
