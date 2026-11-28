import '@ui5/webcomponents-react/dist/Assets.js';
import { setLanguage } from '@ui5/webcomponents-base/dist/config/Language.js';
import { getI18nBundle } from '@ui5/webcomponents-base/dist/i18nBundle.js';
import { DEFAULT_LANGUAGE } from '../i18n/constants';

const UI5_REACT_PACKAGE = '@ui5/webcomponents-react';

// Nothing may render before this settles: UI5 re-renders every mounted
// component when the language switch ends, including those whose own texts
// have not been loaded yet, and such a component fails to render.
export const ui5Ready: Promise<void> = loadUi5Texts();

async function loadUi5Texts(): Promise<void> {
  await setLanguage(DEFAULT_LANGUAGE);
  // The React components of UI5 (AnalyticalTable, ObjectStatus…) would
  // otherwise show their English texts until this bundle arrives.
  await getI18nBundle(UI5_REACT_PACKAGE);
}
