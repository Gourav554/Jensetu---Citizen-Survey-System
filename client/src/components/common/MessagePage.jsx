import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Button from '../ui/Button.jsx';

export default function MessagePage({ title, detail }) {
  const { t } = useTranslation();
  return (
    <div className="max-w-prose">
      <title>{`${title} · ${t('app.name')}`}</title>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-muted mt-3 mb-6 text-lg">{detail}</p>
      <Button as={Link} to="/">
        {t('nav.backHome')}
      </Button>
    </div>
  );
}
