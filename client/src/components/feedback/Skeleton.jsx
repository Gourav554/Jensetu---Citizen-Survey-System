import { useTranslation } from 'react-i18next';

const BAR = 'bg-line rounded motion-safe:animate-pulse';
const SHAPES = {
  lines: { box: 'space-y-3 py-2', bars: ['h-4 w-3/4', 'h-4 w-full', 'h-4 w-5/6', 'h-4 w-2/3'] },
  table: { box: 'space-y-5 p-5', bars: Array(6).fill('h-6 w-full') },
  cards: {
    box: 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5',
    bars: Array(10).fill('h-20 w-full'),
  },
};

// Grey shapes in place of what is loading, so the page does not jump when it arrives.
export default function Skeleton({ shape = 'lines' }) {
  const { t } = useTranslation();
  const { box, bars } = SHAPES[shape];
  return (
    <div role="status">
      <span className="sr-only">{t('states.loading')}</span>
      <div className={box} aria-hidden="true">
        {bars.map((size, index) => (
          <div key={index} className={`${BAR} ${size}`} />
        ))}
      </div>
    </div>
  );
}
