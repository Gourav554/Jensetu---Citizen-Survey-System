import { useTranslation } from 'react-i18next';
import EmptyState from '../feedback/EmptyState.jsx';

// How wide the table's own space must be before rows stop being cards: more columns need more.
const LAYOUTS = [
  {
    upTo: 3,
    table: '@md:table',
    head: '@md:table-header-group',
    body: '@md:table-row-group',
    row: '@md:table-row @md:p-0',
    cell: '@md:table-cell @md:px-5 @md:py-3 @md:text-left @md:wrap-break-word',
    label: '@md:hidden',
  },
  {
    upTo: 5,
    table: '@2xl:table',
    head: '@2xl:table-header-group',
    body: '@2xl:table-row-group',
    row: '@2xl:table-row @2xl:p-0',
    cell: '@2xl:table-cell @2xl:px-5 @2xl:py-3 @2xl:text-left @2xl:wrap-break-word',
    label: '@2xl:hidden',
  },
  {
    upTo: Infinity,
    table: '@4xl:table',
    head: '@4xl:table-header-group',
    body: '@4xl:table-row-group',
    row: '@4xl:table-row @4xl:p-0',
    cell: '@4xl:table-cell @4xl:px-5 @4xl:py-3 @4xl:text-left @4xl:wrap-break-word',
    label: '@4xl:hidden',
  },
];

// A table where there is room for one, and a stack of labelled cards where there is not.
// columns: [{ key, label, render(item) }]. The first column names the row.
// Explicit roles keep the table meaning when the layout changes.
export default function DataTable({ caption, columns, items, empty }) {
  const { t } = useTranslation();
  if (items.length === 0) {
    return <EmptyState>{empty ?? t('states.empty')}</EmptyState>;
  }
  const look = LAYOUTS.find(({ upTo }) => columns.length <= upTo);
  return (
    <div className="@container overflow-x-auto">
      <table role="table" className={`block w-full text-left ${look.table}`}>
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className={`hidden ${look.head}`}>
          <tr role="row" className="border-line border-b">
            {columns.map(({ key, label }) => (
              <th
                key={key}
                role="columnheader"
                scope="col"
                className={`text-muted font-semibold ${look.cell}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className={`divide-line block divide-y ${look.body}`}>
          {items.map((item) => (
            <tr key={item._id} role="row" className={`block px-5 py-3 ${look.row}`}>
              {columns.map(({ key, label, render }, index) => {
                const Cell = index === 0 ? 'th' : 'td';
                return (
                  <Cell
                    key={key}
                    role={index === 0 ? 'rowheader' : 'cell'}
                    scope={index === 0 ? 'row' : undefined}
                    className={`flex min-h-8 items-center justify-between gap-4 py-1 font-normal wrap-anywhere ${index > 0 ? 'text-right' : 'text-left'} ${look.cell}`}
                  >
                    {index > 0 && (
                      <span className={`text-muted shrink-0 ${look.label}`} aria-hidden="true">
                        {label}
                      </span>
                    )}
                    {render(item)}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
