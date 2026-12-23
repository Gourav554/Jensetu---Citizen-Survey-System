import { useTranslation } from 'react-i18next';
import { errorText } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Alert from './Alert.jsx';
import Skeleton from './Skeleton.jsx';

// Shows the loading and error states of a useQuery result, then renders its data.
// skeleton: the shape of what is coming: lines, table or cards.
export default function QueryView({ query, skeleton, children }) {
  const { t } = useTranslation();
  if (query.error) {
    return (
      <div className="space-y-3 p-5">
        <Alert kind="error">{errorText(t, query.error)}</Alert>
        <Button variant="secondary" onClick={query.reload}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  }
  if (query.data === undefined) return <Skeleton shape={skeleton} />;
  return (
    <div aria-busy={query.loading} className={query.loading ? 'opacity-60' : undefined}>
      {children(query.data)}
    </div>
  );
}
