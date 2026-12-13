import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../context/ApiContext';

export default function RegisterPage() {
  const api = useApi();
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      signIn(await api.register(form));
      navigate('/', { replace: true });
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      else setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create your account" intro="It takes a minute. Then pick your seats.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" autoComplete="name" required value={form.name} onChange={set('name')} error={fieldErrors.name} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={set('email')}
          error={fieldErrors.email}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters"
          value={form.password}
          onChange={set('password')}
          error={fieldErrors.password}
        />
        {error && (
          <p role="alert" className="rounded-md bg-signal/10 px-3 py-2 text-sm text-signal-dark">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary w-full py-3 text-base" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
