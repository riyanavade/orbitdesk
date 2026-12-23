import { useEffect, useState } from 'react';

export const useDebounce = (value, delay = 350) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · OrbitDesk` : 'OrbitDesk — Productivity & Knowledge Management';
  }, [title]);
};
