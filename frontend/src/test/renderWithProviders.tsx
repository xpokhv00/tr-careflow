import { render, renderHook } from '@testing-library/react';
import type { RenderHookResult, RenderResult } from '@testing-library/react';
import type { HttpHandler } from 'msw';
import { sessionStore } from '../api/session';
import type { AuthSession } from '../api/session';
import { Providers } from './Providers';
import type { ProvidersProps } from './Providers';
import { server } from './server';

type RenderOptions = Pick<ProvidersProps, 'route'> & {
  mocks?: Array<HttpHandler>;
  session?: AuthSession;
};

type RenderHookOptions<Props> = RenderOptions & {
  initialProps?: Props;
};

export function renderWithProviders(
  ui: React.ReactElement,
  options: RenderOptions = {}
): RenderResult {
  return render(ui, { wrapper: prepareWrapper(options) });
}

export function renderHookWithProviders<Result, Props = undefined>(
  callback: (props: Props) => Result,
  { initialProps, ...options }: RenderHookOptions<Props> = {}
): RenderHookResult<Result, Props> {
  return renderHook(callback, {
    wrapper: prepareWrapper(options),
    initialProps,
  });
}

function prepareWrapper({
  route,
  mocks = [],
  session,
}: RenderOptions): React.FC<React.PropsWithChildren> {
  server.use(...mocks);
  if (session) {
    sessionStore.set(session);
  }
  const Wrapper: React.FC<React.PropsWithChildren> = ({ children }) => (
    <Providers route={route}>{children}</Providers>
  );
  return Wrapper;
}
