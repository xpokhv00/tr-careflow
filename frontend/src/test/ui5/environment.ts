import '@ui5/webcomponents-base/dist/ssr-dom.js';

const TABLE_SIZE_PX = 10_000;
const DESKTOP_SHELL_BAR_SIZE = { inlineSize: 1440, blockSize: 52 } as const;
const LAYOUTS = [
  {
    selector: [
      '[data-component-name="AnalyticalTableContainer"]',
      '[data-component-name="AnalyticalTableBody"]',
    ].join(', '),
    inlineSize: TABLE_SIZE_PX,
    blockSize: TABLE_SIZE_PX,
  },
  { selector: 'ui5-shellbar', ...DESKTOP_SHELL_BAR_SIZE },
] as const;
const LAYOUT_PROPERTIES = [
  ['offsetWidth', 'inlineSize'],
  ['clientWidth', 'inlineSize'],
  ['offsetHeight', 'blockSize'],
  ['clientHeight', 'blockSize'],
] as const;
const LIT_DEV_MODE_WARNING =
  'Lit is in dev mode. Not recommended for production! See https://lit.dev/msg/dev-mode for more information.';
const OPEN_POPOVER_STYLE = '[popover][open] { display: block !important; }';

type Layout = (typeof LAYOUTS)[number];

declare global {
  var litIssuedWarnings: Set<string> | undefined;
}

type LayoutProperty = (typeof LAYOUT_PROPERTIES)[number][0];

class IntersectionObserverStub implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = '';
  readonly scrollMargin = '';
  readonly thresholds = [];
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): Array<IntersectionObserverEntry> {
    return [];
  }
}

window.IntersectionObserver = IntersectionObserverStub;

// Lit, which renders parts of UI5, would announce its development build in
// the output of every test file. It skips a warning it finds in this set.
globalThis.litIssuedWarnings = new Set([LIT_DEV_MODE_WARNING]);

// UI5 renders in animation frames. jsdom runs them 60 times a second, which
// would make every interaction of a test wait for at least one 16 ms frame.
window.requestAnimationFrame = (callback): number =>
  window.setTimeout(() => callback(performance.now()), 0);
window.cancelAnimationFrame = (handle): void => window.clearTimeout(handle);

// jsdom has no layout, so every element measures 0 × 0. Two UI5 components
// decide what to render by their measured size and get one here, nothing else
// does: AnalyticalTable virtualizes rows and columns by the size of its scroll
// containers (they fit every row and column of a test table), and ShellBar
// hides its titles when it is narrow.
LAYOUT_PROPERTIES.forEach(([property, dimension]) => {
  const readOriginal = getLayoutGetter(property);
  Object.defineProperty(HTMLElement.prototype, property, {
    configurable: true,
    get(this: HTMLElement): number {
      return findLayout(this)?.[dimension] ?? readOriginal?.call(this) ?? 0;
    },
  });
});

const { getBoundingClientRect } = Element.prototype;

Element.prototype.getBoundingClientRect = function (this: Element): DOMRect {
  const layout = findLayout(this);
  return layout
    ? new DOMRect(0, 0, layout.inlineSize, layout.blockSize)
    : getBoundingClientRect.call(this);
};

// jsdom hides every element with a `popover` attribute and never shows it,
// because it does not keep track of open popovers. UI5 dialogs and popovers
// are such elements; an open one carries the `open` attribute.
const popoverStyle = document.createElement('style');
popoverStyle.textContent = OPEN_POPOVER_STYLE;
document.head.append(popoverStyle);

function findLayout(element: Element): Layout | undefined {
  return LAYOUTS.find(({ selector }) => element.matches(selector));
}

function getLayoutGetter(
  property: LayoutProperty
): ((this: HTMLElement) => number) | undefined {
  const descriptor =
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, property) ??
    Object.getOwnPropertyDescriptor(Element.prototype, property);
  return descriptor?.get;
}
