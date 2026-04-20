import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../api';
import { useAuthStore } from '../store/auth';
import s from './AuthPage.module.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.login(form);
      login(res.data.token, res.data.user);
      toast.success('Добро пожаловать!');
      navigate(res.data.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Ошибка входа');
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
          <p className={s.brandSub}>Система электронной подачи заявлений для поступающих</p>
        </div>
        <div className={s.features}>
          {['📄 Подача заявления онлайн','📂 Загрузка документов','📊 Отслеживание статуса','📧 Email-уведомления']
            .map(f => <div key={f} className={s.feature}>{f}</div>)}
        </div>
      </div>
      <div className={s.right}>
        <div className={s.card}>
          <h2 className={s.cardTitle}>Войти в личный кабинет</h2>
          <p className={s.cardSub}>Введите данные вашего аккаунта</p>
          <form onSubmit={handleSubmit} className={s.form}>
            <div className={s.field}>
              <label>Email</label>
              <input type="email" required placeholder="your@email.com"
                value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
            </div>
            <div className={s.field}>
              <label>Пароль</label>
              <input type="password" required placeholder="••••••••"
                value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} />
            </div>
            <button type="submit" disabled={loading} className={s.submitBtn}>
              {loading ? 'Вход...' : 'Войти'}
            </button>
          </form>
          <p className={s.switchLink}>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
        </div>
      </div>
    </div>
  );
}