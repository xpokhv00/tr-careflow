import { configure, getConfig } from '@testing-library/react';
import { hasRegisteredTags } from '@ui5/webcomponents-base/dist/CustomElementsRegistry.js';
import { attachBeforeComponentRender } from '@ui5/webcomponents-base/dist/Render.js';

const MAX_FRAME_COUNT = 100;

let renderedComponentCount = 0;

export function waitForUi5(): Promise<void> {
  return getConfig().asyncWrapper(() => undefined);
}

export function installUi5RenderingFlush(): void {
  const { asyncWrapper } = getConfig();

  attachBeforeComponentRender(() => {
    renderedComponentCount += 1;
  });
  configure({
    asyncWrapper: (callback) =>
      asyncWrapper(async () => {
        await flushUi5Rendering();
        const result: unknown = await callback();
        await flushUi5Rendering();
        return result;
      }),
  });
}

// UI5 renders a component in the animation frame after its state changed, and
// a component that appears in that frame renders in the next one. Rendering
// has settled when a whole frame passes without any component being rendered.
async function flushUi5Rendering(): Promise<void> {
  if (!hasRegisteredTags()) {
    return;
  }
  for (let frame = 0; frame < MAX_FRAME_COUNT; frame += 1) {
    const countBeforeFrame = renderedComponentCount;
    await waitForFrame();
    if (countBeforeFrame === renderedComponentCount) {
      return;
    }
  }
}

function waitForFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => window.setTimeout(resolve, 0));
  });
}
