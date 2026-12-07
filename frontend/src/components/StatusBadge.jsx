import React from 'react';

export const StatusBadge = ({ status }) => {
  const norm = (status || '').toLowerCase();

  switch (norm) {
    case 'upcoming':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
          Upcoming
        </span>
      );
    case 'ongoing':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-label text-label-md bg-light-tertiary-container text-light-on-tertiary-container whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-light-tertiary" aria-hidden="true" />
          Ongoing
        </span>
      );
    case 'expired':
    case 'registration_closed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-label text-label-md bg-light-surface-container text-light-on-surface-variant whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-light-outline" aria-hidden="true" />
          Expired
        </span>
      );
    case 'invalid_deadline':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-label text-label-md bg-warning-container text-on-warning-container whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
          Deadline not specified
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-label text-label-md bg-light-secondary-container text-light-on-secondary-container whitespace-nowrap shrink-0">
          Completed
        </span>
      );
    case 'closed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm font-label text-label-md bg-light-error-container text-light-on-error-container whitespace-nowrap shrink-0">
          Closed
        </span>
      );
    // Application statuses
    case 'submitted':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-tertiary-container text-light-on-tertiary-container whitespace-nowrap shrink-0">
          Submitted
        </span>
      );
    case 'under_review':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-warning-container text-on-warning-container whitespace-nowrap shrink-0">
          Under review
        </span>
      );
    case 'shortlisted':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-primary-container text-light-on-primary-container whitespace-nowrap shrink-0">
          Shortlisted
        </span>
      );
    case 'accepted':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container whitespace-nowrap shrink-0">
          Accepted
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-error-container text-light-on-error-container whitespace-nowrap shrink-0">
          Not selected
        </span>
      );
    // Task statuses
    case 'todo':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-surface-container text-light-on-surface-variant whitespace-nowrap shrink-0">
          To do
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-primary-container text-light-on-primary-container whitespace-nowrap shrink-0">
          In progress
        </span>
      );
    case 'blocked':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-error-container text-light-on-error-container whitespace-nowrap shrink-0">
          Blocked
        </span>
      );
    case 'done':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-success-container text-on-success-container whitespace-nowrap shrink-0">
          Done
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-label text-label-md bg-light-surface-container text-light-on-surface-variant capitalize whitespace-nowrap shrink-0">
          {(status || '').replace('_', ' ')}
        </span>
      );
  }
};
