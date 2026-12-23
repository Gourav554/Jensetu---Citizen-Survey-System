import { Navigate } from 'react-router-dom';
import page from './page.jsx';

const form = () => import('../pages/survey/HouseholdFormPage.jsx');

// Citizen and household pages, shared by both roles. The server limits what each person sees.
export default [
  {
    path: 'citizens',
    handle: { crumb: 'nav.citizens' },
    children: [
      { index: true, ...page(() => import('../pages/survey/CitizensPage.jsx')) },
      { path: 'new', handle: { crumb: 'surveys.add' }, ...page(form) },
      {
        path: ':id',
        handle: { crumb: 'citizens.details' },
        ...page(() => import('../pages/survey/CitizenPage.jsx')),
      },
    ],
  },
  {
    path: 'households',
    handle: { crumb: 'nav.households' },
    children: [
      { index: true, element: <Navigate to="../citizens" replace /> },
      {
        path: ':id',
        handle: { crumb: 'surveys.details' },
        children: [
          { index: true, ...page(() => import('../pages/survey/HouseholdPage.jsx')) },
          { path: 'edit', handle: { crumb: 'actions.edit' }, ...page(form) },
        ],
      },
    ],
  },
];
