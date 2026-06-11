import React, { useState, useMemo, useRef } from 'react';
import { 
  Plant, getPlantShortName, COMMON_LOCATIONS, DEFAULT_PLANT_TYPES, normalizeLocation 
} from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { 
  generateId 
} from './utils/date';
import { parseGardenCSV } from './utils/csv';
import { toast } from 'sonner';

// Components
import Header from './components/Header';
import Tabs from './components/Tabs';
import PlantCard from './components/PlantCard';
import PlantForm from './components/PlantForm';
import PlantDetail from './components/PlantDetail';
import EmptyState from './components/EmptyState';
import ConfirmDialog from './components/ConfirmDialog';
import PlantListItem from './components/PlantListItem';
import PlantGalleryTile from './components/PlantGalleryTile';

// Icons
import { 
  Leaf, TrendingUp, Plus, Search, Upload, Trash2, 
  Grid3X3, List, LayoutList, Image, Filter, X 
} from 'lucide-react';

const TABS = ['Dashboard', 'My Plants'] as const;
type Tab = typeof TABS[number];

const SAMPLE_PLANTS: Omit<Plant, 'id'>[] = [
  {
    name: "Cherry Laurel",
    botanicalName: "Prunus laurocerasus",
    commonName: "Cherry Laurel",
    type: "Shrub",
    group: "Shrub",
    deciduousOrEvergreen: "Evergreen",
    location: "Front Garden",
    origin: "Abernathy & Spencer",
    plantingYear: 2022,
    plantedDate: new Date(Date.now() - 1000 * 3600 * 24 * 380).toISOString(),
    notes: "Tolerates shade. Great for hedging. Fast growing once established.",
  },
  {
    name: "Blue Glow Globe Thistle",
    botanicalName: "Echinops bannaticus 'Blue Glow'",
    commonName: "Blue Glow Globe Thistle",
    type: "Perennial",
    group: "Perennial",
    deciduousOrEvergreen: "Deciduous",
    location: "Back Garden",
    origin: "Stadler",
    plantingYear: 2023,
    plantedDate: new Date(Date.now() - 1000 * 3600 * 24 * 190).toISOString(),
    notes: "Bees love the globe flowers. Drought tolerant. Cut back after bloom.",
  },
  {
    name: "Serviceberry",
    botanicalName: "Amelanchier canadensis",
    commonName: "Serviceberry",
    type: "Tree",
    group: "Tree",
    deciduousOrEvergreen: "Deciduous",
    location: "Patio - Back",
    origin: "Mom",
    plantingYear: 2021,
    plantedDate: new Date(Date.now() - 1000 * 3600 * 24 * 720).toISOString(),
    notes: "Beautiful spring flowers and fall color. Edible berries for birds.",
  }
];

