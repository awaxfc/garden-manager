import React, { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center text-center py-12 px-6">
    <div className="empty-illustration mb-4 text-5xl">{icon || '🌿'}</div>
    <div className="font-semibold text-xl text-garden-800 dark:text-garden-200 mb-1">{title}</div>
    <p className="max-w-xs text-garden-500 mb-5 text-sm leading-relaxed">{description}</p>
    {action}
  </div>
);

export default EmptyState;
