import 'i18next';
import type { DEFAULT_LANGUAGE, DEFAULT_NAMESPACE } from './constants';
import type { RESOURCES } from './resources';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof DEFAULT_NAMESPACE;
    fallbackNS: typeof DEFAULT_NAMESPACE;
    resources: (typeof RESOURCES)[typeof DEFAULT_LANGUAGE];
  }
}
