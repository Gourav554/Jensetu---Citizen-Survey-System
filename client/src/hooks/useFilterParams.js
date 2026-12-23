import { useCallback, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

const read = (address, defaults) =>
  Object.fromEntries(Object.keys(defaults).map((name) => [name, address.get(name) ?? defaults[name]]));

// Without the empty ones, ready to send or to put in a link.
export const activeFilters = (filters) =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

// Filters kept in the page address, so that links, reloads and the Back button keep them.
// defaults: { name: '' } for every filter. Unknown parameters are ignored.
export default function useFilterParams(defaults) {
  const [address, setAddress] = useSearchParams();
  const location = useLocation();
  // Held here as well, because the address changes a moment later than somebody types.
  const [filters, setFilters] = useState(() => read(address, defaults));
  const [seen, setSeen] = useState(location.key);
  if (location.key !== seen) {
    setSeen(location.key);
    if (!location.state?.fromFilters) setFilters(read(address, defaults)); // a link, not change()
  }

  const change = useCallback(
    (values) => {
      const next = { ...filters, ...values };
      const different = Object.entries(next).filter(([name, value]) => value !== defaults[name]);
      setFilters(next);
      setAddress(activeFilters(Object.fromEntries(different)), {
        replace: true,
        state: { fromFilters: true },
      });
    },
    [filters, setAddress, defaults],
  );
  return {
    filters,
    change,
    clear: () => change(defaults),
    isFiltered: Object.keys(defaults).some((name) => filters[name] !== defaults[name]),
  };
}
