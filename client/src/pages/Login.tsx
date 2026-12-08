import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { loginRequestSchema } from '@faze/shared';
import { AuthLayout, FormAlert, PasswordInput } from '../components/auth/AuthLayout.tsx';
import { fieldErrors, focusField } from '../lib/form.ts';
import { Button, Field, Input } from '../components/ui/index.ts';
import { messageOf } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';

export function Login() {
  const { state, login } = useAuth();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (state.status === 'signedIn') return <Navigate to="/profile" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const parsed = loginRequestSchema.safeParse(values);
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      focusField(Object.keys(found)[0] ?? 'email');
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
    } catch (err) {
      setFormError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Log in"
      description="Welcome back. Your matches are waiting."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-accent hover:text-accent-hover">
            Create an account
          </Link>
        </>
      }
    >
      {notice && (
        <FormAlert tone="info" className="mb-5">
          {notice}
        </FormAlert>
      )}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Email" htmlFor="email" error={errors.email}>
          {(p) => (
            <Input
              {...p}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
            />
          )}
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          {(p) => (
            <PasswordInput
              {...p}
              autoComplete="current-password"
              value={values.password}
              onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
            />
          )}
        </Field>
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          busy={submitting}
          busyLabel="Logging in…"
          className="mt-1"
        >
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}
