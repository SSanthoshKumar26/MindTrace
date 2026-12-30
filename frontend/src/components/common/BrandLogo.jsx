import { cn } from '@/utils/helpers';

export function BrandLogo({ variant = 'light', size = 'md', showTag = false, className }) {
  const isLight = variant === 'light';
  const markSize = size === 'sm' ? 28 : size === 'lg' ? 36 : 31;
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="10"
          fill={isLight ? '#151D25' : '#F1F1EC'}
        />
        <path
          d="M8.5 23.5L13.5 15L19 19.5L27 10.5"
          stroke={isLight ? '#F1F1EC' : '#151D25'}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="19" cy="19.5" r="2.8" fill="#426FCA" />
        <circle cx="27" cy="10.5" r="2.1" fill="#71AEB6" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-sans font-bold tracking-[-0.03em]',
            size === 'sm' ? 'text-[15.5px]' : size === 'lg' ? 'text-[20px]' : 'text-[17px]',
            isLight ? 'text-charcoal' : 'text-ash'
          )}
        >
          Mind<span className="font-serif italic font-medium text-signal">Trace</span>
        </span>
        {showTag && (
          <span
            className={cn(
              'font-sans text-[9.5px] font-medium mt-0.5 tracking-[0.02em]',
              isLight ? 'text-charcoal/55' : 'text-ash/60'
            )}
          >
            Study Intelligence
          </span>
        )}
      </span>
    </span>
  );
}
