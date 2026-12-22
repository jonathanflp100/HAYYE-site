import React from 'react';

export const HayyeLogo: React.FC<{
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}> = ({ variant = 'dark', size = 'md' }) => {
  const textColor = variant === 'light' ? 'text-[#FBF8F2]' : 'text-[#163A2B]';
  const leafColor = '#C9A35A';
  const sizeClass =
    size === 'lg' ? 'text-4xl tracking-[0.16em]' : size === 'sm' ? 'text-xl tracking-[0.14em]' : 'text-2xl tracking-[0.15em]';
  const iconSize = size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <span className={`inline-flex items-center gap-2 font-display font-semibold select-none ${sizeClass} ${textColor}`}>
      <svg
        className={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M16 4C16 4 8.5 10.2 8.5 17.5C8.5 22.3 11.8 25.8 16 27.5C20.2 25.8 23.5 22.3 23.5 17.5C23.5 10.2 16 4 16 4Z"
          stroke={leafColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16 9V28"
          stroke={leafColor}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M16 15.5L11.8 12.6M16 19.5L20.2 16.6"
          stroke={leafColor}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
      <span>HAYYE</span>
    </span>
  );
};

export const BotanicalSprig: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M18 102C42 78 66 54 102 18"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M44 76C34 62 34 46 44 36C54 46 54 62 44 76Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M66 54C56 40 58 24 68 16C78 26 78 42 66 54Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M52 68C68 62 84 64 94 74C82 82 66 82 52 68Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M74 46C88 42 102 44 110 52C100 60 86 58 74 46Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);
