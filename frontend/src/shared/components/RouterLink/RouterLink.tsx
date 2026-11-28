import { Link } from '@ui5/webcomponents-react/Link';
import type { LinkPropTypes } from '@ui5/webcomponents-react/Link';
import { useHref, useNavigate } from 'react-router';

type RouterLinkProps = {
  to: string;
  accessibleName?: string;
  children: string;
};

type LinkClickDetail = Parameters<
  NonNullable<LinkPropTypes['onClick']>
>[0]['detail'];

export const RouterLink: React.FC<RouterLinkProps> = ({
  to,
  accessibleName,
  children,
}) => {
  const href = useHref(to);
  const navigate = useNavigate();

  return (
    <Link
      href={href}
      accessibleName={accessibleName}
      onClick={(event) => {
        // A click with a modifier key opens the address in a new tab or
        // window; only a plain click stays in the application.
        if (!hasModifierKey(event.detail)) {
          event.preventDefault();
          void navigate(to);
        }
      }}
    >
      {children}
    </Link>
  );
};

function hasModifierKey({
  altKey,
  ctrlKey,
  metaKey,
  shiftKey,
}: LinkClickDetail): boolean {
  return altKey || ctrlKey || metaKey || shiftKey;
}
