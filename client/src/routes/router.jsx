import { createBrowserRouter } from 'react-router-dom';
import Loading from '../components/feedback/Loading.jsx';
import PublicLayout from '../layouts/PublicLayout.jsx';
import ErrorPage from '../pages/ErrorPage.jsx';
import HomePage from '../pages/HomePage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import page from './page.jsx';
import surveyRoutes from './surveyRoutes.jsx';

const profile = { path: 'profile', handle: { crumb: 'nav.profile' }, ...page(() => import('../pages/account/ProfilePage.jsx')) };
const notFound = { path: '*', element: <NotFoundPage /> };

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Loading />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'admin/login', ...page(() => import('../pages/auth/LoginPage.jsx'), { role: 'ADMINISTRATOR' }) },
      { path: 'user/login', ...page(() => import('../pages/auth/LoginPage.jsx'), { role: 'USER' }) },
      { path: 'user/register', ...page(() => import('../pages/auth/RegisterPage.jsx')) },
      notFound,
    ],
  },
  {
    path: 'admin',
    handle: { crumb: 'nav.dashboard' },
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Loading />,
    ...page(() => import('../layouts/AdminLayout.jsx')),
    children: [
      { index: true, ...page(() => import('../pages/admin/AdminDashboardPage.jsx')) },
      ...surveyRoutes,
      {
        path: 'approvals',
        handle: { crumb: 'nav.approvals' },
        ...page(() => import('../pages/admin/ApprovalsPage.jsx')),
      },
      {
        path: 'users',
        handle: { crumb: 'nav.users' },
        ...page(() => import('../pages/admin/UsersPage.jsx')),
      },
      profile,
      notFound,
    ],
  },
  {
    path: 'user',
    handle: { crumb: 'nav.dashboard' },
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Loading />,
    ...page(() => import('../layouts/UserLayout.jsx')),
    children: [
      { index: true, ...page(() => import('../pages/user/UserDashboardPage.jsx')) },
      ...surveyRoutes,
      profile,
      notFound,
    ],
  },
]);

export default router;
