import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, Application, STATUS_LABELS } from '../../api';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Search, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import s from './AdminDashboard.module.css';

export default function AdminDashboardPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const load = (s = search, st = filterStatus) => {
    setLoading(true);
    adminAPI.getAll({ search: s, status: st })
      .then(res => setApplications(res.data.applications || []))
      .catch(() => toast.error('Ошибка загрузки'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    adminAPI.getStats().then(res => setStats(res.data));
  }, []);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); load(); };

  const handleStatusFilter = (st: string) => {
    setFilterStatus(st);
    load(search, st);
  };

  return (
    <Layout title="Панель администратора">
      {stats && (
        <div className={s.statsGrid}>
          <div className={s.statCard}>
            <div className={s.statNum}>{stats.total}</div>
            <div className={s.statLabel}>Всего заявлений</div>
          </div>
          {Object.entries(STATUS_LABELS).map(([key, val]) => (
            <div key={key} className={s.statCard} style={{ borderTop: `3px solid ${val.color}` }}>
              <div className={s.statNum} style={{ color: val.color }}>{stats.by_status?.[key] || 0}</div>
              <div className={s.statLabel}>{val.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className={s.filters}>
        <form onSubmit={handleSearch} className={s.searchForm}>
          <Search size={16} color="#9ca3af" />
          <input placeholder="Поиск по имени или email..." value={search}
            onChange={e => setSearch(e.target.value)} />
          <button type="submit">Найти</button>
        </form>
        <div className={s.statusFilters}>
          <button onClick={() => handleStatusFilter('')} className={`${s.filterBtn} ${filterStatus === '' ? s.active : ''}`}>
            Все
          </button>
          {Object.entries(STATUS_LABELS).map(([key, val]) => (
            <button key={key} onClick={() => handleStatusFilter(key)}
              className={`${s.filterBtn} ${filterStatus === key ? s.active : ''}`}
              style={filterStatus === key ? { background: val.bg, color: val.color, borderColor: val.color } : {}}>
              {val.label}
            </button>
          ))}
        </div>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Абитуриент</th>
              <th>Факультет / Программа</th>
              <th>Дата подачи</th>
              <th>Статус</th>
              <th>Докум.</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{textAlign:'center',padding:40,color:'#9ca3af'}}>Загрузка...</td></tr>
            ) : applications.length === 0 ? (
              <tr><td colSpan={7} style={{textAlign:'center',padding:40,color:'#9ca3af'}}>Заявлений не найдено</td></tr>
            ) : applications.map(app => (
              <tr key={app.id}>
                <td className={s.idCell}>#{app.id}</td>
                <td>
                  <div className={s.applicantName}>{app.user?.last_name} {app.user?.first_name}</div>
                  <div className={s.applicantEmail}>{app.user?.email}</div>
                </td>
                <td>
                  <div className={s.faculty}>{app.faculty}</div>
                  <div className={s.program}>{app.program}</div>
                </td>
                <td className={s.dateCell}>
                  {format(new Date(app.created_at), 'd MMM yyyy', {locale:ru})}
                </td>
                <td><StatusBadge status={app.status} /></td>
                <td className={s.docsCell}>{app.documents?.length || 0}</td>
                <td>
                  <Link to={`/admin/applications/${app.id}`} className={s.viewBtn}>
                    <Eye size={15} /> Открыть
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}