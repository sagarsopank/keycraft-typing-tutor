import React from 'react';

interface RouteAnnouncerProps {
  message: string;
}

/**
 * Screen-reader live region to announce SPA route navigations.
 */
export const RouteAnnouncer: React.FC<RouteAnnouncerProps> = ({ message }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
      data-testid="route-announcer"
    >
      {message}
    </div>
  );
};
