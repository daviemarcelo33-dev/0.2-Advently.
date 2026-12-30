import React, {useState} from 'react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({src, alt, className = '', fallbackLabel}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#061533] via-[#0c2757] to-[#1e3a8a] text-white/90 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <img src="/pwa-192x192.png" alt="" className="h-10 w-10 rounded-xl opacity-90 mb-2" />
        <span className="text-xs font-medium leading-snug max-w-[180px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
