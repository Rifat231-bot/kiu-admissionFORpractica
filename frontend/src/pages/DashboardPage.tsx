import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsAPI, Application } from '../api';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { FileText, Plus, Download, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import s from './DashboardPage.module.css';

export default function DashboardPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applicationsAPI.getAll()
      .then(res => setApplications(res.data.applications || []))
      .catch(() => toast.error('Не удалось загрузить заявления'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadPDF = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const res = await applicationsAPI.exportPDF(id);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `application_${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Не удалось скачать PDF');
    }
  };

  return (
    <Layout title="Мои заявления">
      <div className={s.toolbar}>
        <p className={s.count}>Всего заявлений: <strong>{applications.length}</strong></p>
        <Link to="/applications/new" className={s.newBtn}>
          <Plus size={18} /> Подать заявление
        </Link>
      </div>

      {loading ? (
        <div className={s.empty}>Загрузка...</div>
      ) : applications.length === 0 ? (
        <div className={s.emptyState}>
          <FileText size={48} strokeWidth={1} color="#9ca3af" />
          <p>У вас пока нет заявлений</p>
          <Link to="/applications/new" className={s.newBtn}><Plus size={16} /> Подать первое заявление</Link>
        </div>
      ) : (
        <div className={s.list}>
          {applications.map(app => (
            <div key={app.id} className={s.card}>
              <div className={s.cardHeader}>
                <div>
                  <div className={s.appId}>Заявление #{app.id}</div>
                  <div className={s.appDate}>
                    {format(new Date(app.created_at), 'd MMMM yyyy, HH:mm', { locale: ru })}
                  </div>
                </div>
                <StatusBadge status={app.status} />
              </div>
              <div className={s.cardBody}>
                <div className={s.info}>
                  <span className={s.label}>Факультет</span>
                  <span>{app.faculty}</span>
                </div>
                <div className={s.info}>
                  <span className={s.label}>Программа</span>
                  <span>{app.program}</span>
                </div>
                <div className={s.info}>
                  <span className={s.label}>Форма обучения</span>
                  <span>{app.education_form}</span>
                </div>
                <div className={s.info}>
                  <span className={s.label}>Документов</span>
                  <span>{app.documents?.length || 0} шт.</span>
                </div>
              </div>
              <div className={s.cardFooter}>
                <Link to={`/applications/${app.id}`} className={s.viewBtn}>
                  <Eye size={15} /> Подробнее
                </Link>
                <button onClick={(e) => handleDownloadPDF(app.id, e)} className={s.pdfBtn}>
                  <Download size={15} /> Скачать PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}