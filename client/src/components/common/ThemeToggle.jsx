import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/themeContext.js';
import Button from '../ui/Button.jsx';

export default function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const Icon = theme === 'dark' ? Sun : Moon;
  const label = t(theme === 'dark' ? 'theme.useLight' : 'theme.useDark');
  return (
    <Button variant="quiet" iconOnly onClick={toggleTheme} aria-label={label} title={label}>
      <Icon size={20} aria-hidden="true" />
    </Button>
  );
}