function App() {
  // Persisted state
  const [plants, setPlants] = useLocalStorage<Plant[]>('verdant-plants', []);
  const [darkMode, setDarkMode] = useLocalStorage<boolean>('verdant-dark', 
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  );

  // UI state
  const [activeTab, setActiveTab] = useState<Tab>('My Plants');
  const [searchQuery, setSearchQuery] = useState('');

  // CSV import
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset confirmation
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Pexels API key for plant photo search (saved to localStorage for persistence)
  const [pexelsKey, setPexelsKey] = useState(() => localStorage.getItem('pexels-api-key') || '');

  // View mode for My Plants (persisted)
  type PlantViewMode = 'grid' | 'compact' | 'list' | 'gallery';
  const [plantViewMode, setPlantViewMode] = useLocalStorage<PlantViewMode>('verdant-plant-view', 'grid');

  // Sort preference for My Plants (persisted)
  type SortOption = 
    | 'name-az' 
    | 'botanical-az' 
    | 'planting-newest' 
    | 'planting-oldest' 
    | 'group-az' 
    | 'location-az' 
    | 'origin-az' 
    | 'type-az';
  const [plantSort, setPlantSort] = useLocalStorage<SortOption>('verdant-plant-sort', 'name-az');

  // Advanced filters (multi + quick) - persisted for professional DB feel
  type PlantFilters = {
    locations: string[];
    groups: string[];
    origins: string[];
    foliage: 'evergreen' | 'deciduous' | null;
  };
  const [plantFilters, setPlantFilters] = useLocalStorage<PlantFilters>('verdant-plant-filters', {
    locations: [],
    groups: [],
    origins: [],
    foliage: null,
  });

  // Sidebar visibility (local state for clean main view)
  const [showFilterPanel, setShowFilterPanel] = useState(true);

  // Active filter count for badge
  const activeFilterCount = 
    plantFilters.locations.length + 
    plantFilters.groups.length + 
    plantFilters.origins.length + 
    (plantFilters.foliage ? 1 : 0);

  const updatePexelsKey = (key: string) => {
    setPexelsKey(key);
    if (key.trim()) {
      localStorage.setItem('pexels-api-key', key.trim());
    } else {
      localStorage.removeItem('pexels-api-key');
    }
  };

  // Modals
  const [showPlantForm, setShowPlantForm] = useState(false);
  const [editingPlant, setEditingPlant] = useState<Plant | null>(null);
  const [viewingPlant, setViewingPlant] = useState<Plant | null>(null);

  // Apply dark mode
  React.useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Seed sample data on first visit
  React.useEffect(() => {
    if (plants.length === 0) {
      const seeded: Plant[] = SAMPLE_PLANTS.map((p) => ({
        ...p,
        id: generateId(),
      }));
      setPlants(seeded);
      toast.success('Welcome! We added a few starter plants for you 🌱');
    }
  }, []); // run once

  // Migration: backfill names/plantingYear for older data + strip any removed fields (grid, harvest, tasks, watering)
  const migratedRef = React.useRef(false);
  React.useEffect(() => {
    if (migratedRef.current || !plants || plants.length === 0) return;

    const needsMigration = plants.some((p: any) =>
      (p.name && !p.commonName && !p.botanicalName) ||
      (p.plantingYear == null && p.plantedDate) ||
      p.position !== undefined ||
      p.expectedHarvestDate !== undefined ||
      p.wateringFrequency !== undefined ||
      p.lastWatered !== undefined ||
      p.needsWater !== undefined ||
      (p.photoUrl && !p.photoUrls) ||
      (p.location && normalizeLocation(p.location) !== p.location)
    );

    if (needsMigration) {
      const updated = plants.map((p: any) => {
        let u = { ...p };
        if (p.name && !p.commonName && !p.botanicalName) {
          const s = String(p.name);
          const m = s.match(/^(.+?)\s*\((.+?)\)$/);
          if (m) {
            u.botanicalName = m[1].trim();
            u.commonName = m[2].trim();
            u.name = u.commonName || s;
          } else {
            u.commonName = s;
          }
        }
        if ((u.plantingYear == null || u.plantingYear === '') && p.plantedDate) {
          try {
            const y = new Date(p.plantedDate).getFullYear();
            if (y >= 1900 && y <= 2100) u.plantingYear = y;
          } catch {}
        }
        // Strip all removed fields from prior versions (garden grid, harvest, tasks, watering)
        delete u.position;
        delete u.expectedHarvestDate;
        delete u.wateringFrequency;
        delete u.lastWatered;
        delete u.needsWater;
        delete u.tasks;
        // Migrate legacy single photoUrl -> photoUrls array
        if (u.photoUrl && !u.photoUrls) {
          u.photoUrls = [u.photoUrl];
          delete u.photoUrl;
        }
        // Normalize location to merge duplicates like "Front- Garden" / "Front Garden"
        if (u.location) {
          u.location = normalizeLocation(u.location);
        }
        return u;
      });
      setPlants(updated);
      migratedRef.current = true;
    }
  }, [plants]);

  // Sync dark class on load
  React.useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
  }, []);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  // --- Plant CRUD ---
  const addOrUpdatePlant = (plantData: Omit<Plant, 'id'> & { id?: string }) => {
    if (plantData.id) {
      // Update
      setPlants(prev => prev.map(p => 
        p.id === plantData.id 
          ? { ...p, ...plantData, id: plantData.id } as Plant 
          : p
      ));
      toast.success('Plant updated');
    } else {
      // Create new
      const newPlant: Plant = {
        ...plantData,
        id: generateId(),
      };
      setPlants(prev => [...prev, newPlant]);

      toast.success(`${getPlantShortName(newPlant)} added to your garden!`);
    }
  };

  const deletePlant = (id: string) => {
    const plant = plants.find(p => p.id === id);
    setPlants(prev => prev.filter(p => p.id !== id));
    if (viewingPlant?.id === id) setViewingPlant(null);
    toast(`Deleted ${plant ? getPlantShortName(plant) : 'plant'}`, { description: 'Plant removed from your garden.' });
  };

  // --- CSV Import ---
  const importPlantsFromFile = async (file: File) => {
    try {
      const text = await file.text();
      const { validPlants, skipped, warnings } = parseGardenCSV(text);

      if (validPlants.length === 0) {
        const firstWarning = warnings[0] || 'No recognizable plant rows. Make sure the CSV has a header row with columns like "name", "botanicalName", "commonName", "type", "group", "deciduousOrEvergreen", "plantingYear", "origin", "location", "photoUrl/photoUrls (comma sep)", "notes".';
        toast.error('No plants imported', { description: firstWarning });
        return;
      }

      const newPlants: Plant[] = [];

      validPlants.forEach((p) => {
        const plant: Plant = {
          ...p,
          id: generateId(),
        };
        newPlants.push(plant);
      });

      // Append to existing data
      setPlants((prev) => [...prev, ...newPlants]);

      const count = newPlants.length;
      const successMsg = `Imported ${count} plant${count === 1 ? '' : 's'}`;
      toast.success(successMsg, {
        description: `${count} imported, ${skipped} skipped` +
          (warnings.length > 0 ? ` • ${warnings[0]}` : skipped > 0 ? ' (junk/empty/misaligned rows ignored)' : ''),
      });

      // Switch to My Plants view so the user immediately sees the imported plants
      if (activeTab !== 'My Plants') {
        setActiveTab('My Plants');
      }
    } catch (err) {
      console.error('CSV import error:', err);
      toast.error('Import failed', {
        description: 'Could not read the CSV file. Make sure it is a valid .csv file.',
      });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importPlantsFromFile(file);
    }
    // Reset so the user can select the same file again if needed
    e.target.value = '';
  };

  const openImportCSV = () => {
    fileInputRef.current?.click();
  };

  // --- Reset All Data ---
  const resetAllData = () => {
    // Clear only plant data (keep dark mode preference)
    localStorage.removeItem('verdant-plants');
    // Reload to re-initialize state (will trigger sample data seed if needed)
    window.location.reload();
  };

  const openResetConfirm = () => {
    setShowResetConfirm(true);
  };

  // --- Derived data ---
  const filteredPlants = useMemo(() => {
    let result = [...plants];

    // Search - powerful fuzzy/partial across many fields (instant even for 300+ plants)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const terms = q.split(/\s+/).filter(Boolean);
      if (terms.length > 0) {
        result = result.filter(p => {
          const haystack = [
            p.name,
            p.botanicalName,
            p.commonName,
            p.notes,
            p.location,
            p.group,
            p.origin,
            p.type
          ].filter(Boolean).join(' ').toLowerCase();
          return terms.every(term => haystack.includes(term));
        });
      }
    }

    // Advanced multi-filters + quick foliage (applied together with sort)
    if (plantFilters.locations.length > 0) {
      result = result.filter(p => p.location && plantFilters.locations.includes(p.location));
    }
    if (plantFilters.groups.length > 0) {
      result = result.filter(p =>
        (p.group && plantFilters.groups.includes(p.group)) ||
        plantFilters.groups.includes(p.type as string)
      );
    }
    if (plantFilters.origins.length > 0) {
      result = result.filter(p => p.origin && plantFilters.origins.includes(p.origin));
    }
    if (plantFilters.foliage) {
      const target = plantFilters.foliage === 'evergreen' ? 'Evergreen' : 'Deciduous';
      result = result.filter(p => p.deciduousOrEvergreen === target);
    }

    // Sorting (works for all view modes, re-computes instantly)
    result.sort((a, b) => {
      switch (plantSort) {
        case 'name-az':
          return (a.name || '').localeCompare(b.name || '');
        case 'botanical-az': {
          const ba = (a.botanicalName || a.name || '').toLowerCase();
          const bb = (b.botanicalName || b.name || '').toLowerCase();
          return ba.localeCompare(bb);
        }
        case 'planting-newest':
          return new Date(b.plantedDate).getTime() - new Date(a.plantedDate).getTime();
        case 'planting-oldest':
          return new Date(a.plantedDate).getTime() - new Date(b.plantedDate).getTime();
        case 'group-az':
          return (a.group || '').localeCompare(b.group || '');
        case 'location-az':
          return (a.location || '').localeCompare(b.location || '');
        case 'origin-az':
          return (a.origin || '').localeCompare(b.origin || '');
        case 'type-az':
          return (a.type || '').localeCompare(b.type || '');
        default:
          return (a.name || '').localeCompare(b.name || '');
      }
    });

    return result;
  }, [plants, searchQuery, plantFilters, plantSort]);

  // Stats for dashboard (plant-only)
  const stats = useMemo(() => {
    const totalPlants = plants.length;

    return {
      totalPlants,
    };
  }, [plants]);

  // Handlers passed down
  const openAddPlant = () => {
    setEditingPlant(null);
    setShowPlantForm(true);
  };

  const openEditPlant = (plant: Plant) => {
    setEditingPlant(plant);
    setShowPlantForm(true);
    setViewingPlant(null);
  };

  const openViewPlant = (plant: Plant) => {
    setViewingPlant(plant);
  };

  const closePlantForm = () => {
    setShowPlantForm(false);
    setEditingPlant(null);
  };

  const handleSavePlant = (data: any) => {
    addOrUpdatePlant(data);
  };

  // Detail actions
  const handleDetailEdit = () => {
    if (!viewingPlant) return;
    openEditPlant(viewingPlant);
  };

  const handleDetailDelete = () => {
    if (!viewingPlant) return;
    if (confirm(`Delete ${getPlantShortName(viewingPlant)}? This cannot be undone.`)) {
      deletePlant(viewingPlant.id);
    }
  };

  // Unique locations from current plants for filter dropdown (includes customs)
  // Always normalize here too, to guarantee clean unique values in the filter
  const allLocations = useMemo(() => {
    const locs = new Set<string>();
    plants.forEach(p => {
      const norm = normalizeLocation(p.location);
      if (norm) locs.add(norm);
    });
    // include the pre-defined ones too (they are already normalized in types)
    COMMON_LOCATIONS.forEach(l => {
      const norm = normalizeLocation(l);
      if (norm) locs.add(norm);
    });
    return Array.from(locs).sort();
  }, [plants]);

  const allGroups = useMemo(() => {
    const gs = new Set<string>();
    plants.forEach(p => {
      if (p.group) gs.add(p.group);
      if (p.type) gs.add(String(p.type));
    });
    DEFAULT_PLANT_TYPES.forEach(t => gs.add(t));
    return Array.from(gs).sort();
  }, [plants]);

  const allOrigins = useMemo(() => {
    const os = new Set<string>();
    plants.forEach(p => {
      if (p.origin) os.add(p.origin);
    });
    return Array.from(os).sort();
  }, [plants]);

  // Filter helpers (update persisted filters instantly)
  const toggleFilter = (key: 'locations' | 'groups' | 'origins', value: string) => {
    setPlantFilters(prev => {
      const current = prev[key];
      const next = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value];
      return { ...prev, [key]: next };
    });
  };

  const setFoliageFilter = (value: 'evergreen' | 'deciduous' | null) => {
    setPlantFilters(prev => ({
      ...prev,
      foliage: prev.foliage === value ? null : value,
    }));
  };

  const clearAllFilters = () => {
    setPlantFilters({
      locations: [],
      groups: [],
      origins: [],
      foliage: null,
    });
  };

  return (
    <div className="min-h-screen bg-garden-50 dark:bg-[#0a0e09] text-garden-900 dark:text-garden-100">
      <Header 
        darkMode={darkMode} 
        toggleDarkMode={toggleDarkMode} 
        onAddPlant={openAddPlant} 
        onImportCSV={openImportCSV} 
        onResetData={openResetConfirm} 
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-20">
        {/* Hero / friendly header */}
        <div className="mb-8">
          <div className="flex items-end justify-between">
            <div>
              <div className="inline-flex items-center rounded-full bg-garden-100 dark:bg-garden-900 text-garden-600 dark:text-garden-400 px-3 py-1 text-xs font-semibold tracking-widest mb-2">SPRING 2026</div>
              <h2 className="text-4xl sm:text-5xl font-semibold tracking-tighter">Good growing, friend.</h2>
              <p className="mt-1 text-garden-600 dark:text-garden-400">Your garden is happy to see you.</p>
            </div>
            <div className="hidden md:flex items-center gap-2 text-sm text-garden-500">
              <Leaf className="w-4 h-4" /> {plants.length} plants
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs tabs={TABS} active={activeTab} onChange={(t) => setActiveTab(t as Tab)} />

        {/* DASHBOARD */}
        {activeTab === 'Dashboard' && (
          <div className="space-y-8">
            {/* Stats */}
            <div className="grid grid-cols-1 gap-3">
              <div className="stat-card bg-white dark:bg-garden-900 border border-garden-200 dark:border-garden-800 rounded-3xl p-4">
                <div className="text-garden-500 text-xs tracking-widest font-medium">TOTAL PLANTS</div>
                <div className="mt-1 text-4xl font-semibold tabular-nums tracking-tighter">{stats.totalPlants}</div>
                <div className="text-sm text-garden-500 mt-1">in your collection</div>
              </div>
            </div>

            {/* Beginner friendly tip */}
            <div className="rounded-3xl bg-gradient-to-br from-garden-100 to-white dark:from-garden-900 dark:to-garden-950 border border-garden-200 dark:border-garden-800 p-5 text-sm">
              <div className="font-semibold mb-1 flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Beginner tip</div>
              <p className="text-garden-600 dark:text-garden-400">Track your plants easily. Use the Add Plant button to grow your collection. Photos and notes help remember details about each one.</p>
            </div>

            {/* App Settings / Danger zone (in Dashboard as per request) */}
            <div className="pt-6 border-t border-garden-200 dark:border-garden-800">
              <div className="text-xs uppercase tracking-widest font-semibold text-garden-500 mb-2 px-1">App Settings</div>
              <button
                onClick={openResetConfirm}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 active:bg-red-100 text-sm font-medium transition"
              >
                <Trash2 className="w-4 h-4" /> Reset All Data
              </button>
              <p className="text-[10px] text-center text-garden-400 mt-1.5 px-1 leading-snug">Permanently clears all plants from localStorage and reloads the app.</p>

              {/* Pexels API Key input for photo search feature */}
              <div className="mt-4">
                <label className="block text-xs uppercase tracking-widest font-semibold text-garden-500 mb-1 px-1">Pexels API Key (for photo search)</label>
                <input
                  type="text"
                  value={pexelsKey}
                  onChange={(e) => updatePexelsKey(e.target.value)}
                  placeholder="Paste your free Pexels API key"
                  className="w-full px-3 py-2 text-sm rounded-2xl border border-garden-200 dark:border-garden-700 bg-white dark:bg-garden-900 focus:border-garden-400 placeholder:text-garden-400"
                />
                <p className="text-[10px] text-garden-400 mt-1 px-1">
                  Get a free key at <a href="https://www.pexels.com/api/" target="_blank" rel="noopener noreferrer" className="underline hover:text-garden-600">pexels.com/api</a>. Leave blank for demo fallback images.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* MY PLANTS */}
        {activeTab === 'My Plants' && (
          <>
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
              <div className="flex-1 flex gap-2">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 absolute left-4 top-3.5 text-garden-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search plants or notes..."
                    className="w-full bg-white dark:bg-garden-900 pl-11 pr-8 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl py-3 text-sm placeholder:text-garden-400"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-3.5 text-garden-400 hover:text-garden-600 p-0.5 rounded-full hover:bg-garden-100 dark:hover:bg-garden-800 transition"
                      title="Clear search"
                      type="button"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Live results count (shown when searching) */}
                {searchQuery.trim() && (
                  <div className="self-center text-xs text-garden-500 whitespace-nowrap px-1 tabular-nums">
                    {filteredPlants.length} results
                  </div>
                )}

                {/* View switcher - segmented control with icons, persisted in localStorage */}
                <div className="flex items-center rounded-2xl bg-garden-100 dark:bg-garden-800 p-0.5 flex-shrink-0 self-start" role="tablist" aria-label="Plant display view">
                  {([
                    { mode: 'grid' as const, label: 'Grid', icon: <Grid3X3 className="w-3.5 h-3.5" /> },
                    { mode: 'compact' as const, label: 'Compact', icon: <List className="w-3.5 h-3.5" /> },
                    { mode: 'list' as const, label: 'List', icon: <LayoutList className="w-3.5 h-3.5" /> },
                    { mode: 'gallery' as const, label: 'Gallery', icon: <Image className="w-3.5 h-3.5" /> },
                  ] as const).map((opt) => {
                    const isActive = plantViewMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        role="tab"
                        aria-selected={isActive}
                        title={opt.label}
                        onClick={() => setPlantViewMode(opt.mode)}
                        className={`px-2 py-1.5 rounded-[14px] transition-all flex items-center justify-center ${isActive 
                          ? 'bg-white dark:bg-garden-900 text-garden-800 dark:text-garden-100 shadow-sm' 
                          : 'text-garden-500 dark:text-garden-400 hover:text-garden-700 dark:hover:text-garden-200 hover:bg-white/50 dark:hover:bg-garden-700/40'}`}
                      >
                        {opt.icon}
                      </button>
                    );
                  })}
                </div>

                {/* Sort by dropdown - next to view switcher, persisted */}
                <select
                  value={plantSort}
                  onChange={(e) => setPlantSort(e.target.value as SortOption)}
                  className="px-3 py-2 text-sm whitespace-nowrap rounded-2xl border border-garden-200 dark:border-garden-700 bg-white dark:bg-garden-900 text-garden-700 dark:text-garden-300 min-w-[155px] focus:border-garden-400"
                  title="Sort plants"
                >
                  <option value="name-az">Name (A-Z)</option>
                  <option value="botanical-az">Botanical Name (A-Z)</option>
                  <option value="planting-newest">Planting Date (Newest first)</option>
                  <option value="planting-oldest">Planting Date (Oldest first)</option>
                  <option value="group-az">Group (A-Z)</option>
                  <option value="location-az">Location (A-Z)</option>
                  <option value="origin-az">Origin (A-Z)</option>
                  <option value="type-az">Type (A-Z)</option>
                </select>

                {/* Filters toggle button - opens/closes left sidebar panel */}
                <button
                  onClick={() => setShowFilterPanel(!showFilterPanel)}
                  className={`shrink-0 px-3 py-1.5 text-sm rounded-2xl border flex items-center gap-1.5 transition ${showFilterPanel 
                    ? 'bg-garden-100 dark:bg-garden-800 border-garden-300 dark:border-garden-600 text-garden-700 dark:text-garden-200' 
                    : 'border-garden-200 dark:border-garden-700 text-garden-600 dark:text-garden-300 hover:bg-garden-100 dark:hover:bg-garden-800'}`}
                  title={showFilterPanel ? 'Hide filters' : 'Show filters'}
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-px text-[10px] leading-none rounded-full bg-garden-700 text-white tabular-nums font-medium">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>

              <button onClick={openAddPlant} className="shrink-0 inline-flex items-center gap-2 px-5 rounded-2xl bg-garden-700 text-white font-semibold text-sm active:bg-garden-800">
                <Plus className="w-4 h-4" /> New plant
              </button>

              <button
                onClick={openImportCSV}
                className="shrink-0 inline-flex items-center gap-2 px-4 rounded-2xl border border-garden-300 dark:border-garden-700 hover:bg-garden-100 dark:hover:bg-garden-800 text-garden-700 dark:text-garden-300 text-sm font-medium active:bg-garden-200 dark:active:bg-garden-900 transition"
                title="Import plants from a CSV (supports name, botanicalName, commonName, type, group, deciduousOrEvergreen, plantingYear, origin, notes)"
              >
                <Upload className="w-4 h-4" /> Import from CSV
              </button>
            </div>

            {/* Main content: optional left sidebar + plants area */}
            <div className="flex gap-4">
              {/* Elegant collapsible sidebar filter panel */}
              {showFilterPanel && (
                <div className="w-60 flex-shrink-0 bg-white dark:bg-garden-900 border border-garden-200 dark:border-garden-800 rounded-3xl p-4 text-sm shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold text-garden-800 dark:text-garden-200">Filters</div>
                    <button
                      onClick={clearAllFilters}
                      className="text-xs text-red-500 hover:text-red-600 px-2 py-0.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                    >
                      Clear all
                    </button>
                  </div>

                  {/* Location section */}
                  {allLocations.length > 0 && (
                    <details open className="mb-3">
                      <summary className="cursor-pointer text-xs uppercase tracking-widest font-semibold text-garden-500 select-none list-none flex items-center justify-between py-1">
                        Location
                        {plantFilters.locations.length > 0 && (
                          <span className="text-[10px] font-normal text-garden-400">({plantFilters.locations.length})</span>
                        )}
                      </summary>
                      <div className="pl-1 mt-1 max-h-40 overflow-auto space-y-0.5 pr-2 custom-scroll">
                        {allLocations.map((loc) => (
                          <label key={loc} className="flex items-center gap-2 text-sm py-0.5 cursor-pointer rounded hover:bg-garden-50 dark:hover:bg-garden-800 px-1 -mx-1">
                            <input
                              type="checkbox"
                              className="accent-garden-600 w-3.5 h-3.5"
                              checked={plantFilters.locations.includes(loc)}
                              onChange={() => toggleFilter('locations', loc)}
                            />
                            <span className="truncate text-garden-700 dark:text-garden-300">{loc}</span>
                          </label>
                        ))}
                      </div>
                    </details>
                  )}

                  {/* Group / Type section */}
                  {allGroups.length > 0 && (
                    <details open className="mb-3">
                      <summary className="cursor-pointer text-xs uppercase tracking-widest font-semibold text-garden-500 select-none list-none flex items-center justify-between py-1">
                        Group / Type
                        {plantFilters.groups.length > 0 && (
                          <span className="text-[10px] font-normal text-garden-400">({plantFilters.groups.length})</span>
                        )}
                      </summary>
                      <div className="pl-1 mt-1 max-h-40 overflow-auto space-y-0.5 pr-2 custom-scroll">
                        {allGroups.map((g) => (
                          <label key={g} className="flex items-center gap-2 text-sm py-0.5 cursor-pointer rounded hover:bg-garden-50 dark:hover:bg-garden-800 px-1 -mx-1">
                            <input
                              type="checkbox"
                              className="accent-garden-600 w-3.5 h-3.5"
                              checked={plantFilters.groups.includes(g)}
                              onChange={() => toggleFilter('groups', g)}
                            />
                            <span className="truncate text-garden-700 dark:text-garden-300">{g}</span>
                          </label>
                        ))}
                      </div>
                    </details>
                  )}

                  {/* Origin section */}
                  {allOrigins.length > 0 && (
                    <details open className="mb-3">
                      <summary className="cursor-pointer text-xs uppercase tracking-widest font-semibold text-garden-500 select-none list-none flex items-center justify-between py-1">
                        Origin
                        {plantFilters.origins.length > 0 && (
                          <span className="text-[10px] font-normal text-garden-400">({plantFilters.origins.length})</span>
                        )}
                      </summary>
                      <div className="pl-1 mt-1 max-h-40 overflow-auto space-y-0.5 pr-2 custom-scroll">
                        {allOrigins.map((o) => (
                          <label key={o} className="flex items-center gap-2 text-sm py-0.5 cursor-pointer rounded hover:bg-garden-50 dark:hover:bg-garden-800 px-1 -mx-1">
                            <input
                              type="checkbox"
                              className="accent-garden-600 w-3.5 h-3.5"
                              checked={plantFilters.origins.includes(o)}
                              onChange={() => toggleFilter('origins', o)}
                            />
                            <span className="truncate text-garden-700 dark:text-garden-300">{o}</span>
                          </label>
                        ))}
                      </div>
                    </details>
                  )}

                  {/* Foliage section */}
                  <details open>
                    <summary className="cursor-pointer text-xs uppercase tracking-widest font-semibold text-garden-500 select-none list-none flex items-center justify-between py-1">
                      Foliage
                    </summary>
                    <div className="pl-1 mt-1 space-y-1">
                      <label className="flex items-center gap-2 text-sm py-0.5 cursor-pointer rounded hover:bg-garden-50 dark:hover:bg-garden-800 px-1 -mx-1">
                        <input
                          type="checkbox"
                          className="accent-emerald-600 w-3.5 h-3.5"
                          checked={plantFilters.foliage === 'evergreen'}
                          onChange={() => setFoliageFilter('evergreen')}
                        />
                        <span className="text-garden-700 dark:text-garden-300">Evergreen only</span>
                      </label>
                      <label className="flex items-center gap-2 text-sm py-0.5 cursor-pointer rounded hover:bg-garden-50 dark:hover:bg-garden-800 px-1 -mx-1">
                        <input
                          type="checkbox"
                          className="accent-amber-600 w-3.5 h-3.5"
                          checked={plantFilters.foliage === 'deciduous'}
                          onChange={() => setFoliageFilter('deciduous')}
                        />
                        <span className="text-garden-700 dark:text-garden-300">Deciduous only</span>
                      </label>
                    </div>
                  </details>
                </div>
              )}

              {/* Main plants area (all views) */}
              <div className="flex-1 min-w-0">
                {filteredPlants.length > 0 ? (
              <>
                {/* GRID VIEW - original beautiful card layout (default) */}
                {plantViewMode === 'grid' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredPlants.map(plant => (
                      <PlantCard 
                        key={plant.id} 
                        plant={plant} 
                        onEdit={openEditPlant} 
                        onDelete={deletePlant} 
                        onView={openViewPlant}
                        searchQuery={searchQuery}
                      />
                    ))}
                  </div>
                )}

                {/* COMPACT LIST VIEW - space-efficient vertical list */}
                {plantViewMode === 'compact' && (
                  <div className="space-y-1">
                    {filteredPlants.map(plant => (
                      <PlantListItem 
                        key={plant.id} 
                        plant={plant} 
                        compact 
                        onEdit={openEditPlant} 
                        onDelete={deletePlant} 
                        onView={openViewPlant}
                        searchQuery={searchQuery}
                      />
                    ))}
                  </div>
                )}

                {/* LIST VIEW - standard vertical list with more details */}
                {plantViewMode === 'list' && (
                  <div className="space-y-2">
                    {filteredPlants.map(plant => (
                      <PlantListItem 
                        key={plant.id} 
                        plant={plant} 
                        onEdit={openEditPlant} 
                        onDelete={deletePlant} 
                        onView={openViewPlant}
                        searchQuery={searchQuery}
                      />
                    ))}
                  </div>
                )}

                {/* GALLERY VIEW - large photo-focused grid, minimal text */}
                {plantViewMode === 'gallery' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-3">
                    {filteredPlants.map(plant => (
                      <PlantGalleryTile 
                        key={plant.id} 
                        plant={plant} 
                        onEdit={openEditPlant} 
                        onDelete={deletePlant} 
                        onView={openViewPlant}
                        searchQuery={searchQuery}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <EmptyState 
                title="No plants found" 
                description={searchQuery ? "Try a different search term." : "Start by adding your first plant!"} 
                action={<button onClick={openAddPlant} className="mt-2 px-5 py-2 bg-garden-700 text-white rounded-2xl text-sm font-medium">Add your first plant</button>}
              />
            )}
              </div> {/* close flex-1 min-w-0 */}
            </div> {/* close sidebar + main flex */}
          </>
        )}
      </div>

      {/* Floating action (mobile) */}
      <button 
        onClick={openAddPlant}
        className="fixed bottom-6 right-6 sm:hidden flex items-center justify-center w-14 h-14 rounded-full shadow-lg bg-garden-700 active:bg-garden-800 text-white"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Hidden file input for CSV import (triggered by header + plants view buttons) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv,application/vnd.ms-excel"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Modals */}
      {showPlantForm && (
        <PlantForm 
          plant={editingPlant} 
          onClose={closePlantForm} 
          onSave={handleSavePlant} 
        />
      )}

      {viewingPlant && (
        <PlantDetail 
          plant={viewingPlant} 
          onClose={() => setViewingPlant(null)} 
          onEdit={handleDetailEdit} 
          onDelete={handleDetailDelete} 
        />
      )}

      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Reset All Data?"
        message="This will permanently delete all your plants from localStorage and reload the app. This action cannot be undone."
        confirmText="Yes, Reset Everything"
        cancelText="Cancel"
        variant="danger"
        onConfirm={() => {
          setShowResetConfirm(false);
          resetAllData();
        }}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
}

export default App;
