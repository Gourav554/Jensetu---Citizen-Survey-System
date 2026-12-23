import { useTranslation } from 'react-i18next';
import MessagePage from '../components/common/MessagePage.jsx';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return <MessagePage title={t('errors.pageNotFound.title')} detail={t('errors.pageNotFound.detail')} />;
}
