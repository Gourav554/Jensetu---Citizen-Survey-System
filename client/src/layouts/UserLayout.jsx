import { IdCard, LayoutDashboard, UserRound } from 'lucide-react';
import RequireRole from '../components/common/RequireRole.jsx';
import DashboardLayout from './DashboardLayout.jsx';

const NAV_GROUPS = [
  {
    labelKey: 'nav.main',
    items: [
      { to: '/user', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
      { to: '/user/citizens', labelKey: 'nav.citizens', icon: IdCard },
      { to: '/user/profile', labelKey: 'nav.profile', icon: UserRound },
    ],
  },
];

export default function UserLayout() {
  return (
    <RequireRole role="USER" loginPath="/user/login">
      <DashboardLayout navGroups={NAV_GROUPS} />
    </RequireRole>
  );
}
