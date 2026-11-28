import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@ui5/webcomponents-react/ThemeProvider';
import { useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../features/Auth/AuthProvider';
import { i18n } from '../i18n/i18n';
import { ROUTE } from '../routes';

export type ProvidersProps = React.PropsWithChildren<{
  route?: string;
}>;

export const Providers: React.FC<ProvidersProps> = ({
  route = ROUTE.root,
  children,
}) => {
  const [queryClient] = useState(createTestQueryClient);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <AuthProvider>
            <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
          </AuthProvider>
        </I18nextProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}
