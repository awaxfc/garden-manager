import React, { useState, useEffect } from 'react';
import { X, Image } from 'lucide-react';
import { Plant, PlantType, DEFAULT_PLANT_TYPES, COMMON_LOCATIONS, OTHER_LOCATION_VALUE, normalizeLocation } from '../types';
import ImageSearchModal from './ImageSearchModal';

interface PlantFormProps {
  plant?: Plant | null;
  onClose: () => void;
  onSave: (plantData: Omit<Plant, 'id'> & { id?: string }) => void;
}

const PlantForm: React.FC<PlantFormProps> = ({ plant, onClose, onSave }) => {
  const isEditing = !!plant;

  const [showImageSearch, setShowImageSearch] = useState(false);
  const [searchInitialBotanical, setSearchInitialBotanical] = useState('');
  const [searchInitialCommon, setSearchInitialCommon] = useState('');
  const [searchInitialName, setSearchInitialName] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState(''); // temp for adding manual multiple urls

  const [form, setForm] = useState({
    name: '',
    botanicalName: '',
    commonName: '',
    type: 'Shrub' as PlantType | string,
    group: '',
    deciduousOrEvergreen: '',
    origin: '',
    location: '',
    plantingYear: '',
    plantedDate: new Date().toISOString().split('T')[0],
    notes: '',
    photoUrls: [] as string[],
  });

  useEffect(() => {
    if (plant) {
      const urls = plant.photoUrls && plant.photoUrls.length > 0 
        ? [...plant.photoUrls] 
        : (plant.photoUrl ? [plant.photoUrl] : []);
      setForm({
        name: plant.name,
        botanicalName: plant.botanicalName || '',
        commonName: plant.commonName || '',
        type: plant.type,
        group: plant.group || '',
        deciduousOrEvergreen: plant.deciduousOrEvergreen || '',
        origin: plant.origin || '',
        location: normalizeLocation(plant.location) || '',
        plantingYear: plant.plantingYear ? String(plant.plantingYear) : '',
        plantedDate: plant.plantedDate.split('T')[0],
        notes: plant.notes || '',
        photoUrls: urls,
      });
    }
  }, [plant]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ 
      ...prev, 
      [name]: value 
    }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === OTHER_LOCATION_VALUE) {
      // switch to custom mode; keep existing custom value if present
      setForm(prev => ({
        ...prev,
        location: COMMON_LOCATIONS.includes(prev.location) ? '' : prev.location,
      }));
    } else {
      setForm(prev => ({ ...prev, location: val }));
    }
  };

  const addPhotoUrl = () => {
    const u = newPhotoUrl.trim();
    if (u && !form.photoUrls.includes(u)) {
      setForm(prev => ({ ...prev, photoUrls: [...prev.photoUrls, u] }));
      setNewPhotoUrl('');
    }
  };

  const removePhotoUrl = (index: number) => {
    setForm(prev => ({
      ...prev,
      photoUrls: prev.photoUrls.filter((_, i) => i !== index),
    }));
  };

  const handlePhotoKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPhotoUrl();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const data = {
      id: plant?.id,
      name: form.name.trim(),
      botanicalName: form.botanicalName.trim() || undefined,
      commonName: form.commonName.trim() || undefined,
      type: form.type,
      group: form.group.trim() || undefined,
      deciduousOrEvergreen: form.deciduousOrEvergreen || undefined,
      origin: form.origin.trim() || undefined,
      location: normalizeLocation(form.location) || undefined,
      plantingYear: form.plantingYear ? parseInt(form.plantingYear, 10) || undefined : undefined,
      plantedDate: new Date(form.plantedDate).toISOString(),
      notes: form.notes.trim() || undefined,
      photoUrls: form.photoUrls.length > 0 ? form.photoUrls : undefined,
    };

    onSave(data);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div 
        className="modal bg-white dark:bg-garden-900 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-garden-200 dark:border-garden-800 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-garden-100 dark:border-garden-800">
          <div>
            <div className="font-semibold text-xl">{isEditing ? 'Edit Plant' : 'Add New Plant'}</div>
            <div className="text-xs text-garden-500">All fields optional except name and planted date</div>
          </div>
          <button onClick={onClose} className="p-2 -mr-2 text-garden-400 hover:text-garden-600 dark:hover:text-garden-300 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">PLANT NAME (DISPLAY)</label>
            <input 
              type="text" name="name" value={form.name} onChange={handleChange} required 
              placeholder="Cherry Laurel (or leave to use Common Name)" 
              className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
            />
          </div>

          {/* Botanical + Common Name - professional gardener style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">BOTANICAL NAME (OPTIONAL)</label>
              <input 
                type="text" name="botanicalName" value={form.botanicalName} onChange={handleChange} 
                placeholder="Prunus Laurocerasus" 
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">COMMON NAME (OPTIONAL)</label>
              <input 
                type="text" name="commonName" value={form.commonName} onChange={handleChange} 
                placeholder="Cherry Laurel" 
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">TYPE / CATEGORY</label>
              <select 
                name="type" value={form.type} onChange={handleChange}
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base"
              >
                {DEFAULT_PLANT_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">GROUP (OPTIONAL)</label>
              <input 
                type="text" name="group" value={form.group} onChange={handleChange} 
                placeholder="Shrub, Perennial, Tree" 
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
              />
            </div>
          </div>

          {/* Location / Area - with dropdown + custom other */}
          <div>
            <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">LOCATION / AREA (OPTIONAL)</label>
            <select
              name="location"
              value={COMMON_LOCATIONS.includes(form.location) ? form.location : (form.location ? OTHER_LOCATION_VALUE : '')}
              onChange={handleLocationChange}
              className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base mb-2"
            >
              <option value="">-- Select location --</option>
              {COMMON_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
              <option value={OTHER_LOCATION_VALUE}>{OTHER_LOCATION_VALUE}</option>
            </select>
            {!COMMON_LOCATIONS.includes(form.location) && (
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="Enter custom location (e.g. Front Path)"
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base"
              />
            )}
          </div>

          {/* Advanced garden metadata - clean and optional */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">FOLIAGE (OPTIONAL)</label>
              <select 
                name="deciduousOrEvergreen" value={form.deciduousOrEvergreen} onChange={handleChange}
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base"
              >
                <option value="">-- Select --</option>
                <option value="Evergreen">Evergreen</option>
                <option value="Deciduous">Deciduous</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">ORIGIN / SOURCE (OPTIONAL)</label>
              <input 
                type="text" name="origin" value={form.origin} onChange={handleChange} 
                placeholder="Abernathy & Spencer" 
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">PLANTING YEAR (OPTIONAL)</label>
              <input 
                type="number" name="plantingYear" value={form.plantingYear} onChange={handleChange} min={1900} max={2100} step={1}
                placeholder="2020" 
                className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">PLANTED DATE</label>
            <input 
              type="date" name="plantedDate" value={form.plantedDate} onChange={handleChange} required
              className="w-full bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base" 
            />
          </div>

          <div>
            <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">PHOTOS (OPTIONAL — supports multiple)</label>

            {/* Current photos list with remove */}
            {form.photoUrls.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {form.photoUrls.map((url, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 max-w-[220px] bg-garden-100 dark:bg-garden-800 border border-garden-200 dark:border-garden-700 rounded-2xl px-2 py-1 text-xs">
                    <span className="truncate flex-1" title={url}>{url}</span>
                    <button
                      type="button"
                      onClick={() => removePhotoUrl(idx)}
                      className="text-red-400 hover:text-red-600 font-bold leading-none"
                      title="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input 
                type="url" 
                value={newPhotoUrl} 
                onChange={(e) => setNewPhotoUrl(e.target.value)} 
                onKeyDown={handlePhotoKeyDown}
                placeholder="https://example.com/plant.jpg (press Enter to add)"
                className="flex-1 bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base placeholder:text-garden-400" 
              />
              <button
                type="button"
                onClick={addPhotoUrl}
                disabled={!newPhotoUrl.trim()}
                className="shrink-0 px-3 py-2.5 rounded-2xl border border-garden-300 dark:border-garden-700 hover:bg-garden-100 dark:hover:bg-garden-800 disabled:opacity-50 text-garden-700 dark:text-garden-300 text-sm font-medium transition active:bg-garden-200"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchInitialBotanical(form.botanicalName || '');
                  setSearchInitialCommon(form.commonName || '');
                  setSearchInitialName(form.name || '');
                  setShowImageSearch(true);
                }}
                className="shrink-0 px-4 py-2.5 rounded-2xl border border-garden-300 dark:border-garden-700 hover:bg-garden-100 dark:hover:bg-garden-800 text-garden-700 dark:text-garden-300 text-sm font-medium flex items-center gap-1.5 transition active:bg-garden-200"
                title="Search Pexels and add high-quality photo(s)"
              >
                <Image className="w-4 h-4" /> Find Photo
              </button>
            </div>
            <p className="text-[10px] text-garden-400 mt-1 px-1">Add multiple via URL + Add, or use "Find Photo" (Pexels) repeatedly. First photo is the main one shown in cards. Leave empty for emoji fallback.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold tracking-wider text-garden-600 dark:text-garden-400 mb-1.5">NOTES FOR YOU</label>
            <textarea 
              name="notes" value={form.notes} onChange={handleChange} rows={3} placeholder="Loves afternoon sun. Companion plant with tomatoes."
              className="w-full resize-y min-h-[72px] bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-3xl px-4 py-3 text-sm" 
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-2xl font-medium text-sm border border-garden-200 dark:border-garden-700 hover:bg-garden-50 dark:hover:bg-garden-800 transition">
              Cancel
            </button>
            <button type="submit" className="flex-1 py-3 rounded-2xl font-semibold text-sm bg-garden-700 hover:bg-garden-800 active:bg-black text-white transition">
              {isEditing ? 'Save Changes' : 'Add to Garden'}
            </button>
          </div>
        </form>
      </div>

      {/* Image search modal for auto-suggesting photos */}
      <ImageSearchModal
        isOpen={showImageSearch}
        initialBotanicalName={searchInitialBotanical}
        initialCommonName={searchInitialCommon}
        initialName={searchInitialName}
        onClose={() => setShowImageSearch(false)}
        onSelectPhoto={(url) => {
          setForm((prev) => {
            const current = prev.photoUrls || [];
            if (!current.includes(url)) {
              return { ...prev, photoUrls: [...current, url] };
            }
            return prev;
          });
          setShowImageSearch(false);
        }}
      />
    </div>
  );
};

export default PlantForm;
