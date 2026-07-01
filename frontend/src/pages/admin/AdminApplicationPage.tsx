import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminAPI, Application, STATUS_LABELS } from '../../api';
import Layout from '../../components/Layout';
import StatusBadge from '../../components/StatusBadge';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { ArrowLeft, Save, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import s from './AdminApplication.module.css';

const STATUSES = Object.keys(STATUS_LABELS);

export default function AdminApplicationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [comment, setComment] = useState('');
  const [passportOpen, setPassportOpen] = useState(false);

  useEffect(() => {
    adminAPI.getById(Number(id))
      .then(res => { setApp(res.data); setNewStatus(res.data.status); })
      .catch(() => { toast.error('Заявление не найдено'); navigate('/admin'); })
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpdateStatus = async () => {
    if (!newStatus) return;
    setSaving(true);
    try {
      const res = await adminAPI.updateStatus(Number(id), { status: newStatus, comment });
      setApp(res.data.application);
      setComment('');
      toast.success('Статус обновлён. Email отправлен абитуриенту.');
      const fresh = await adminAPI.getById(Number(id));
      setApp(fresh.data);
    } catch {
      toast.error('Не удалось обновить статус');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Layout><div style={{textAlign:'center',padding:60}}>Загрузка...</div></Layout>;
  if (!app) return null;

  const hasPassport = app.passport_series || app.passport_number || app.passport_issued_by ||
    app.passport_issued_date || app.birth_date || app.birthplace || app.citizenship;

  return (
    <Layout title={`Заявление #${app.id}`}>
      <div className={s.toolbar}>
        <button onClick={() => navigate('/admin')} className={s.backBtn}>
          <ArrowLeft size={16} /> Назад
        </button>
        <StatusBadge status={app.status} />
      </div>

      <div className={s.grid}>
        <div className={s.mainCol}>
          <div className={s.card}>
            <h3>Абитуриент</h3>
            <div className={s.infoGrid}>
              <div className={s.infoItem}><span>ФИО</span><strong>{app.user?.last_name} {app.user?.first_name} {app.user?.middle_name}</strong></div>
              <div className={s.infoItem}><span>Email</span><strong>{app.user?.email}</strong></div>
              <div className={s.infoItem}><span>Телефон</span><strong>{app.user?.phone || '—'}</strong></div>
              <div className={s.infoItem}><span>Дата подачи</span><strong>{format(new Date(app.created_at), 'd MMMM yyyy, HH:mm', {locale:ru})}</strong></div>
            </div>
          </div>

          <div className={s.card}>
            <h3>Данные заявления</h3>
            <div className={s.infoGrid}>
              <div className={s.infoItem}><span>Факультет</span><strong>{app.faculty}</strong></div>
              <div className={s.infoItem}><span>Программа</span><strong>{app.program}</strong></div>
              <div className={s.infoItem}><span>Форма обучения</span><strong>{app.education_form}</strong></div>
            </div>
            {app.description && (
              <div className={s.desc}><span>Комментарий абитуриента</span><p>{app.description}</p></div>
            )}
          </div>

          {hasPassport && (
            <div className={s.card}>
              <button type="button" onClick={() => setPassportOpen(!passportOpen)} className={s.collapseBtn}>
                <h3>Паспортные данные</h3>
                {passportOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {passportOpen && (
                <div className={s.infoGrid}>
                  {(app.passport_series || app.passport_number) && (
                    <div className={s.infoItem}><span>Паспорт</span>
                      <strong>{app.passport_series} {app.passport_number}</strong>
                    </div>
                  )}
                  {app.birth_date && (
                    <div className={s.infoItem}><span>Дата рождения</span><strong>{app.birth_date}</strong></div>
                  )}
                  {app.passport_issued_by && (
                    <div className={s.infoItem}><span>Кем выдан</span><strong>{app.passport_issued_by}</strong></div>
                  )}
                  {app.passport_issued_date && (
                    <div className={s.infoItem}><span>Дата выдачи</span><strong>{app.passport_issued_date}</strong></div>
                  )}
                  {app.birthplace && (
                    <div className={s.infoItem}><span>Место рождения</span><strong>{app.birthplace}</strong></div>
                  )}
                  {app.citizenship && (
                    <div className={s.infoItem}><span>Гражданство</span><strong>{app.citizenship}</strong></div>
                  )}
                </div>
              )}
            </div>
          )}

          {app.documents?.length > 0 && (
            <div className={s.card}>
              <h3>Документы ({app.documents.length})</h3>
              <div className={s.docList}>
                {app.documents.map(doc => (
                  <div key={doc.id} className={s.docItem}>
                    <span className={s.docName}>{doc.original_name}</span>
                    <span className={s.docMeta}>{(doc.file_size/1024).toFixed(0)} КБ · {doc.mime_type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={s.sideCol}>
          <div className={s.card}>
            <h3>Изменить статус</h3>
            <div className={s.statusOptions}>
              {STATUSES.map(st => {
                const meta = STATUS_LABELS[st];
                return (
                  <button key={st} onClick={() => setNewStatus(st)}
                    className={`${s.statusOpt} ${newStatus === st ? s.statusOptActive : ''}`}
                    style={newStatus === st ? { background: meta.bg, borderColor: meta.color, color: meta.color } : {}}>
                    {meta.label}
                  </button>
                );
              })}
            </div>
            <div className={s.field}>
              <label>Комментарий администратора</label>
              <textarea rows={3} placeholder="Напишите комментарий для абитуриента..."
                value={comment} onChange={e => setComment(e.target.value)} />
            </div>
            <button onClick={handleUpdateStatus} disabled={saving || newStatus === app.status}
              className={s.saveBtn}>
              <Save size={16} />
              {saving ? 'Сохранение...' : 'Применить статус'}
            </button>
            <p className={s.emailNote}>Абитуриент получит email-уведомление автоматически</p>
          </div>

          <div className={s.card}>
            <h3>История статусов</h3>
            <div className={s.timeline}>
              {app.status_history?.map((h, i) => (
                <div key={h.id} className={s.timelineItem}>
                  <div className={`${s.dot} ${i === 0 ? s.dotActive : ''}`} />
                  <div className={s.timelineContent}>
                    <div className={s.timelineRow}>
                      {h.from_status && <span className={s.fromStatus}>{h.from_status} →</span>}
                      <StatusBadge status={h.to_status} />
                    </div>
                    {h.comment && <p className={s.timelineComment}>{h.comment}</p>}
                    <div className={s.timelineMeta}>
                      {format(new Date(h.created_at), 'd MMM yyyy, HH:mm', {locale:ru})}
                      {h.changed_by && ` · ${h.changed_by.first_name} ${h.changed_by.last_name}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
