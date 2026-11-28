import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { BrowserRouter } from 'react-router';
import { AuthProvider } from '../features/Auth/AuthProvider';
import { i18n } from '../i18n/i18n';
import { createQueryClient } from './queryClient';

export const AppProviders: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <AuthProvider>
          <BrowserRouter>{children}</BrowserRouter>
        </AuthProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
};
