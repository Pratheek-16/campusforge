import React from 'react';

export const BrandMark = ({ subtitle = 'Academic Workspace', badge = null, size = 'md' }) => {
  const boxSize = size === 'lg' ? 'w-8 h-8' : 'w-7 h-7';
  const iconSize = size === 'lg' ? 18 : 16;

  return (
    <div className="flex items-center justify-between gap-2 w-full">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className={`${boxSize} rounded bg-light-primary flex items-center justify-center shrink-0`}>
          <svg width={iconSize} height={iconSize} viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M3 4.5C3 3.67157 3.67157 3 4.5 3H11.5C12.3284 3 13 3.67157 13 4.5V6H9.5C7.567 6 6 7.567 6 9.5V13H4.5C3.67157 13 3 12.3284 3 11.5V4.5Z"
              fill="#FFFFFF"
            />
            <rect x="8.5" y="8.5" width="4.5" height="4.5" rx="1" fill="#FFB59D" />
          </svg>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-title text-title-md text-light-on-surface tracking-tight leading-none truncate">
            CampusForge
          </span>
          {subtitle && (
            <span className="font-label text-label-md text-light-on-surface-variant mt-0.5 truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>
      {badge && (
        <span className="font-mono text-mono-sm text-light-on-surface-variant bg-light-surface-container px-1.5 py-0.5 rounded-sm shrink-0">
          {badge}
        </span>
      )}
    </div>
  );
};
