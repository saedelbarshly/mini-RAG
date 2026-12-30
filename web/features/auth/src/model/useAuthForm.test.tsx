import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ApiError } from '@minirag/api-client';
import { TextField } from '@minirag/ui';
import { afterEach, expect, test, vi } from 'vitest';
import { useAuthForm, type AuthFormOptions } from './useAuthForm';

afterEach(cleanup);

type Values = { name: string; email: string };
type Options = AuthFormOptions<Values>;

function Form(props: Partial<Options>) {
  const { errors, message, isPending, submit, edit } = useAuthForm<Values>({
    validate: () => ({}),
    send: async () => {},
    ...props,
  });
  return (
    <form aria-label="form" onSubmit={submit} onChange={edit} noValidate>
      <TextField name="name" label="Name" error={errors.name} />
      <TextField name="email" label="Email" error={errors.email} />
      {message && <p role="alert">{message}</p>}
      <p>{isPending ? 'pending' : 'ready'}</p>
    </form>
  );
}

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const submit = () => act(async () => void fireEvent.submit(screen.getByRole('form')));
const fails = (error: unknown) => vi.fn(() => Promise.reject(error));

test('sends the cleaned values', async () => {
  const send = vi.fn(async () => {});
  render(<Form send={send} />);
  fireEvent.change(field('Name'), { target: { value: ' Sara ' } });
  fireEvent.change(field('Email'), { target: { value: 'sara@example.com ' } });
  await submit();
  expect(send).toHaveBeenCalledExactlyOnceWith({ name: 'Sara', email: 'sara@example.com' });
});

test('a problem stops the request, shows under its field and gets the focus', async () => {
  const send = vi.fn(async () => {});
  render(<Form send={send} validate={() => ({ email: 'Enter your email' })} />);
  await submit();
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByText('Enter your email')).toBeDefined();
  expect(document.activeElement).toBe(field('Email'));
});

test('with two problems the first field gets the focus', async () => {
  render(<Form validate={() => ({ email: 'Enter your email', name: 'Enter your name' })} />);
  await submit();
  expect(document.activeElement).toBe(field('Name'));
});

test('an error goes away when its field is edited, and the cursor stays there', async () => {
  render(<Form validate={() => ({ email: 'Enter your email', name: 'Enter your name' })} />);
  await submit();
  fireEvent.change(field('Name'), { target: { value: 'S' } });
  expect(screen.queryByText('Enter your name')).toBeNull();
  expect(screen.getByText('Enter your email')).toBeDefined();
  expect(document.activeElement).toBe(field('Name'));
});

test('a second press does nothing while the first request is running', async () => {
  const send = vi.fn(() => new Promise<void>(() => {}));
  render(<Form send={send} />);
  await submit();
  await submit();
  expect(send).toHaveBeenCalledTimes(1);
  expect(screen.getByText('pending')).toBeDefined();
});

test('it stays pending after a success, because the next screen is opening', async () => {
  const send = vi.fn(async () => {});
  render(<Form send={send} />);
  await submit();
  await submit();
  expect(send).toHaveBeenCalledTimes(1);
});

test('after a failure it shows why, keeps what was typed and can be sent again', async () => {
  const send = fails(new ApiError('Too many requests.', 429));
  render(<Form send={send} />);
  fireEvent.change(field('Name'), { target: { value: 'Sara' } });
  await submit();
  expect(screen.getByRole('alert').textContent).toBe('Too many requests.');
  expect(field('Name').value).toBe('Sara');
  expect(screen.getByText('ready')).toBeDefined();
  await submit();
  expect(send).toHaveBeenCalledTimes(2);
});

test('the old message is gone while sending again', async () => {
  const send = vi.fn<Options['send']>().mockRejectedValueOnce(new ApiError('No.', 500));
  send.mockReturnValue(new Promise(() => {}));
  render(<Form send={send} />);
  await submit();
  await submit();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('fields the API refuses are marked, in our words where we have them', async () => {
  const fields = { email: 'value is not a valid email address', name: 'Too odd' };
  render(<Form send={fails(new ApiError('Check the fields.', 422, fields))} />);
  await submit();
  expect(screen.getByText('Enter an email like name@example.com')).toBeDefined();
  expect(screen.getByText('Too odd')).toBeDefined();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.activeElement).toBe(field('Name'));
});

test('a refused field that is not on the form becomes a message', async () => {
  render(<Form send={fails(new ApiError('Check the fields.', 422, { username: 'Missing' }))} />);
  await submit();
  expect(screen.getByRole('alert').textContent).toBe('Check the fields.');
});

test('a form can explain an error in its own way', async () => {
  const explain = ({ status }: ApiError) =>
    status === 409 ? { errors: { email: 'This email already has an account' } } : undefined;
  const send = vi
    .fn<Options['send']>()
    .mockRejectedValueOnce(new ApiError('Conflict', 409))
    .mockRejectedValueOnce(new ApiError('Broken', 500));
  render(<Form explain={explain} send={send} />);
  await submit();
  expect(screen.getByText('This email already has an account')).toBeDefined();
  expect(screen.queryByRole('alert')).toBeNull();
  await submit();
  expect(screen.getByRole('alert').textContent).toBe('Broken');
});

test('an unexpected error does not leave the form stuck', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const bug = new TypeError('a bug');
  render(<Form send={fails(bug)} />);
  await submit();
  expect(logged).toHaveBeenCalledWith(bug);
  logged.mockRestore();
  expect(screen.getByRole('alert').textContent).toBe('Something went wrong. Try again.');
  expect(screen.getByText('ready')).toBeDefined();
});
