import { hasRegisteredTags } from '@ui5/webcomponents-base/dist/CustomElementsRegistry.js';

// jsdom announces touch support, which makes UI5 render its phone variants:
// pickers and selects would open full-screen dialogs instead of popovers.
// Test files without a UI5 component keep the touch support, because the date
// picker of Carbon closes differently with it and its tests rely on that.
export function pretendToBeDesktopForUi5(): void {
  if (hasRegisteredTags()) {
    Reflect.deleteProperty(window, 'ontouchstart');
  }
}
