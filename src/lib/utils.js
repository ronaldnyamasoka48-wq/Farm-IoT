import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function safeFormatTimestamp(ts, fmt = 'HH:mm') {
  try {
    if (!ts) return 'Just now';
    const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
    return format(date, fmt);
  } catch {
    return 'Just now';
  }
}
