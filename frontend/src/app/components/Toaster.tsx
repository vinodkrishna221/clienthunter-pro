'use client';

import { Toaster as SonnerToaster } from 'sonner';

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      theme="dark"
      toastOptions={{
        style: {
          fontFamily: 'var(--font-sans)',
          fontSize: '12px',
          letterSpacing: '0.02em',
          background: 'hsl(220 12% 14%)',
          border: '1px solid hsl(220 10% 22%)',
          color: 'hsl(40 15% 88%)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
        },
        classNames: {
          success: 'toast-success',
          error: 'toast-error',
          info: 'toast-info',
          warning: 'toast-warning',
        },
      }}
    />
  );
}
