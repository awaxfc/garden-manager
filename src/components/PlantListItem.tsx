import React from 'react';
import { Edit2, MapPin, Trash2 } from 'lucide-react';
import { Plant, PLANT_EMOJIS, getPlantShortName } from '../types';
import { formatDateShort, getDaysSince } from '../utils/date';

interface PlantListItemProps {
  plant: Plant;
  compact?: boolean;
  onEdit: (plant: Plant) => void;
  onDelete: (id: string) => void;
  onView: (plant: Plant) => void;
  searchQuery?: string;
}

const PlantListItem: React.FC<PlantListItemProps> = ({ 
  plant, compact = false, onEdit, onDelete, onView, searchQuery 
}) => {
  const emoji = PLANT_EMOJIS[plant.type] || PLANT_EMOJIS['Other'];
  const daysSince = getDaysSince(plant.plantedDate);
  
  const photoUrls = plant.photoUrls && plant.photoUrls.length > 0 ? plant.photoUrls : (plant.photoUrl ? [plant.photoUrl] : []);
  const mainPhoto = photoUrls[0];
  const hasPhoto = !!mainPhoto;
  const [photoError, setPhotoError] = React.useState(false);

  React.useEffect(() => {
    setPhotoError(false);
  }, [mainPhoto]);

  const showPhoto = hasPhoto && !photoError;
  const isCompact = compact;
  const photoCount = photoUrls.length;

  // Local fuzzy highlight helper
  const highlight = (text?: string): React.ReactNode => {
    if (!text) return '';
    const q = searchQuery?.trim();
    if (!q) return text;
    const terms = q.split(/\s+/).filter(Boolean).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (terms.length === 0) return text;
    const regex = new RegExp(`(${terms.join('|')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part)
        ? <mark key={i} className="bg-garden-200 dark:bg-garden-700 text-garden-900 dark:text-garden-100 px-0.5 rounded-sm">{part}</mark>
        : part
    );
  };

  // Shared name block (matches PlantCard / Detail style)
  const NameBlock = (
    <div className="tracking-tight text-garden-900 dark:text-white group-hover:text-garden-700 dark:group-hover:text-garden-200 transition-colors">
      {plant.botanicalName && (
        <div className={`italic font-normal tracking-normal text-garden-600 dark:text-garden-300 leading-tight ${isCompact ? 'text-xs mb-px' : 'text-sm mb-0.5'}`}>
          {highlight(plant.botanicalName)}
        </div>
      )}
      {plant.commonName ? (
        <div className={`font-semibold leading-tight ${isCompact ? 'text-sm' : 'text-base'}`}>
          {highlight(plant.commonName)}
        </div>
      ) : !plant.botanicalName && (
        <div className={`font-semibold leading-tight ${isCompact ? 'text-sm' : 'text-base'}`}>
          {highlight(plant.name)}
        </div>
      )}
    </div>
  );

  if (isCompact) {
    return (
      <div 
        className="group flex items-center gap-3 px-3 py-2 rounded-2xl border border-garden-100 dark:border-garden-800 bg-white dark:bg-garden-900 hover:bg-garden-50 dark:hover:bg-garden-800 active:bg-garden-100 dark:active:bg-garden-950 transition cursor-pointer"
        onClick={() => onView(plant)}
      >
        {/* Small photo / emoji */}
        <div className="relative w-10 h-10 flex-shrink-0 rounded-xl overflow-hidden bg-garden-100 dark:bg-garden-800 ring-1 ring-garden-200 dark:ring-garden-700">
          {showPhoto ? (
            <img 
              src={mainPhoto} 
              alt={getPlantShortName(plant)}
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setPhotoError(true)}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-2xl">{emoji}</div>
          )}
          {photoCount > 1 && (
            <div className="absolute bottom-0 right-0 px-1 text-[8px] bg-black/70 text-white rounded-tl">+{photoCount-1}</div>
          )}
        </div>

        <div className="min-w-0 flex-1 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {NameBlock}
            <div className="flex items-center gap-2 text-[10px] text-garden-500 dark:text-garden-400 mt-0.5">
              {plant.location && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-2.5 h-2.5" /> {plant.location}
                </span>
              )}
              <span>· {daysSince}d</span>
            </div>
          </div>

          {/* Compact actions */}
          <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => onEdit(plant)} 
              className="p-1.5 rounded-lg hover:bg-garden-200 dark:hover:bg-garden-700 text-garden-500 hover:text-garden-700 dark:text-garden-400 dark:hover:text-garden-200"
              title="Edit"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => onDelete(plant.id)} 
              className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/40 text-red-400 hover:text-red-600"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Standard List (more details)
  return (
    <div 
      className="group flex gap-4 p-3 rounded-3xl border border-garden-100 dark:border-garden-800 bg-white dark:bg-garden-900 hover:bg-garden-50 dark:hover:bg-garden-800 active:bg-garden-100 dark:active:bg-garden-950 transition cursor-pointer"
      onClick={() => onView(plant)}
    >
      {/* Larger photo / emoji */}
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-2xl overflow-hidden bg-garden-100 dark:bg-garden-800 ring-1 ring-garden-200 dark:ring-garden-700">
        {showPhoto ? (
          <img 
            src={mainPhoto} 
            alt={getPlantShortName(plant)}
            className="absolute inset-0 w-full h-full object-cover"
            onError={() => setPhotoError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-4xl">{emoji}</div>
        )}
        {photoCount > 1 && (
          <div className="absolute bottom-0 right-0 px-1.5 py-px text-[9px] bg-black/70 text-white rounded-tl">+{photoCount-1}</div>
        )}
      </div>

      <div className="min-w-0 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {NameBlock}
            <p className="text-garden-500 dark:text-garden-400 text-xs mt-0.5">
              Planted {formatDateShort(plant.plantedDate)} • {daysSince}d ago
            </p>
            {plant.location && (
              <div className="flex items-center gap-1 text-xs text-garden-600 dark:text-garden-400 mt-0.5">
                <MapPin className="w-3 h-3 flex-shrink-0" /> {highlight(plant.location)}
              </div>
            )}
          </div>

          {/* Actions on right */}
          <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition flex-shrink-0" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => onEdit(plant)} 
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-medium hover:bg-garden-100 dark:hover:bg-garden-800 text-garden-600 dark:text-garden-400 active:bg-garden-200 dark:active:bg-garden-700"
            >
              <Edit2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Edit</span>
            </button>
            <button 
              onClick={() => onDelete(plant.id)} 
              className="p-1.5 rounded-xl text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 active:bg-red-100"
              title="Delete plant"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {plant.notes && (
          <p className="text-sm text-garden-600 dark:text-garden-400 line-clamp-2 mt-1.5">
            {highlight(plant.notes)}
          </p>
        )}

        {/* Subtle badges */}
        <div className="mt-auto pt-1 flex items-center gap-1.5">
          <div className="px-2 py-0.5 rounded-full bg-garden-100 dark:bg-garden-800 text-[10px] text-garden-600 dark:text-garden-400">
            {plant.group || plant.type}
          </div>
          {plant.plantingYear && (
            <div className="px-1.5 py-0.5 text-[10px] text-garden-500 dark:text-garden-400">
              {plant.plantingYear}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlantListItem;
