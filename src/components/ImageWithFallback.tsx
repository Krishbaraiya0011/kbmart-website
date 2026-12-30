import { useState } from 'react';
import { Package } from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: 'lazy' | 'eager';
}

export function ImageWithFallback({
  src,
  alt,
  className = 'h-full w-full object-cover',
  containerClassName = 'h-full w-full',
  loading = 'lazy',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${containerClassName} flex flex-col items-center justify-center bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] dark:text-[#94A3B8] select-none`}
        aria-label={alt}
      >
        <Package className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={`${containerClassName} overflow-hidden bg-[#F8FAFC] dark:bg-[#0F172A]`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
}
