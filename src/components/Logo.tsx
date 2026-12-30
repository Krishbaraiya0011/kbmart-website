interface LogoProps {
  variant?: 'dark' | 'light' | 'auto';
  size?: 'sm' | 'md';
}

export function Logo({ variant = 'auto', size = 'md' }: LogoProps) {
  const markSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  if (variant === 'light') {
    return (
      <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${markSize} shrink-0`} aria-hidden="true">
          <rect width="40" height="40" rx="8" fill="#FFFFFF" />
          <rect x="26" y="8" width="6" height="6" rx="1.5" fill="#2563EB" />
          <path d="M10 11H13.8V19.1L20.4 11H25L18.2 19.3L25.4 29H20.6L15.4 21.7L13.8 23.6V29H10V11Z" fill="#0A0A0B" />
          <path d="M27.5 18H31V29H27.5V18Z" fill="#0A0A0B" />
        </svg>
        <span className={`font-display font-bold tracking-tight ${textSize} text-white`}>
          KB <span className="text-[#60A5FA]">MART</span>
        </span>
      </span>
    );
  }

  if (variant === 'dark') {
    return (
      <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${markSize} shrink-0`} aria-hidden="true">
          <rect width="40" height="40" rx="8" fill="#0A0A0B" />
          <rect x="26" y="8" width="6" height="6" rx="1.5" fill="#1D4ED8" />
          <path d="M10 11H13.8V19.1L20.4 11H25L18.2 19.3L25.4 29H20.6L15.4 21.7L13.8 23.6V29H10V11Z" fill="#FFFFFF" />
          <path d="M27.5 18H31V29H27.5V18Z" fill="#FFFFFF" />
        </svg>
        <span className={`font-display font-bold tracking-tight ${textSize} text-[#0A0A0B]`}>
          KB <span className="text-[#1D4ED8]">MART</span>
        </span>
      </span>
    );
  }

  // auto variant adapts cleanly between light & dark mode
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${markSize} shrink-0`} aria-hidden="true">
        <rect width="40" height="40" rx="8" className="fill-[#0A0A0B] dark:fill-white" />
        <rect x="26" y="8" width="6" height="6" rx="1.5" fill="#2563EB" />
        <path d="M10 11H13.8V19.1L20.4 11H25L18.2 19.3L25.4 29H20.6L15.4 21.7L13.8 23.6V29H10V11Z" className="fill-white dark:fill-[#0A0A0B]" />
        <path d="M27.5 18H31V29H27.5V18Z" className="fill-white dark:fill-[#0A0A0B]" />
      </svg>
      <span className={`font-display font-bold tracking-tight ${textSize} text-[#0A0A0B] dark:text-white`}>
        KB <span className="text-[#1D4ED8] dark:text-[#60A5FA]">MART</span>
      </span>
    </span>
  );
}
