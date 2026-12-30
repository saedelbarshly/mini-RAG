const HOME = '/';
/** Any address works here. It only shows whether a path leaves the site. */
const SITE = 'http://site.invalid';

/** Where to go after sign in. A link to our sign-in page must not lead to another site. */
export function safeReturnPath(value: string | string[] | undefined): string {
  if (typeof value !== 'string' || !value.startsWith('/') || !URL.canParse(value, SITE)) {
    return HOME;
  }
  const { origin, pathname, search, hash } = new URL(value, SITE);
  // A path like /.//example.com becomes //example.com, which is another site.
  if (origin !== SITE || pathname.startsWith('//')) return HOME;
  return pathname + search + hash;
}
