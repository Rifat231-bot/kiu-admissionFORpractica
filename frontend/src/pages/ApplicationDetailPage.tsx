import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { applicationsAPI, Application } from '../api';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Download, ArrowLeft, FileText, Image, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import s from './ApplicationDetailPage.module.css';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applicationsAPI.getById(Number(id))
      .then(res => setApp(res.data))
      .catch(() => { toast.error('Заявление не найдено'); navigate('/dashboard'); })
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadPDF = async () => {
    try {
      const res = await applicationsAPI.exportPDF(Number(id));
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url; a.download = `application_${id}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Не удалось скачать PDF'); }
  };

  if (loading) return <Layout><div style={{textAlign:'center',padding:60}}>Загрузка...</div></Layout>;
  if (!app) return null;

  const formatSize = (b: number) => b < 1024*1024 ? `${(b/1024).toFixed(0)} КБ` : `${(b/1024/1024).toFixed(1)} МБ`;

  return (
    <Layout title={`Заявление #${app.id}`}>
      <div className={s.toolbar}>
        <button onClick={() => navigate('/dashboard')} className={s.backBtn}>
          <ArrowLeft size={16} /> Назад
        </button>
        <button onClick={handleDownloadPDF} className={s.pdfBtn}>
          <Download size={16} /> Скачать PDF
        </button>
      </div>

      <div className={s.grid}>
        <div className={s.mainCol}>
          <div className={s.card}>
            <div className={s.cardHead}>
              <h3>Данные заявления</h3>
              <StatusBadge status={app.status} />
            </div>
            <div className={s.infoGrid}>
              <div className={s.infoItem}><span>Факультет</span><strong>{app.faculty}</strong></div>
              <div className={s.infoItem}><span>Программа</span><strong>{app.program}</strong></div>
              <div className={s.infoItem}><span>Форма обучения</span><strong>{app.education_form}</strong></div>
              <div className={s.infoItem}><span>Дата подачи</span>
                <strong>{format(new Date(app.created_at), 'd MMMM yyyy, HH:mm', {locale:ru})}</strong>
              </div>
            </div>
            {app.description && (
              <div className={s.description}>
                <span>Комментарий</span>
                <p>{app.description}</p>
              </div>
            )}
          </div>

          {app.documents && app.documents.length > 0 && (
            <div className={s.card}>
              <h3>Прикреплённые документы</h3>
              <div className={s.docList}>
                {app.documents.map(doc => (
                  <div key={doc.id} className={s.docItem}>
                    {doc.mime_type.startsWith('image') ? <Image size={18} color="#2563eb" /> : <FileText size={18} color="#dc2626" />}
                    <div className={s.docInfo}>
                      <span className={s.docName}>{doc.original_name}</span>
                      <span className={s.docSize}>{formatSize(doc.file_size)} · {doc.mime_type}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={s.sideCol}>
          <div className={s.card}>
            <div className={s.historyHead}><Clock size={16} /> <h3>История статусов</h3></div>
            <div className={s.timeline}>
              {app.status_history?.length ? app.status_history.map((h, i) => (
                <div key={h.id} className={s.timelineItem}>
                  <div className={`${s.dot} ${i === 0 ? s.dotActive : ''}`} />
                  <div className={s.timelineContent}>
                    <div className={s.timelineStatus}>
                      {h.from_status && <><span className={s.fromStatus}>{h.from_status}</span> → </>}
                      <StatusBadge status={h.to_status} />
                    </div>
                    {h.comment && <p className={s.timelineComment}>{h.comment}</p>}
                    <div className={s.timelineMeta}>
                      {format(new Date(h.created_at), 'd MMM yyyy, HH:mm', {locale:ru})}
                      {h.changed_by && ` · ${h.changed_by.first_name} ${h.changed_by.last_name}`}
                    </div>
                  </div>
                </div>
              )) : <p style={{color:'#9ca3af',fontSize:14}}>История пуста</p>}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}