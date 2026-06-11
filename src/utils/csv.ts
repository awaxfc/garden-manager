import { Plant, normalizeLocation } from '../types';

export interface ImportResult {
  validPlants: Omit<Plant, 'id'>[];
  skipped: number;
  warnings: string[];
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // escaped quote
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function getCanonicalHeader(header: string): string | null {
  const normalized = header
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, ''); // remove spaces, underscores, etc.

  // specific names
  if (['botanicalname', 'botanical_name'].includes(normalized)) {
    return 'botanicalName';
  }
  if (['commonname', 'common_name'].includes(normalized)) {
    return 'commonName';
  }
  if (['name', 'plantname', 'plant'].includes(normalized)) {
    return 'name';
  }

  // type aliases
  if (['type', 'planttype', 'category'].includes(normalized)) {
    return 'type';
  }

  // group / plant group / variety
  if (['group', 'plantgroup', 'variety'].includes(normalized)) {
    return 'group';
  }

  // planting year (new primary) - also support legacy year columns for plantingYear
  if (
    ['plantingyear', 'planting_year', 'yearplanted', 'year_planted', 'year', 'planted', 'plantdate'].includes(normalized)
  ) {
    return 'plantingYear';
  }
  // also support full date columns if present (for plantedDate)
  if (['plantingdate', 'planting_date', 'dateplanted'].includes(normalized)) {
    return 'plantingDate'; // legacy for date parse
  }

  // origin
  if (['origin', 'source', 'from'].includes(normalized)) {
    return 'origin';
  }

  // location / area
  if (['location', 'area', 'garden location', 'garden area', 'gardenlocation', 'gardenarea'].includes(normalized)) {
    return 'location';
  }

  // photoUrl / photoUrls (support comma-separated for multiples)
  if (['photourl', 'photo_url', 'photo', 'image', 'imageurl', 'image_url', 'pic', 'picture', 'photourls', 'photo_urls', 'photos', 'images'].includes(normalized)) {
    return 'photoUrls'; // we'll treat as multi or legacy
  }

  // deciduous_or_evergreen / foliage (e.g. "Decid vs. Everg", "Evergreen")
  if (['deciduousorevergreen', 'decidvseverg', 'deciduous', 'evergreen', 'foliage', 'decidvsevergreen'].includes(normalized)) {
    return 'deciduousOrEvergreen';
  }

  // notes
  if (['notes', 'note', 'description', 'comments', 'comment', 'details'].includes(normalized)) {
    return 'notes';
  }

  return null;
}

function parsePlantedDate(raw: string | undefined | null): string {
  const makeISO = (dateLike: string | Date) => {
    const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  if (!raw) {
    // default to this year Jan 1
    const y = new Date().getFullYear();
    return makeISO(`${y}-01-01`);
  }

  const val = String(raw).trim();
  if (!val) {
    const y = new Date().getFullYear();
    return makeISO(`${y}-01-01`);
  }

  // Exact 4 digit year? (e.g. 2020, 2025) — user's data uses this heavily
  if (/^(19|20)\d{2}$/.test(val)) {
    return makeISO(`${val}-01-01`);
  }

  // Try full date parse
  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) {
    return makeISO(parsed);
  }

  // Try to extract a 4-digit year anywhere in the value (e.g. "Planted 2021" or "2023 spring")
  const yearMatch = val.match(/\b(19|20)\d{2}\b/);
  if (yearMatch) {
    return makeISO(`${yearMatch[0]}-01-01`);
  }

  // Fallback to current year
  const y = new Date().getFullYear();
  return makeISO(`${y}-01-01`);
}

