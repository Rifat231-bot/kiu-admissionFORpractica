import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { applicationsAPI, FACULTIES, PROGRAMS } from '../api';
import Layout from '../components/Layout';
import toast from 'react-hot-toast';
import { Upload, X, FileText, Image } from 'lucide-react';
import s from './NewApplicationPage.module.css';

const MAX_SIZE = 5 * 1024 * 1024;
const ACCEPTED = { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg','.jpeg'], 'image/png': ['.png'] };

export default function NewApplicationPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [form, setForm] = useState({
    faculty: '', program: '', education_form: '', description: '',
  });

  const onDrop = useCallback((accepted: File[], rejected: any[]) => {
    rejected.forEach(r => {
      const err = r.errors[0];
      if (err.code === 'file-too-large') toast.error(`${r.file.name}: превышает 5 МБ`);
      else if (err.code === 'file-invalid-type') toast.error(`${r.file.name}: недопустимый формат`);
      else toast.error(`${r.file.name}: ошибка`);
    });
    setFiles(prev => {
      const names = new Set(prev.map(f => f.name));
      return [...prev, ...accepted.filter(f => !names.has(f.name))];
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPTED, maxSize: MAX_SIZE,
  });

  const removeFile = (name: string) => setFiles(f => f.filter(x => x.name !== name));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.faculty || !form.program || !form.education_form) {
      toast.error('Заполните все обязательные поля');
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      files.forEach(f => fd.append('documents', f));
      const res = await applicationsAPI.create(fd);
      toast.success('Заявление успешно подано!');
      navigate(`/applications/${res.data.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Ошибка при подаче заявления');
    } finally {
      setLoading(false);
    }
  };

  const programs = form.faculty ? PROGRAMS[form.faculty] || [] : [];
  const formatSize = (b: number) => b < 1024 * 1024 ? `${(b/1024).toFixed(0)} КБ` : `${(b/1024/1024).toFixed(1)} МБ`;

  return (
    <Layout title="Подача заявления">
      <form onSubmit={handleSubmit} className={s.form}>
        <div className={s.section}>
          <h3 className={s.sectionTitle}>Выбор направления</h3>
          <div className={s.grid2}>
            <div className={s.field}>
              <label>Факультет *</label>
              <select required value={form.faculty}
                onChange={e => setForm(f => ({...f, faculty: e.target.value, program: ''}))}>
                <option value="">Выберите факультет</option>
                {FACULTIES.map(fc => <option key={fc} value={fc}>{fc}</option>)}
              </select>
            </div>
            <div className={s.field}>
              <label>Программа *</label>
              <select required value={form.program} disabled={!form.faculty}
                onChange={e => setForm(f => ({...f, program: e.target.value}))}>
                <option value="">Выберите программу</option>
                {programs.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className={s.field}>
            <label>Форма обучения *</label>
            <div className={s.radioGroup}>
              {['Очная','Заочная','Очно-заочная'].map(form_ => (
                <label key={form_} className={s.radioLabel}>
                  <input type="radio" name="education_form" value={form_}
                    checked={form.education_form === form_}
                    onChange={e => setForm(f => ({...f, education_form: e.target.value}))} />
                  {form_}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className={s.section}>
          <h3 className={s.sectionTitle}>Текст заявления</h3>
          <div className={s.field}>
            <label>Дополнительная информация</label>
            <textarea rows={4} placeholder="Укажите любую дополнительную информацию..."
              value={form.description}
              onChange={e => setForm(f => ({...f, description: e.target.value}))} />
          </div>
        </div>

        <div className={s.section}>
          <h3 className={s.sectionTitle}>Документы</h3>
          <p className={s.hint}>Допустимые форматы: PDF, JPG, PNG. Максимальный размер: 5 МБ.</p>

          <div {...getRootProps()} className={`${s.dropzone} ${isDragActive ? s.active : ''}`}>
            <input {...getInputProps()} />
            <Upload size={32} color="#9ca3af" />
            <p>{isDragActive ? 'Отпустите файлы...' : 'Перетащите файлы или нажмите для выбора'}</p>
            <span>Паспорт, аттестат, фото</span>
          </div>

          {files.length > 0 && (
            <div className={s.fileList}>
              {files.map(file => (
                <div key={file.name} className={s.fileItem}>
                  {file.type.startsWith('image') ? <Image size={16} color="#2563eb" /> : <FileText size={16} color="#dc2626" />}
                  <span className={s.fileName}>{file.name}</span>
                  <span className={s.fileSize}>{formatSize(file.size)}</span>
                  <button type="button" onClick={() => removeFile(file.name)} className={s.removeBtn}>
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={s.actions}>
          <button type="button" onClick={() => navigate('/dashboard')} className={s.cancelBtn}>Отмена</button>
          <button type="submit" disabled={loading} className={s.submitBtn}>
            {loading ? 'Отправка...' : 'Подать заявление'}
          </button>
        </div>
      </form>
    </Layout>
  );
}