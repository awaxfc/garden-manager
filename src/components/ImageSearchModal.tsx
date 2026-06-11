import React, { useState, useEffect } from 'react';
import { X, Search, Loader2, AlertCircle } from 'lucide-react';

interface ImageSearchModalProps {
  isOpen: boolean;
  initialBotanicalName?: string;
  initialCommonName?: string;
  initialName?: string;
  onClose: () => void;
  onSelectPhoto: (url: string) => void;
}

interface ImageResult {
  thumb: string;
  full: string;
}

const ImageSearchModal: React.FC<ImageSearchModalProps> = ({
  isOpen,
  initialBotanicalName = '',
  initialCommonName = '',
  initialName = '',
  onClose,
  onSelectPhoto,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<ImageResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [addGardenContext, setAddGardenContext] = useState(false);
  const [displayQuery, setDisplayQuery] = useState('');  // actual query sent to API for transparency

  // Pexels API key is managed in Dashboard > App Settings (saved to localStorage)
  // Get a free key at https://www.pexels.com/api/ (no credit card required)
  const pexelsKey = (typeof window !== 'undefined' ? localStorage.getItem('pexels-api-key') : '') || '';

  const generateFallbackResults = (query: string): ImageResult[] => {
    const q = encodeURIComponent(query || 'plant');
    return Array.from({ length: 9 }, (_, i) => ({
      thumb: `https://source.unsplash.com/300x200/?${q}&sig=${i}`,
      full: `https://source.unsplash.com/1600x900/?${q}&sig=${i}`,
    }));
  };

  const buildQuery = (base: string, addContext: boolean): string => {
    let q = base.trim() || 'plant';
    if (addContext) {
      q += ' garden';
    }
    const lower = q.toLowerCase();
    // For better botanical/flower results
    if (!lower.includes('flower') && !lower.includes('bloom')) {
      q += ' flower';
    }
    // Prioritize high-quality close-up plant/flower photos over landscapes
    if (!lower.includes('closeup') && !lower.includes('close-up') && !lower.includes('detail')) {
      q += ' closeup';
    }
    return q.trim();
  };

  const performSearch = async (baseQ: string, forceAddContext?: boolean) => {
    const trimmed = baseQ.trim();
    if (!trimmed) return;

    const useContext = forceAddContext !== undefined ? forceAddContext : addGardenContext;
    const finalQuery = buildQuery(trimmed, useContext);

    setLoading(true);
    setError('');
    setResults([]);
    setDisplayQuery(finalQuery);  // show actual query used for transparency

    try {
      let imageResults: ImageResult[] = [];

      if (pexelsKey) {
        // Pexels API - reliable, high quality
        const response = await fetch(
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(finalQuery)}&per_page=9`,
          {
            headers: {
              Authorization: pexelsKey,
            },
          }
        );

        if (!response.ok) {
          throw new Error(`Pexels API error: ${response.status}`);
        }

        const data = await response.json();
        imageResults = data.photos.map((photo: any) => ({
          // medium for thumbs, large for selected (good quality, works in <img>)
          thumb: photo.src.medium,
          full: photo.src.large || photo.src.medium,
        }));
      } else {
        // No key: demo fallback using public source (real photos)
        await new Promise((resolve) => setTimeout(resolve, 350));
        imageResults = generateFallbackResults(finalQuery);
      }

      if (imageResults.length === 0) {
        throw new Error('No results');
      }

      setResults(imageResults);
    } catch (e: any) {
      console.warn('Pexels photo search issue (using fallback):', e.message || e);
      // Always provide working fallback images so grid never empty
      const fallback = generateFallbackResults(finalQuery);
      setResults(fallback);
      if (pexelsKey) {
        setError('Pexels search failed. Check your API key or try again. You can still paste a URL manually.');
      } else {
        setError('No Pexels API key set. Using demo images. Add your free key in Dashboard > App Settings for full results.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Pre-fill and auto-search when modal opens
  useEffect(() => {
    if (isOpen) {
      // Intelligently build base query: prioritize botanicalName (primary for botanical accuracy) + commonName
      let base = initialName || 'plant';
      if (initialBotanicalName) {
        base = initialBotanicalName;
        if (initialCommonName && initialCommonName.toLowerCase() !== initialBotanicalName.toLowerCase()) {
          base += ` ${initialCommonName}`;
        }
      } else if (initialCommonName) {
        base = initialCommonName;
      }
      const smartInit = base.trim();

      setSearchTerm(smartInit);
      setResults([]);
      setError('');
      setAddGardenContext(false);  // default off to avoid broad queries
      setDisplayQuery('');

      if (smartInit) {
        // Auto-search on open with pre-filled smart value (botanical prioritized, no garden context by default)
        performSearch(smartInit, false);
      }
    } else {
      // Cleanup
      setSearchTerm('');
      setResults([]);
      setError('');
      setDisplayQuery('');
      setAddGardenContext(false);
    }
  }, [isOpen, initialBotanicalName, initialCommonName, initialName]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    performSearch(searchTerm);  // will use current addGardenContext state
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur z-[80] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="modal w-full max-w-lg bg-white dark:bg-garden-900 rounded-3xl shadow-2xl border border-garden-200 dark:border-garden-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-garden-100 dark:border-garden-800">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-garden-600" />
            <div>
              <div className="font-semibold text-lg">Find Plant Photo</div>
              <div className="text-xs text-garden-500">Powered by Pexels • Botanical names prioritized for close-up flower photos</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 -mr-2 text-garden-400 hover:text-garden-600 dark:hover:text-garden-300 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {/* Search input */}
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Cherry Laurel or Echinacea..."
              className="flex-1 bg-garden-50 dark:bg-garden-950 border border-garden-200 dark:border-garden-700 focus:border-garden-400 rounded-2xl px-4 py-2.5 text-base"
            />
            <button
              type="submit"
              disabled={loading || !searchTerm.trim()}
              className="px-5 py-2.5 rounded-2xl bg-garden-700 hover:bg-garden-800 disabled:bg-garden-400 text-white text-sm font-medium flex items-center gap-2 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Search
            </button>
          </form>

          {/* Garden context toggle — " garden" is off by default for focused botanical results */}
          <div className="flex items-center gap-2 mb-3 text-sm">
            <input
              type="checkbox"
              id="gardenContext"
              checked={addGardenContext}
              onChange={(e) => {
                const newVal = e.target.checked;
                setAddGardenContext(newVal);
                // Re-search immediately with updated context for responsiveness
                if (searchTerm.trim()) {
                  performSearch(searchTerm, newVal);
                }
              }}
              className="accent-garden-600"
            />
            <label htmlFor="gardenContext" className="text-garden-600 dark:text-garden-400 cursor-pointer select-none">
              Add garden context (" garden") to search
            </label>
          </div>

          {/* Results */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-8 text-garden-500">
              <Loader2 className="w-8 h-8 animate-spin mb-3" />
              <p className="text-sm">Searching Pexels for close-up botanical photos...</p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-4 mb-4 rounded-2xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && results.length > 0 && (
            <>
              {displayQuery && (
                <div className="mb-2 px-1 text-xs">
                  <span className="text-garden-500">Actual query sent to Pexels:</span>
                  <span className="ml-1 font-mono text-[10px] bg-garden-100 dark:bg-garden-800 px-1.5 py-0.5 rounded border border-garden-200 dark:border-garden-700 text-garden-700 dark:text-garden-300">{displayQuery}</span>
                </div>
              )}
              <div className="text-xs text-garden-500 mb-2 px-1">
                Click any image to use it (high-res version will be saved)
              </div>
              <div className="grid grid-cols-3 gap-2 max-h-[280px] overflow-auto pr-1">
                {results.map((img, index) => (
                  <div
                    key={index}
                    className="relative group cursor-pointer overflow-hidden rounded-2xl border border-garden-200 dark:border-garden-700 hover:border-garden-500 transition-all active:scale-[0.985]"
                    onClick={() => onSelectPhoto(img.full)}
                  >
                    <img
                      src={img.thumb}
                      alt={`Plant photo suggestion ${index + 1}`}
                      className="w-full h-20 object-cover group-hover:scale-105 transition-transform"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-medium bg-black/60 px-2 py-0.5 rounded">Use this</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {!loading && !error && results.length === 0 && searchTerm && (
            <div className="text-center py-6 text-garden-500 text-sm">
              No results yet. Try searching above.
            </div>
          )}

          <div className="mt-4 text-[10px] text-garden-400 px-1">
            Real photos from Pexels (API when key set, else demo). Botanical names prioritized for accurate close-up results. Paste URL manually if needed.
          </div>
        </div>

        <div className="px-5 py-3 border-t border-garden-100 dark:border-garden-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-garden-600 dark:text-garden-400 hover:text-garden-800 dark:hover:text-garden-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageSearchModal;
