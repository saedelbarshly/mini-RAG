'use client';

import { Link, type LinkProps } from 'react-aria-components';

export type TextLinkProps = Omit<LinkProps, 'className' | 'style'>;

export function TextLink(props: TextLinkProps) {
  return (
    <Link
      {...props}
      className="rounded font-semibold text-accent underline-offset-4 data-hovered:underline"
    />
  );
}
