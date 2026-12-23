import { IdCard, LayoutDashboard, UserCheck, UserRound, Users } from 'lucide-react';
import RequireRole from '../components/common/RequireRole.jsx';
import DashboardLayout from './DashboardLayout.jsx';

const NAV_GROUPS = [
  {
    labelKey: 'nav.main',
    items: [
      { to: '/admin', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/users', labelKey: 'nav.users', icon: Users },
      { to: '/admin/approvals', labelKey: 'nav.approvals', icon: UserCheck },
      { to: '/admin/citizens', labelKey: 'nav.citizensHouseholds', icon: IdCard },
      { to: '/admin/profile', labelKey: 'nav.profile', icon: UserRound },
    ],
  },
];

export default function AdminLayout() {
  return (
    <RequireRole role="ADMINISTRATOR" loginPath="/admin/login">
      <DashboardLayout navGroups={NAV_GROUPS} />
    </RequireRole>
  );
}