export function parseGardenCSV(csvText: string): ImportResult {
  const result: ImportResult = {
    validPlants: [],
    skipped: 0,
    warnings: [],
  };

  if (!csvText || !csvText.trim()) {
    result.warnings.push('Empty file');
    return result;
  }

  const lines = csvText.split(/\r?\n/).filter(Boolean);
  if (lines.length < 1) {
    result.warnings.push('No data rows found');
    return result;
  }

  // Find the *best* header row — the one with the most recognizable columns.
  // This helps with messy exports that have multiple header-like lines or "Unnamed" columns (pandas etc).
  let headerIndex = -1;
  let rawHeaders: string[] = [];
  let maxScore = 0;

  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const cells = parseCSVLine(lines[i]);
    if (cells.length < 3) continue;
    const score = cells.reduce((acc, cell) => acc + (getCanonicalHeader(cell) ? 1 : 0), 0);
    if (score > maxScore) {
      maxScore = score;
      headerIndex = i;
      rawHeaders = cells;
    }
  }

  if (headerIndex === -1) {
    // Fallback: treat first non-empty line as header anyway
    headerIndex = 0;
    rawHeaders = parseCSVLine(lines[0]);
  }

  // Build map from cell index -> canonical key
  const headerMap: Record<number, string> = {};
  rawHeaders.forEach((h, idx) => {
    const canon = getCanonicalHeader(h);
    if (canon) {
      headerMap[idx] = canon;
    }
  });

  if (Object.keys(headerMap).length === 0) {
    // Last ditch: try positional for very weird files (name in col 1 or 2, year in col 6 etc)
    // But for now just warn
    result.warnings.push('Could not detect header columns. Expected: name, botanicalName, commonName, type, group, deciduousOrEvergreen, plantingYear, origin, location, photoUrl/photoUrls (comma-separated ok), notes.');
    result.skipped = lines.length - 1;
    return result;
  }

  // Process data rows (skip the header row we used)
  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cells = parseCSVLine(line);

    // Skip rows that are mostly empty or junk (extra commas, blank lines after trim, pandas artifacts)
    const trimmedNonEmpty = cells.map(c => c.trim()).filter(c => c.length > 0);
    if (trimmedNonEmpty.length < 3) {
      result.skipped += 1;
      continue;
    }

    // Skip rows that look like repeated header rows (common in messy "cleaned" exports)
    const headerLikeCount = trimmedNonEmpty.filter(c => getCanonicalHeader(c) !== null).length;
    if (headerLikeCount >= 3) {
      result.skipped += 1;
      continue;
    }

    // Build normalized data using headerMap (index-based from detected header)
    const rowData: Record<string, string> = {};
    Object.entries(headerMap).forEach(([colIdx, key]) => {
      const cellVal = cells[Number(colIdx)] ?? '';
      rowData[key] = cellVal;
    });

    // Extract core identity fields from mapped columns
    let botanicalName = (rowData.botanicalName || '').trim() || undefined;
    let commonName = (rowData.commonName || '').trim() || undefined;

    // If header column mapping was misaligned (very common with Unnamed:/multi-section CSVs),
    // fall back to scanning the actual cells in this row for plausible plant names.
    // This makes the importer much more forgiving.
    if (!botanicalName && !commonName) {
      const isLikelyJunk = (val: string): boolean => {
        const v = val.toLowerCase().trim();
        if (!v || v.length < 2) return true;
        if (/^\d{1,4}$/.test(v)) return true; // year or index
        if (['past', 'front', 'back', 'garden area', 'unnamed', 'column', 'botanical name', 'common name'].some(j => v.includes(j))) return true;
        return false;
      };

      for (let cell of cells) {
        const t = cell.trim();
        if (isLikelyJunk(t)) continue;
        if (!botanicalName) {
          botanicalName = t;
        } else if (!commonName) {
          commonName = t;
          break;
        }
      }
    }

    // For the stored `name` (display/fallback name): use Botanical Name as primary if available,
    // fall back to Common Name. This matches user preference for import.
    let name = (rowData.name || '').trim();
    if (!name) {
      name = botanicalName || commonName || '';
    }

    // Last-resort positional scan across the row (for extremely misaligned files)
    if (!name && cells.length > 0) {
      for (let cell of cells) {
        const t = cell.trim();
        if (t.length > 2 && !/^\d+$/.test(t) && !['past', 'front', 'back', 'unnamed', 'botanical name'].some(j => t.toLowerCase().includes(j))) {
          name = t;
          break;
        }
      }
    }

    if (!name) {
      result.skipped += 1;
      continue;
    }

    // Final guard: if the resolved name itself is clearly junk/header bleed, skip the row
    const nameLower = name.toLowerCase();
    if (['botanical name', 'common name', 'plant group', 'past', 'unnamed', 'front- garden', 'column'].some(j => nameLower.includes(j))) {
      result.skipped += 1;
      continue;
    }

    let type = (rowData.type || 'Other').trim();
    if (!type) type = 'Other';

    let group = (rowData.group || '').trim() || undefined;
    let deciduousOrEvergreen = (rowData.deciduousOrEvergreen || '').trim() || undefined;
    let origin = (rowData.origin || '').trim() || undefined;
    let location = normalizeLocation(rowData.location);
    // Support photoUrls (comma or ; separated) or legacy photoUrl
    let photoUrls: string[] | undefined = undefined;
    const rawPhotos = (rowData.photoUrls || rowData.photoUrl || '').trim();
    if (rawPhotos) {
      photoUrls = rawPhotos
        .split(/[,;]/)
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 6); // cap reasonable
    }
    let notes = (rowData.notes || '').trim() || undefined;

    // Handle plantingYear (preferred) or legacy plantingDate for year/date
    const rawYear = rowData.plantingYear || '';
    const rawDate = rowData.plantingDate || rawYear || '';
    const plantedDate = parsePlantedDate(rawDate);

    let plantingYear: number | undefined = undefined;
    if (rawYear) {
      const num = parseInt(rawYear, 10);
      if (!isNaN(num) && num >= 1900 && num <= 2100) plantingYear = num;
    } else if (rawDate && /^\d{4}$/.test(rawDate.trim())) {
      const num = parseInt(rawDate.trim(), 10);
      if (!isNaN(num)) plantingYear = num;
    }

    const plant: Omit<Plant, 'id'> = {
      name,
      botanicalName,
      commonName,
      type,
      group,
      deciduousOrEvergreen: deciduousOrEvergreen || undefined,
      origin,
      location,
      photoUrls: photoUrls && photoUrls.length ? photoUrls : undefined,
      plantingYear,
      plantedDate,
      notes: notes || undefined,
    };

    result.validPlants.push(plant);
  }

  return result;
}
