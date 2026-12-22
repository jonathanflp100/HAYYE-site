import * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-right"
      richColors
      toastOptions={{
        classNames: {
          toast: 'font-sans border border-[#163A2B]/15 shadow-lg',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
