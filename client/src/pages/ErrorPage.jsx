import { useTranslation } from 'react-i18next';
import MessagePage from '../components/common/MessagePage.jsx';
import PublicLayout from '../layouts/PublicLayout.jsx';

// Shown by the router when a page fails to render.
export default function ErrorPage() {
  const { t } = useTranslation();
  return (
    <PublicLayout>
      <MessagePage title={t('errors.pageFailed.title')} detail={t('errors.pageFailed.detail')} />
    </PublicLayout>
  );
}
