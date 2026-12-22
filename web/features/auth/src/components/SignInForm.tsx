'use client';

import type { FormEvent } from 'react';
import { Button, TextField, TextLink } from '@minirag/ui';

export interface AuthFormProps {
  /** The design only: nothing is checked or sent yet. */
  onSubmit: () => void;
}

export function SignInForm({ onSubmit }: AuthFormProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form method="post" noValidate onSubmit={submit} className="grid gap-[18px]">
      <h2 className="mb-2 font-display text-[27px] leading-tight font-[640] tracking-[-0.018em]">
        Welcome back
      </h2>
      <TextField name="email" label="Email" type="email" autoComplete="email" />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" />
      <Button type="submit" wide>
        Sign in
      </Button>
      <p className="text-soft">
        New here? <TextLink href="/create-account">Create an account</TextLink>
      </p>
    </form>
  );
}
