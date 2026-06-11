import { 
  format, 
  differenceInDays, 
  startOfDay,
  parseISO 
} from 'date-fns';

export const formatDate = (dateStr: string): string => {
  try {
    return format(parseISO(dateStr), 'MMM dd, yyyy');
  } catch {
    return dateStr;
  }
};

export const formatDateShort = (dateStr: string): string => {
  try {
    return format(parseISO(dateStr), 'MMM dd');
  } catch {
    return dateStr;
  }
};

export const getDaysSince = (dateStr: string): number => {
  try {
    const date = startOfDay(parseISO(dateStr));
    const today = startOfDay(new Date());
    return differenceInDays(today, date);
  } catch {
    return 0;
  }
};

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};
