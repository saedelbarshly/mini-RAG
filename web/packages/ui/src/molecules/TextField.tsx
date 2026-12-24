'use client';

import {
  FieldError,
  Input,
  Label,
  Text,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from 'react-aria-components';

export interface TextFieldProps extends Omit<
  AriaTextFieldProps,
  'className' | 'style' | 'children'
> {
  label: string;
  hint?: string;
  /** Shown under the field and announced with it. Marks the field as invalid. */
  error?: string;
}

export function TextField({ label, hint, error, ...props }: TextFieldProps) {
  return (
    <AriaTextField
      {...props}
      isInvalid={Boolean(error)}
      // The caller decides what is invalid, so an old error never blocks the next submit.
      validationBehavior="aria"
      className="grid gap-1.5"
    >
      <Label className="text-sm font-semibold">{label}</Label>
      <Input className="h-12 w-full rounded-control border border-field bg-raised px-3.5 text-base outline-0 data-focused:border-accent data-focused:shadow-[0_0_0_2px_var(--color-accent)] data-invalid:border-bad" />
      {hint && !error && (
        <Text slot="description" className="text-[13px] text-soft">
          {hint}
        </Text>
      )}
      <FieldError className="text-[13px] font-medium text-bad">{error}</FieldError>
    </AriaTextField>
  );
}
