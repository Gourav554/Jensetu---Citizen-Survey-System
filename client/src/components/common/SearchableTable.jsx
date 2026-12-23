import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useDebouncedValue from '../../hooks/useDebouncedValue.js';
import useQuery from '../../hooks/useQuery.js';
import QueryView from '../feedback/QueryView.jsx';
import Field from '../forms/Field.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import DataTable from '../ui/DataTable.jsx';
import Pagination from '../ui/Pagination.jsx';

// A server-side list with search, filters and pages.
// load: a list function from services. params: the current filters. filter: their controls.
// columns: an array, or a function of reload() when a column changes data.
// searchHint: what can be searched; without it there is no search box.
// state: from useFilterParams, to keep the search in the address and offer "Clear filters".
export default function SearchableTable({ load, params, columns, filter, searchHint, caption, empty, state }) {
  const { t } = useTranslation();
  const [ownSearch, setOwnSearch] = useState('');
  const search = state ? state.filters.search : ownSearch;
  // Waits for a pause in typing, in the search box or in a filter.
  const filterKey = useDebouncedValue(JSON.stringify({ ...params, search: search.trim() }));
  const filters = JSON.parse(filterKey);
  // The page belongs to one set of filters; any other set starts on page 1.
  const [position, setPosition] = useState({ filterKey, page: 1 });
  const page = position.filterKey === filterKey ? position.page : 1;
  const query = useQuery(load, { ...filters, page });

  return (
    <Card flush>
      <div className="border-line space-y-4 border-b p-5">
        <div className="flex flex-wrap items-end gap-4">
          {searchHint && (
            <Field
              className="w-full"
              type="search"
              label={t('actions.search')}
              placeholder={searchHint}
              maxLength={100}
              value={search}
              onChange={({ target }) =>
                state ? state.change({ search: target.value }) : setOwnSearch(target.value)
              }
            />
          )}
          {filter}
        </div>
        <div className="flex min-h-11 flex-wrap items-center gap-4">
          <p role="status" className="text-muted">
            {query.data && t('states.results', { count: query.data.meta.total })}
          </p>
          {state?.isFiltered && (
            <Button variant="secondary" onClick={state.clear}>{t('filters.clear')}</Button>
          )}
        </div>
      </div>
      <QueryView query={query} skeleton="table">
        {({ items, meta }) => (
          <>
            <DataTable
              caption={caption}
              columns={typeof columns === 'function' ? columns(query.reload) : columns}
              items={items}
              empty={filters.search ? t('states.noMatches') : empty}
            />
            <Pagination meta={meta} onPage={(next) => setPosition({ filterKey, page: next })} />
          </>
        )}
      </QueryView>
    </Card>
  );
}
