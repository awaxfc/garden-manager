import React from 'react';
import { Edit2, MapPin, Trash2 } from 'lucide-react';
import { Plant, PLANT_EMOJIS, getPlantShortName } from '../types';
import { formatDateShort, getDaysSince } from '../utils/date';

interface PlantCardProps {
  plant: Plant;
  onEdit: (plant: Plant) => void;
  onDelete: (id: string) => void;
  onView: (plant: Plant) => void;
  searchQuery?: string;
}

const PlantCard: React.FC<PlantCardProps> = ({ 
  plant, onEdit, onDelete, onView, searchQuery 
}) => {
  const emoji = PLANT_EMOJIS[plant.type] || PLANT_EMOJIS['Other'];
  const daysSince = getDaysSince(plant.plantedDate);
  
  const photoUrls = plant.photoUrls && plant.photoUrls.length > 0 ? plant.photoUrls : (plant.photoUrl ? [plant.photoUrl] : []);
  const mainPhoto = photoUrls[0];
  const hasPhoto = !!mainPhoto;
  const [photoError, setPhotoError] = React.useState(false);

  // Reset error if main photo changes
  React.useEffect(() => {
    setPhotoError(false);
  }, [mainPhoto]);

  const showPhoto = hasPhoto && !photoError;
  const photoCount = photoUrls.length;

  // Local fuzzy highlight helper (used only when searchQuery provided)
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
    <div className="garden-card group bg-white dark:bg-garden-900 border border-garden-100 dark:border-garden-800 rounded-3xl overflow-hidden flex flex-col shadow-sm">
      {/* Photo / Emoji header - large, elegant with good aspect ratio */}
      <div 
        onClick={() => onView(plant)}
        className="relative h-48 bg-garden-100 dark:bg-garden-950 cursor-pointer overflow-hidden rounded-t-3xl group-hover:scale-[1.01] transition-transform"
      >
        {showPhoto ? (
          <img 
            src={mainPhoto} 
            alt={getPlantShortName(plant)}
            className="absolute inset-0 w-full h-full object-cover"
            onError={() => setPhotoError(true)}
          />
        ) : null}
        
        <div className={`absolute inset-0 flex items-center justify-center ${showPhoto ? 'bg-gradient-to-b from-black/10 via-transparent to-black/40' : ''}`}>
          {!showPhoto && <span className="text-7xl drop-shadow-sm">{emoji}</span>}
        </div>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex gap-1.5">
          <div className="px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-garden-950/90 text-[10px] font-semibold tracking-wide text-garden-700 dark:text-garden-300 shadow-sm backdrop-blur">
            {plant.group || plant.type}
          </div>
          {plant.group && plant.group !== plant.type && (
            <div className="px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-garden-950/90 text-[10px] font-medium tracking-wide text-garden-600 dark:text-garden-400 shadow-sm backdrop-blur">
              {plant.type}
            </div>
          )}
        </div>

        {/* Multi-photo indicator (small carousel hint) */}
        {photoCount > 1 && (
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-medium backdrop-blur flex items-center gap-1">
            📷 {photoCount}
          </div>
        )}

      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div onClick={() => onView(plant)} className="cursor-pointer">
          <div className="tracking-tight text-garden-900 dark:text-white group-hover:text-garden-700 dark:group-hover:text-garden-200 transition-colors">
            {plant.botanicalName && (
              <div className="italic font-normal text-sm tracking-normal text-garden-600 dark:text-garden-300 leading-tight mb-0.5">
                {highlight(plant.botanicalName)}
              </div>
            )}
            {plant.commonName ? (
              <div className="font-semibold text-lg leading-tight">
                {highlight(plant.commonName)}
              </div>
            ) : !plant.botanicalName && (
              <div className="font-semibold text-lg leading-tight">
                {highlight(plant.name)}
              </div>
            )}
          </div>
          <p className="text-garden-500 dark:text-garden-400 text-sm mt-1 mb-1">Planted {formatDateShort(plant.plantedDate)} • {daysSince}d ago</p>
          {plant.location && (
            <div className="flex items-center gap-1 text-xs text-garden-600 dark:text-garden-400 mb-2">
              <MapPin className="w-3 h-3 flex-shrink-0" /> {highlight(plant.location)}
            </div>
          )}
        </div>

        {plant.notes && (
          <p className="text-sm text-garden-600 dark:text-garden-400 line-clamp-2 mb-3 flex-1">
            {highlight(plant.notes)}
          </p>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-garden-100 dark:border-garden-800">
          <button 
            onClick={() => onEdit(plant)} 
            className="flex-1 flex justify-center items-center gap-1.5 text-xs font-medium py-2 rounded-2xl hover:bg-garden-50 dark:hover:bg-garden-800 text-garden-600 dark:text-garden-400 active:bg-garden-100 dark:active:bg-garden-950 transition"
          >
            <Edit2 className="w-3.5 h-3.5" /> Edit
          </button>
          
          <button 
            onClick={() => onDelete(plant.id)} 
            className="flex items-center justify-center p-2 rounded-2xl text-red-500/70 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 active:bg-red-100 transition"
            title="Delete plant"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlantCard;
