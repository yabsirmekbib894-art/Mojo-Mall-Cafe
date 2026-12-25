import React, { useState } from 'react';

interface BrandMarkProps {
  name: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  name,
  logoUrl,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const iconSize = size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7';
  const textSize =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
        ? 'text-2xl sm:text-3xl'
        : 'text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {logoUrl && !imgFailed ? (
        <img
          src={logoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${iconSize} rounded-md object-cover border border-[#C99B4E]/30 shrink-0`}
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className={`${iconSize} shrink-0 text-[#C99B4E]`}
        >
          <rect x="2" y="2" width="32" height="32" rx="8" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.65" />
          <path
            d="M11 23V14.5L18 20L25 14.5V23"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="11.5" r="1.4" fill="currentColor" />
        </svg>
      )}
      <span className={`font-display font-semibold tracking-tight text-[#F5EFE6] ${textSize}`}>
        {name}
      </span>
    </span>
  );
};
