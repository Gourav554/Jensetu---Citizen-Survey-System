import { useTranslation } from 'react-i18next';
import { listUsers } from '../../services/adminService.js';
import { formatDate } from '../../utils/format.js';
import SearchableTable from './SearchableTable.jsx';

// A searchable list of survey officers. extraColumns(reload) adds columns at the end.
export default function UserTable({ caption, status, filter, extraColumns, empty }) {
  const { t, i18n } = useTranslation();
  const columns = (reload) => [
    {
      key: 'name',
      label: t('user.fields.fullName'),
      render: (user) => (
        <div>
          <span className="font-semibold">{user.fullName}</span>
          <span className="text-muted block text-sm">{user.userId}</span>
        </div>
      ),
    },
    {
      key: 'contact',
      label: t('users.contact'),
      render: (user) => (
        <div>
          <span className="block">{user.email}</span>
          <span className="text-muted">{user.phone}</span>
        </div>
      ),
    },
    {
      key: 'registered',
      label: t('users.registered'),
      render: (user) => formatDate(user.createdAt, i18n.language),
    },
    ...extraColumns(reload),
  ];
  return (
    <SearchableTable
      load={listUsers}
      params={status ? { status } : undefined}
      columns={columns}
      filter={filter}
      searchHint={t('users.searchHint')}
      caption={caption}
      empty={empty}
    />
  );
}
