/** The same limit as FILE_MAX_SIZE in the backend. nginx has its own, a little higher. */
const MAX_MB = 50;
/** File endings, with the type that the backend expects. */
const TYPES: Record<string, string> = { pdf: 'application/pdf', txt: 'text/plain' };

export const ACCEPTED = Object.keys(TYPES).map((ending) => `.${ending}`);
export const RULES = `PDF or plain text, up to ${MAX_MB} MB each`;
export const TOO_LARGE = `Larger than ${MAX_MB} MB`;

const endingOf = (name: string) => /\.([^.]+)$/.exec(name)?.[1]?.toLowerCase() ?? '';

/** Why this file can't be added, or nothing when it can. */
export function problemWith({ name, size }: File): string | undefined {
  if (!Object.hasOwn(TYPES, endingOf(name))) return `${name}: only PDF and plain text files work`;
  if (size === 0) return `${name} is empty`;
  if (size > MAX_MB * 1024 * 1024) return `${name} is larger than ${MAX_MB} MB`;
  return undefined;
}

/** The browser takes the type from the computer's settings, which can be missing or different. */
export const withKnownType = (file: File) =>
  new File([file], file.name, { type: TYPES[endingOf(file.name)] });

/** The name as the list shows it. */
export const withoutEnding = (name: string) =>
  Object.hasOwn(TYPES, endingOf(name)) ? name.slice(0, name.lastIndexOf('.')) || name : name;

export function sizeText(bytes: number): string {
  const kilobytes = bytes / 1024;
  if (kilobytes < 1000) return `${Math.max(1, Math.round(kilobytes))} KB`;
  return `${(kilobytes / 1024).toFixed(1)} MB`;
}
