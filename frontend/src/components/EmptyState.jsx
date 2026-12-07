import React from 'react';
import { FolderOpen } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = FolderOpen,
  title = 'No items found',
  description = 'There are no entries available to display at this time.',
  actionLabel,
  actionText,
  onAction,
}) => {
  const ctaLabel = actionLabel || actionText;

  return (
    <div className="bg-light-surface border border-light-outline-variant rounded-md p-10 text-center flex flex-col items-center justify-center gap-3 my-2">
      <div className="w-11 h-11 rounded bg-light-surface-container flex items-center justify-center text-light-on-surface-variant">
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="font-title text-title-lg text-light-on-surface">{title}</h3>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">{description}</p>
      </div>
      {ctaLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-on-primary-container active:scale-[0.98] font-label text-label-lg transition-all duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo"
        >
          {ctaLabel}
        </button>
      )}
    </div>
  );
};
