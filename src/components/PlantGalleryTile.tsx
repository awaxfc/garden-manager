import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { Plant, PLANT_EMOJIS, getPlantShortName } from '../types';

interface PlantGalleryTileProps {
  plant: Plant;
  onEdit: (plant: Plant) => void;
  onDelete: (id: string) => void;
  onView: (plant: Plant) => void;
  searchQuery?: string;
}

const PlantGalleryTile: React.FC<PlantGalleryTileProps> = ({ 
  plant, onEdit, onDelete, onView, searchQuery 
}) => {
  const emoji = PLANT_EMOJIS[plant.type] || PLANT_EMOJIS['Other'];
  const photoUrls = plant.photoUrls && plant.photoUrls.length > 0 ? plant.photoUrls : (plant.photoUrl ? [plant.photoUrl] : []);
  const mainPhoto = photoUrls[0];
  const hasPhoto = !!mainPhoto;
  const [photoError, setPhotoError] = React.useState(false);

  React.useEffect(() => {
    setPhotoError(false);
  }, [mainPhoto]);

  const showPhoto = hasPhoto && !photoError;
  const displayName = plant.commonName || plant.botanicalName || plant.name;
  const subtitle = plant.botanicalName && plant.commonName ? plant.botanicalName : plant.location || '';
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

  return (
    <div 
      className="group relative aspect-[4/3] sm:aspect-square rounded-3xl overflow-hidden border border-garden-100 dark:border-garden-800 bg-garden-100 dark:bg-garden-800 cursor-pointer shadow-sm hover:shadow-md transition-all active:scale-[0.985]"
      onClick={() => onView(plant)}
    >
      {/* Large photo or emoji background */}
      {showPhoto ? (
        <img 
          src={mainPhoto} 
          alt={getPlantShortName(plant)}
          className="absolute inset-0 w-full h-full object-cover transition-transform group-hover:scale-[1.03]"
          loading="lazy"
          onError={() => setPhotoError(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-garden-200 to-garden-100 dark:from-garden-700 dark:to-garden-800">
          <span className="text-7xl opacity-80 drop-shadow">{emoji}</span>
        </div>
      )}

      {/* Dark gradient overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/5 to-black/60" />

      {/* Top right action buttons (appear on hover) */}
      <div 
        className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition z-10"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={() => onEdit(plant)}
          className="p-1.5 rounded-xl bg-white/90 dark:bg-garden-900/90 text-garden-700 dark:text-garden-200 hover:bg-white dark:hover:bg-garden-900 backdrop-blur shadow-sm"
          title="Edit plant"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDelete(plant.id)}
          className="p-1.5 rounded-xl bg-white/90 dark:bg-garden-900/90 text-red-500 hover:bg-red-100 dark:hover:bg-red-950/70 backdrop-blur shadow-sm"
          title="Delete plant"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Minimal text overlay at bottom */}
      <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
        <div className="font-semibold text-sm leading-tight drop-shadow line-clamp-2 flex items-center gap-1">
          {highlight(displayName)}
          {photoCount > 1 && <span className="text-[10px] opacity-75">+{photoCount-1}</span>}
        </div>
        {subtitle && (
          <div className="text-[10px] text-white/80 mt-0.5 drop-shadow line-clamp-1">
            {highlight(subtitle)}
          </div>
        )}
      </div>

      {/* Subtle group badge top left */}
      {(plant.group || plant.type) && (
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/85 dark:bg-garden-900/85 text-[9px] font-medium text-garden-700 dark:text-garden-200 shadow-sm backdrop-blur">
          {plant.group || plant.type}
        </div>
      )}
    </div>
  );
};

export default PlantGalleryTile;
