import React from 'react';
import { X, MapPin, Edit2, Trash2 } from 'lucide-react';
import { Plant, PLANT_EMOJIS, getPlantDisplayName } from '../types';
import { formatDate, getDaysSince } from '../utils/date';

interface PlantDetailProps {
  plant: Plant;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const PlantDetail: React.FC<PlantDetailProps> = ({ 
  plant, onClose, onEdit, onDelete 
}) => {
  const emoji = PLANT_EMOJIS[plant.type] || '🌿';
  const daysSince = getDaysSince(plant.plantedDate);

  // Support multiple photos with simple carousel
  const photoUrls = plant.photoUrls && plant.photoUrls.length > 0 
    ? plant.photoUrls 
    : (plant.photoUrl ? [plant.photoUrl] : []);
  const [photoIndex, setPhotoIndex] = React.useState(0);
  const currentPhoto = photoUrls[photoIndex] || null;
  const hasMultiple = photoUrls.length > 1;

  const goPrev = () => setPhotoIndex(i => (i - 1 + photoUrls.length) % photoUrls.length);
  const goNext = () => setPhotoIndex(i => (i + 1) % photoUrls.length);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div 
        onClick={e => e.stopPropagation()}
        className="modal w-full max-w-md bg-white dark:bg-garden-900 rounded-3xl overflow-hidden border border-garden-100 dark:border-garden-800 shadow-xl"
      >
        {/* Hero photo area - supports carousel for multiple photos */}
        <div className="relative h-56 bg-garden-100 dark:bg-garden-950 flex items-center justify-center">
          {currentPhoto ? (
            <img 
              src={currentPhoto} 
              alt={getPlantDisplayName(plant)} 
              className="absolute inset-0 w-full h-full object-cover" 
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ) : null}
          {!currentPhoto && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[110px] drop-shadow-xl">{emoji}</span>
            </div>
          )}
          {currentPhoto && (
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/30" />
          )}

          <button onClick={onClose} className="absolute top-4 right-4 bg-white/90 dark:bg-garden-900/90 p-2 rounded-2xl z-10">
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-garden-900/95 px-3 py-1 rounded-2xl text-sm font-medium flex items-center gap-2 shadow z-10">
            {plant.group || plant.type}
          </div>

          {/* Carousel controls for multiple photos */}
          {hasMultiple && (
            <>
              <button 
                onClick={goPrev}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 dark:bg-garden-900/90 hover:bg-white p-1.5 rounded-2xl text-garden-700 shadow z-10"
                title="Previous photo"
              >
                ←
              </button>
              <button 
                onClick={goNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 dark:bg-garden-900/90 hover:bg-white p-1.5 rounded-2xl text-garden-700 shadow z-10"
                title="Next photo"
              >
                →
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                {photoUrls.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setPhotoIndex(idx)}
                    className={`w-2 h-2 rounded-full transition ${idx === photoIndex ? 'bg-white scale-125' : 'bg-white/50 hover:bg-white/80'}`}
                    title={`Photo ${idx + 1}`}
                  />
                ))}
              </div>
              <div className="absolute top-2 right-12 bg-white/80 dark:bg-garden-900/80 text-[10px] px-1.5 py-0.5 rounded text-garden-600 dark:text-garden-300 z-10">
                {photoIndex + 1} / {photoUrls.length}
              </div>
            </>
          )}
        </div>

        <div className="p-5">
          <div className="mb-1">
            <div>
              <h2 className="text-garden-900 dark:text-white tracking-tighter">
                {plant.botanicalName && (
                  <div className="italic font-normal text-2xl leading-tight mb-0.5 text-garden-700 dark:text-garden-200">
                    {plant.botanicalName}
                  </div>
                )}
                {plant.commonName ? (
                  <div className="text-3xl font-semibold leading-none">
                    {plant.commonName}
                  </div>
                ) : !plant.botanicalName && (
                  <div className="text-3xl font-semibold leading-none">
                    {plant.name}
                  </div>
                )}
              </h2>
              <p className="text-garden-500 mt-1">Planted {formatDate(plant.plantedDate)} · {daysSince} days old</p>
            </div>
          </div>

          {/* Advanced metadata - professional & gardener-friendly */}
          {(plant.group || plant.deciduousOrEvergreen || plant.origin || plant.plantingYear || plant.location || plant.botanicalName) && (
            <div className="mb-5">
              <div className="text-xs uppercase tracking-widest font-semibold text-garden-500 mb-1 px-0.5">GARDEN DETAILS</div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {plant.location && (
                  <span className="px-2.5 py-1 rounded-2xl bg-garden-100 dark:bg-garden-800 text-garden-700 dark:text-garden-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {plant.location}
                  </span>
                )}
                {plant.group && (
                  <span className="px-2.5 py-1 rounded-2xl bg-garden-100 dark:bg-garden-800 text-garden-700 dark:text-garden-300 font-medium">{plant.group}</span>
                )}
                {plant.deciduousOrEvergreen && (
                  <span className="px-2.5 py-1 rounded-2xl bg-garden-100 dark:bg-garden-800 text-garden-700 dark:text-garden-300">{plant.deciduousOrEvergreen}</span>
                )}
                {plant.origin && (
                  <span className="px-2.5 py-1 rounded-2xl bg-garden-100 dark:bg-garden-800 text-garden-700 dark:text-garden-300">From: {plant.origin}</span>
                )}
                {plant.plantingYear && (
                  <span className="px-2.5 py-1 rounded-2xl bg-garden-100 dark:bg-garden-800 text-garden-700 dark:text-garden-300">Year: {plant.plantingYear}</span>
                )}
              </div>
            </div>
          )}

          {plant.notes && (
            <div className="mb-5">
              <div className="text-xs uppercase tracking-widest font-semibold text-garden-500 mb-1 px-0.5">Notes</div>
              <p className="text-sm leading-snug text-garden-700 dark:text-garden-300 bg-garden-50 dark:bg-garden-950 rounded-2xl p-3">{plant.notes}</p>
            </div>
          )}

          {/* Quick actions */}
          <div className="space-y-2">
            <div className="flex gap-2 pt-1">
              <button onClick={onEdit} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-medium border border-garden-200 dark:border-garden-700 hover:bg-garden-50 dark:hover:bg-garden-800 active:bg-garden-100 transition">
                <Edit2 className="w-4 h-4" /> Edit Details
              </button>
              <button onClick={onDelete} className="px-4 py-3 rounded-2xl text-sm font-medium border border-red-200 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 active:bg-red-100 transition">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlantDetail;
