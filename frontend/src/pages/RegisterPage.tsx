import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../api';
import { useAuthStore } from '../store/auth';
import s from './AuthPage.module.css';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: '', password: '', first_name: '',
    last_name: '', middle_name: '', phone: '',
  });

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      login(res.data.token, res.data.user);
      toast.success('Регистрация успешна!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={s.page}>
      <div className={s.left}>
        <div className={s.brand}>
          <div className={s.brandBadge}>КИУ</div>
          <h1 className={s.brandTitle}>Казанский инновационный университет </h1>
          <p className={s.brandSub}>Создайте аккаунт абитуриента</p>
        </div>
      </div>
      <div className={s.right}>
        <div className={s.card}>
          <h2 className={s.cardTitle}>Регистрация</h2>
          <p className={s.cardSub}>Заполните данные для создания аккаунта</p>
          <form onSubmit={handleSubmit} className={s.form}>
            <div className={s.row2}>
              <div className={s.field}>
                <label>Фамилия *</label>
                <input required placeholder="Иванов" value={form.last_name} onChange={set('last_name')} />
              </div>
              <div className={s.field}>
                <label>Имя *</label>
                <input required placeholder="Иван" value={form.first_name} onChange={set('first_name')} />
              </div>
            </div>
            <div className={s.field}>
              <label>Отчество</label>
              <input placeholder="Иванович" value={form.middle_name} onChange={set('middle_name')} />
            </div>
            <div className={s.field}>
              <label>Email *</label>
              <input type="email" required placeholder="your@email.com" value={form.email} onChange={set('email')} />
            </div>
            <div className={s.field}>
              <label>Телефон</label>
              <input placeholder="+996 XXX XXX XXX" value={form.phone} onChange={set('phone')} />
            </div>
            <div className={s.field}>
              <label>Пароль *</label>
              <input type="password" required minLength={6} placeholder="Минимум 6 символов"
                value={form.password} onChange={set('password')} />
            </div>
            <button type="submit" disabled={loading} className={s.submitBtn}>
              {loading ? 'Регистрация...' : 'Создать аккаунт'}
            </button>
          </form>
          <p className={s.switchLink}>Уже есть аккаунт? <Link to="/login">Войти</Link></p>
        </div>
      </div>
    </div>
  );
}