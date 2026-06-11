import React from 'react';

interface TabsProps {
  tabs: readonly string[];
  active: string;
  onChange: (tab: string) => void;
}

const Tabs: React.FC<TabsProps> = ({ tabs, active, onChange }) => {
  return (
    <div className="border-b border-garden-100 dark:border-garden-800 mb-6">
      <div className="flex gap-1 sm:gap-2 -mb-px overflow-x-auto scrollbar-thin">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={`tab-button px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors ${active === tab ? 'active text-garden-700 dark:text-garden-300' : 'text-garden-500 hover:text-garden-700 dark:hover:text-garden-400'}`}
          >
            {tab}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Tabs;
