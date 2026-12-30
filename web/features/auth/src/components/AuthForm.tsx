import type { ReactNode } from 'react';
import { Button, InlineMessage, TextField } from '@minirag/ui';
import type { useAuthForm } from '../model/useAuthForm';

type FormState = Pick<ReturnType<typeof useAuthForm>, 'message' | 'isPending' | 'submit' | 'edit'>;

export interface AuthFormProps {
  heading: string;
  /** Under the heading. */
  intro?: ReactNode;
  /** The button, and what it says while the request is running. */
  action: string;
  pendingAction: string;
  form: FormState;
  /** The fields. */
  children: ReactNode;
  /** Other ways to go, under the button. */
  footer?: ReactNode;
}

/** The parts every form beside the introduction shares. */
export function AuthForm(props: AuthFormProps) {
  const { heading, intro, action, pendingAction, form, children, footer } = props;

  return (
    // The method matters if someone submits before the page is ready: a GET would put
    // the password in the address.
    <form
      method="post"
      noValidate
      onSubmit={form.submit}
      onChange={form.edit}
      className="grid gap-[18px]"
    >
      <div className="mb-2 grid gap-2">
        <h2 className="font-display text-[27px] leading-tight font-[640] tracking-[-0.018em]">
          {heading}
        </h2>
        {intro}
      </div>
      {children}
      {form.message && <InlineMessage tone="error">{form.message}</InlineMessage>}
      <Button type="submit" wide isPending={form.isPending}>
        {form.isPending ? pendingAction : action}
      </Button>
      {footer}
    </form>
  );
}

/** Asks for the email only when the screen before did not. */
export function EmailField({ known, error }: { known: string | null; error?: string }) {
  if (known) return <input type="hidden" name="email" value={known} />;
  return <TextField name="email" label="Email" type="email" autoComplete="email" error={error} />;
}

export function CodeField({ error }: { error?: string }) {
  return (
    <TextField
      name="code"
      label="Code"
      inputMode="numeric"
      autoComplete="one-time-code"
      error={error}
    />
  );
}
