const UI5_HIDDEN_SELECTOR = [
  'ui5-announcement-area',
  '[popover]:not([open])',
].join(', ');
const TAB_TAG = 'ui5-tab';
const INACCESSIBLE_SELECTOR = '[hidden], [aria-hidden="true"]';
const HIDDEN_DISPLAY = 'none';
const HIDDEN_VISIBILITY = 'hidden';
const SHADOW_ROOT_TAG = 'shadow-root';
const NOT_PRINTED_SELECTOR = 'style, script, ui5-announcement-area';
const VISUALLY_HIDDEN_SELECTOR = [
  '.ui5-hidden-text',
  '[class*="pseudoInvisibleText"]',
  '[class*="hiddenA11yText"]',
].join(', ');

type QueryScope = {
  root: ParentNode;
  only: Element | undefined;
};

type HiddenOptions = {
  isAccessibilityTree: boolean;
};

export function getQueryScopes(container: ParentNode): Array<QueryScope> {
  const scopes: Array<QueryScope> = [];
  const scannedRoots: Array<ParentNode> = [];

  const scan = (root: ParentNode, only: Element | undefined): void => {
    scopes.push({ root, only });
    if (!only) {
      scannedRoots.push(root);
    }
    const elements = only
      ? [only, ...only.querySelectorAll('*')]
      : [...root.querySelectorAll('*')];
    elements.forEach((element) => {
      if (element.shadowRoot) {
        scan(element.shadowRoot, undefined);
      }
      if (element instanceof HTMLSlotElement) {
        element
          .assignedElements()
          .filter(
            (assigned) =>
              !scannedRoots.some((scanned) => scanned.contains(assigned))
          )
          .forEach((assigned) => {
            if (assigned.parentNode) {
              scan(assigned.parentNode, assigned);
            }
          });
      }
    });
  };

  scan(container, undefined);
  if (container instanceof Element && container.shadowRoot) {
    scan(container.shadowRoot, undefined);
  }
  return scopes;
}

export function isInScope(element: Element, { only }: QueryScope): boolean {
  return !only || only === element || only.contains(element);
}

export function isHiddenInComposedTree(
  element: Element,
  { isAccessibilityTree }: HiddenOptions
): boolean {
  for (let node: Node | null = element; node; node = getComposedParent(node)) {
    if (!(node instanceof HTMLElement)) {
      continue;
    }
    if (
      node.matches(UI5_HIDDEN_SELECTOR) ||
      isUnselectedTab(node) ||
      hasHidingInlineStyle(node)
    ) {
      return true;
    }
    if (isAccessibilityTree && node.matches(INACCESSIBLE_SELECTOR)) {
      return true;
    }
  }
  return false;
}

export function getVisibleText(node: Node): string {
  if (node instanceof HTMLSlotElement && node.assignedNodes().length > 0) {
    return node.assignedNodes().map(getVisibleText).join('');
  }
  if (
    node instanceof Element &&
    node.matches(`${NOT_PRINTED_SELECTOR}, ${VISUALLY_HIDDEN_SELECTOR}`)
  ) {
    return '';
  }
  if (node instanceof Element && node.shadowRoot) {
    return getVisibleText(node.shadowRoot);
  }
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  return [...node.childNodes].map(getVisibleText).join('');
}

export function cloneComposedTree(
  node: Node,
  clonedHosts = new Set<Node>()
): Node {
  const clone = node.cloneNode(false);
  if (node instanceof Element && node.shadowRoot) {
    clonedHosts.add(node);
    const shadow = document.createElement(SHADOW_ROOT_TAG);
    appendClones(node.shadowRoot.childNodes, shadow, clonedHosts);
    clone.appendChild(shadow);
  }
  appendClones(node.childNodes, clone, clonedHosts);
  if (node instanceof HTMLSlotElement) {
    const assignedElsewhere = node
      .assignedNodes()
      .filter(({ parentNode }) => !parentNode || !clonedHosts.has(parentNode));
    appendClones(assignedElsewhere, clone, clonedHosts);
  }
  return clone;
}

function getComposedParent(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) {
    return node.assignedSlot;
  }
  if (node instanceof ShadowRoot) {
    return node.host;
  }
  return node.parentNode;
}

// A tab container selects its first tab without marking it as `selected`, so
// the attribute does not tell which tab shows its content.
function isUnselectedTab(element: HTMLElement): boolean {
  return (
    element.localName === TAB_TAG &&
    'effectiveSelected' in element &&
    element.effectiveSelected === false
  );
}

function hasHidingInlineStyle({ style }: HTMLElement): boolean {
  return (
    style.display === HIDDEN_DISPLAY || style.visibility === HIDDEN_VISIBILITY
  );
}

function appendClones(
  nodes: Iterable<Node>,
  target: Node,
  clonedHosts: Set<Node>
): void {
  [...nodes]
    .filter(
      (node) => !(node instanceof Element && node.matches(NOT_PRINTED_SELECTOR))
    )
    .forEach((node) =>
      target.appendChild(cloneComposedTree(node, clonedHosts))
    );
}
