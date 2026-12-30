import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({size = 'md', showWordmark = true}) => {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none">
      <img
        src="/pwa-192x192.png"
        alt="ADVENTLY Spirit in Motion"
        className={`${dim} rounded-xl object-cover shrink-0 shadow-sm`}
      />
      {showWordmark && (
        <span className="font-display font-bold tracking-tight text-lg leading-none">
          ADVENTLY
        </span>
      )}
    </span>
  );
};
