import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerRequestSchema, type RegisterResponse } from '@faze/shared';
import { AuthLayout, FormAlert, PasswordInput } from '../components/auth/AuthLayout.tsx';
import { fieldErrors, focusField } from '../lib/form.ts';
import { Button, Field, Input } from '../components/ui/index.ts';
import { api, ApiError, messageOf } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';

export function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [values, setValues] = useState({ email: '', password: '', displayName: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(name: keyof typeof values, value: string) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const parsed = registerRequestSchema.safeParse(values);
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      focusField(Object.keys(found)[0] ?? 'email');
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await api<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: parsed.data,
      });
      if (res.verificationRequired) {
        const notice = 'Account created. Open the link in your verification email, then log in.';
        navigate('/login', { state: { notice } });
        return;
      }
      // No email step: sign straight in and start on the profile, where matching begins.
      await login(parsed.data.email, parsed.data.password);
      navigate('/profile');
    } catch (err) {
      if (err instanceof ApiError && err.field && err.field in values) {
        setErrors({ [err.field]: err.message });
        focusField(err.field);
      } else setFormError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      description="Set up your profile next and see your ranked matches."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:text-accent-hover">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Email" htmlFor="email" error={errors.email}>
          {(p) => (
            <Input
              {...p}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => update('email', e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          hint="At least 10 characters, with a letter and a number."
          error={errors.password}
        >
          {(p) => (
            <PasswordInput
              {...p}
              autoComplete="new-password"
              value={values.password}
              onChange={(e) => update('password', e.target.value)}
            />
          )}
        </Field>
        <Field label="Display name" htmlFor="displayName" error={errors.displayName}>
          {(p) => (
            <Input
              {...p}
              autoComplete="nickname"
              value={values.displayName}
              onChange={(e) => update('displayName', e.target.value)}
            />
          )}
        </Field>
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          busy={submitting}
          busyLabel="Creating account…"
          className="mt-1"
        >
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
