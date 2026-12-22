'use client';

import type { FormEvent } from 'react';
import { Button, TextField, TextLink } from '@minirag/ui';
import type { AuthFormProps } from './SignInForm';

export function CreateAccountForm({ onSubmit }: AuthFormProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form method="post" noValidate onSubmit={submit} className="grid gap-[18px]">
      <h2 className="mb-2 font-display text-[27px] leading-tight font-[640] tracking-[-0.018em]">
        Create your account
      </h2>
      <TextField name="name" label="Name" autoComplete="name" />
      <TextField name="email" label="Email" type="email" autoComplete="email" />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters"
      />
      <Button type="submit" wide>
        Create account
      </Button>
      <p className="text-soft">
        Already have an account? <TextLink href="/sign-in">Sign in</TextLink>
      </p>
    </form>
  );
}
