import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card.jsx';

export default function AuthCard({ title, detail, footer, children }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-md">
      <title>{`${title} · ${t('app.name')}`}</title>
      <Card className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {detail && <p className="text-muted mt-1">{detail}</p>}
        </div>
        {children}
      </Card>
      {footer && <div className="mt-5 text-center">{footer}</div>}
    </div>
  );
}
