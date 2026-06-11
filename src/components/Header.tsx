import React from 'react';
import { Leaf, Sun, Moon, Plus, Upload, Trash2 } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
  onAddPlant: () => void;
  onImportCSV: () => void;
  onResetData: () => void;
}

const Header: React.FC<HeaderProps> = ({ darkMode, toggleDarkMode, onAddPlant, onImportCSV, onResetData }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-garden-100 dark:border-garden-800 bg-white/95 dark:bg-garden-950/95 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-garden-600 to-garden-700 shadow-inner">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tighter text-garden-900 dark:text-white">Verdant</h1>
            <p className="text-[10px] text-garden-500 -mt-1.5 font-medium tracking-[1px]">GARDEN MANAGER</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onAddPlant}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-garden-600 hover:bg-garden-700 active:bg-garden-800 text-white text-sm font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Plant</span>
          </button>

          <button
            onClick={onImportCSV}
            className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-garden-300 dark:border-garden-700 hover:bg-garden-100 dark:hover:bg-garden-800 text-garden-700 dark:text-garden-300 text-sm font-medium transition-colors active:bg-garden-200 dark:active:bg-garden-900"
            title="Import plants from CSV file (supports name, botanicalName, commonName, type, group, deciduousOrEvergreen, plantingYear, origin, notes)"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Import from CSV</span>
          </button>

          <button
            onClick={onResetData}
            className="p-2 rounded-2xl text-red-500/70 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 active:bg-red-100 transition-colors"
            title="Reset all plants (with confirmation)"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            onClick={toggleDarkMode}
            className="p-2.5 rounded-2xl hover:bg-garden-100 dark:hover:bg-garden-900 text-garden-600 dark:text-garden-400 transition-colors"
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
