import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiError } from '@minirag/api-client';
import { cleanValues, EMAIL_NOT_VALID, type Errors } from './validation';

/** What to show: a problem under a field, or a message above the button. */
export interface Problem<Field extends string> {
  errors?: Errors<Field>;
  message?: string;
}

export interface AuthFormOptions<Values extends Record<string, string>> {
  /** Gets the values by field name, without accidental spaces. */
  validate: (values: Values) => Errors<Extract<keyof Values, string>>;
  /** Sends the values, then opens the next screen. */
  send: (values: Values) => Promise<void>;
  /** For errors this form describes in its own words. */
  explain?: (error: ApiError) => Problem<Extract<keyof Values, string>> | undefined;
}

/** What the API refused, by field. Undefined if none of those fields are on the form. */
function refusedFields(error: ApiError, values: Record<string, string>) {
  const onForm = Object.entries(error.fields).filter(([name]) => name in values);
  if (onForm.length === 0) return undefined;
  return Object.fromEntries(
    onForm.map(([name, message]) => [name, name === 'email' ? EMAIL_NOT_VALID : message]),
  );
}

/** What every sign-in form does: check, send, and say what went wrong. */
export function useAuthForm<Values extends Record<string, string>>({
  validate,
  send,
  explain,
}: AuthFormOptions<Values>) {
  type Field = Extract<keyof Values, string>;
  const [problem, setProblem] = useState<Problem<Field>>({});
  const [isPending, setIsPending] = useState(false);
  const isSending = useRef(false);
  /** The form that has just failed, until its first problem has the focus. */
  const failed = useRef<HTMLFormElement>(null);

  // After the errors are on the page, so a screen reader reads them with the field.
  useEffect(() => {
    failed.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    failed.current = null;
  }, [problem]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending.current) return;
    const form = event.currentTarget;
    const fail = (problem: Problem<Field>) => {
      failed.current = form;
      setProblem(problem);
    };

    const values = cleanValues(Object.fromEntries(new FormData(form)) as Values);
    const errors = validate(values);
    if (Object.keys(errors).length > 0) return fail({ errors });

    isSending.current = true;
    setIsPending(true);
    setProblem({});
    try {
      // After a success the form stays pending, because the next screen is opening.
      await send(values);
    } catch (error) {
      isSending.current = false;
      setIsPending(false);
      if (!(error instanceof ApiError)) {
        console.error(error);
        return fail({ message: 'Something went wrong. Try again.' });
      }
      const refused = refusedFields(error, values) as Errors<Field> | undefined;
      fail(explain?.(error) ?? (refused ? { errors: refused } : { message: error.message }));
    }
  };

  /** For the form's onChange. Once a field is edited, its old error says nothing useful. */
  const edit = ({ target }: ChangeEvent<HTMLFormElement>) => {
    const { name } = target as unknown as HTMLInputElement;
    if (!problem.errors || !(name in problem.errors)) return;
    setProblem({ ...problem, errors: { ...problem.errors, [name]: undefined } });
  };

  return {
    errors: problem.errors ?? ({} as Errors<Field>),
    message: problem.message,
    isPending,
    submit,
    edit,
  };
}
