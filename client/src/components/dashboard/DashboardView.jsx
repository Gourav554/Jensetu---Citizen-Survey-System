import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import QueryView from '../feedback/QueryView.jsx';
import BarList from '../charts/BarList.jsx';
import EmploymentChart from '../charts/EmploymentChart.jsx';
import Card from '../ui/Card.jsx';
import StatCard from '../ui/StatCard.jsx';
import useQuery from '../../hooks/useQuery.js';
import { getOverview } from '../../services/analyticsService.js';

const EDUCATION = [
  'NOT_LITERATE', 'BELOW_PRIMARY', 'PRIMARY', 'MIDDLE', 'SECONDARY', 'HIGHER_SECONDARY',
  'DIPLOMA', 'GRADUATE', 'POSTGRADUATE', 'DOCTORATE',
];
const EMPLOYMENT = ['PRIVATE', 'GOVERNMENT', 'BUSINESS', 'UNEMPLOYED', 'STUDENT', 'RETIRED', 'OTHER'];

function Officers({ officers }) {
  const { t } = useTranslation();
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t('dashboard.totalOfficers')} value={officers.total} to="/admin/users" />
        <StatCard label={t('dashboard.pendingApprovals')} value={officers.pending} to="/admin/approvals" />
        <StatCard label={t('dashboard.activeOfficers')} value={officers.active} to="/admin/users?status=ACTIVE" />
        <StatCard label={t('dashboard.inactiveOfficers')} value={officers.inactive} to="/admin/users?status=INACTIVE" />
      </div>
      <Card>
        <h2 className="mb-3 text-xl font-semibold">{t('dashboard.officerWise')}</h2>
        <BarList
          scale="largest"
          empty={t('dashboard.noOfficers')}
          rows={officers.list.map((officer) => ({
            key: officer._id,
            label: officer.fullName,
            value: officer.citizens,
            detail: t('dashboard.householdsCount', { count: officer.households }),
          }))}
        />
      </Card>
    </>
  );
}

// Real counts from the database, limited by the server to what this person may see.
export default function DashboardView() {
  const { t } = useTranslation();
  const query = useQuery(getOverview);
  return (
    <QueryView query={query} skeleton="cards">
      {(data) => {
        const { employment, education } = data;
        const rows = EMPLOYMENT.map((key) => ({
          key,
          label: t(`enums.employmentCategory.${key}`),
          value: employment[key],
        }));
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label={t('dashboard.citizens')} value={data.citizens} />
              <StatCard label={t('dashboard.households')} value={data.households} />
              <StatCard label={t('enums.employmentCategory.PRIVATE')} value={employment.PRIVATE} />
              <StatCard label={t('enums.employmentCategory.GOVERNMENT')} value={employment.GOVERNMENT} />
              <StatCard label={t('enums.employmentCategory.BUSINESS')} value={employment.BUSINESS} />
              <StatCard label={t('enums.employmentCategory.UNEMPLOYED')} value={employment.UNEMPLOYED} />
              <StatCard label={t('enums.employmentCategory.STUDENT')} value={employment.STUDENT} />
              <StatCard label={t('dashboard.retiredOther')} value={employment.RETIRED + employment.OTHER} />
            </div>
            {data.officers && <Officers officers={data.officers} />}
            <div className="grid items-start gap-6 xl:grid-cols-2">
              <Card>
                <h2 className="mb-4 text-xl font-semibold">{t('dashboard.employment')}</h2>
                <EmploymentChart rows={rows} total={data.citizens} />
              </Card>
              <Card>
                <h2 className="mb-4 text-xl font-semibold">{t('dashboard.education')}</h2>
                <BarList
                  scale="total"
                  rows={EDUCATION.map((key) => ({
                    key,
                    label: t(`enums.education.${key}`),
                    value: education[key],
                  }))}
                />
              </Card>
            </div>
            {data.citizens === 0 && (
              <p className="text-muted">
                {t('dashboard.empty')} <Link className="underline" to="citizens/new">{t('surveys.add')}</Link>
              </p>
            )}
          </div>
        );
      }}
    </QueryView>
  );
}
