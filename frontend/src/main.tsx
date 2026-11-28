import './index.scss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ui5Ready } from './app/configureUi5';

const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);

if (!rootElement) {
  throw new Error(`Element #${ROOT_ELEMENT_ID} is missing in index.html`);
}

void ui5Ready.then(() =>
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  )
);
