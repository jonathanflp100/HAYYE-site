import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F6EFE3] via-[#EFE5D4] to-[#E5D9C3] text-[#163A2B]/60 p-4 text-center"
        role="img"
        aria-label={alt}
      >
        <div className="w-10 h-10 rounded-full bg-[#163A2B]/8 flex items-center justify-center mb-2">
          <Leaf className="w-5 h-5 text-[#24533F]" strokeWidth={1.5} />
        </div>
        {fallbackLabel && (
          <span className="text-[11px] font-medium text-[#163A2B]/70 line-clamp-2 max-w-[140px]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
