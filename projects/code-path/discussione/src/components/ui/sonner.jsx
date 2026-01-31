"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner";

const Toaster = ({
  ...props
}) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        style: {
          color: 'var(--foreground)',
          backgroundColor: 'var(--background)',
          border: '1px solid var(--border)',
          fontSize: '14px',
          fontWeight: '500',
        },
        className: 'toast-custom',
      }}
      {...props} />
  );
}

export { Toaster }
