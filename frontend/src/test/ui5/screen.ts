import { prettyDOM, queries, waitFor } from '@testing-library/react';
import type {
  ByRoleMatcher,
  ByRoleOptions,
  Matcher,
  MatcherOptions,
  SelectorMatcherOptions,
  waitForOptions,
} from '@testing-library/react';
import {
  cloneComposedTree,
  getQueryScopes,
  isHiddenInComposedTree,
  isInScope,
} from './composedTree';

const ROLE: QueryKind<ByRoleMatcher, ByRoleOptions> = {
  description: 'role',
  queryAllInRoot: queries.queryAllByRole,
  isAccessibilityTree: true,
  matchesShadowHosts: true,
  includesHidden: (options) => options?.hidden === true,
  describeOptions: (options) =>
    options?.name === undefined ? '' : ` and name "${String(options.name)}"`,
};

const LABEL_TEXT: QueryKind<Matcher, SelectorMatcherOptions> = {
  description: 'label text',
  queryAllInRoot: queries.queryAllByLabelText,
  ...getTextKindDefaults(),
};

const TEXT: QueryKind<Matcher, SelectorMatcherOptions> = {
  description: 'text',
  queryAllInRoot: queries.queryAllByText,
  ...getTextKindDefaults(),
};

// A UI5 element repeats attributes such as `placeholder` on the native element
// in its shadow root, and that native element is the one a user deals with.
const PLACEHOLDER_TEXT: QueryKind<Matcher, MatcherOptions> = {
  description: 'placeholder text',
  queryAllInRoot: queries.queryAllByPlaceholderText,
  ...getTextKindDefaults(),
  matchesShadowHosts: false,
};

const DISPLAY_VALUE: QueryKind<Matcher, MatcherOptions> = {
  description: 'display value',
  queryAllInRoot: queries.queryAllByDisplayValue,
  ...getTextKindDefaults(),
  matchesShadowHosts: false,
};

const TITLE: QueryKind<Matcher, MatcherOptions> = {
  description: 'title',
  queryAllInRoot: queries.queryAllByTitle,
  ...getTextKindDefaults(),
  matchesShadowHosts: false,
};

type QueryAllInRoot<Match, Options> = (
  root: HTMLElement,
  matcher: Match,
  options?: Options
) => Array<HTMLElement>;

type QueryKind<Match, Options> = {
  description: string;
  queryAllInRoot: QueryAllInRoot<Match, Options>;
  isAccessibilityTree: boolean;
  matchesShadowHosts: boolean;
  includesHidden: (options: Options | undefined) => boolean;
  describeOptions: (options: Options | undefined) => string;
};

type BoundQuery<Match, Options> = {
  queryAllBy: (matcher: Match, options?: Options) => Array<HTMLElement>;
  queryBy: (matcher: Match, options?: Options) => HTMLElement | null;
  getAllBy: (matcher: Match, options?: Options) => Array<HTMLElement>;
  getBy: (matcher: Match, options?: Options) => HTMLElement;
  findAllBy: (
    matcher: Match,
    options?: Options,
    waitOptions?: waitForOptions
  ) => Promise<Array<HTMLElement>>;
  findBy: (
    matcher: Match,
    options?: Options,
    waitOptions?: waitForOptions
  ) => Promise<HTMLElement>;
};

type NamedQueries<Name extends string, Match, Options> = {
  [
    Method in keyof BoundQuery<Match, Options> as `${Method}${Name}`
  ]: BoundQuery<Match, Options>[Method];
};

type QueryFunction = (...args: Array<never>) => unknown;

type Ui5Queries = NamedQueries<'Role', ByRoleMatcher, ByRoleOptions> &
  NamedQueries<'LabelText', Matcher, SelectorMatcherOptions> &
  NamedQueries<'Text', Matcher, SelectorMatcherOptions> &
  NamedQueries<'PlaceholderText', Matcher, MatcherOptions> &
  NamedQueries<'DisplayValue', Matcher, MatcherOptions> &
  NamedQueries<'Title', Matcher, MatcherOptions>;

export const screen: Ui5Queries = createQueries(document.body);

export function within(element: HTMLElement): Ui5Queries {
  return createQueries(element);
}

function createQueries(container: HTMLElement): Ui5Queries {
  const role = bindQuery(container, ROLE);
  const labelText = bindQuery(container, LABEL_TEXT);
  const text = bindQuery(container, TEXT);
  const placeholderText = bindQuery(container, PLACEHOLDER_TEXT);
  const displayValue = bindQuery(container, DISPLAY_VALUE);
  const title = bindQuery(container, TITLE);

  return {
    queryAllByRole: role.queryAllBy,
    queryByRole: role.queryBy,
    getAllByRole: role.getAllBy,
    getByRole: role.getBy,
    findAllByRole: role.findAllBy,
    findByRole: role.findBy,
    queryAllByLabelText: labelText.queryAllBy,
    queryByLabelText: labelText.queryBy,
    getAllByLabelText: labelText.getAllBy,
    getByLabelText: labelText.getBy,
    findAllByLabelText: labelText.findAllBy,
    findByLabelText: labelText.findBy,
    queryAllByText: text.queryAllBy,
    queryByText: text.queryBy,
    getAllByText: text.getAllBy,
    getByText: text.getBy,
    findAllByText: text.findAllBy,
    findByText: text.findBy,
    queryAllByPlaceholderText: placeholderText.queryAllBy,
    queryByPlaceholderText: placeholderText.queryBy,
    getAllByPlaceholderText: placeholderText.getAllBy,
    getByPlaceholderText: placeholderText.getBy,
    findAllByPlaceholderText: placeholderText.findAllBy,
    findByPlaceholderText: placeholderText.findBy,
    queryAllByDisplayValue: displayValue.queryAllBy,
    queryByDisplayValue: displayValue.queryBy,
    getAllByDisplayValue: displayValue.getAllBy,
    getByDisplayValue: displayValue.getBy,
    findAllByDisplayValue: displayValue.findAllBy,
    findByDisplayValue: displayValue.findBy,
    queryAllByTitle: title.queryAllBy,
    queryByTitle: title.queryBy,
    getAllByTitle: title.getAllBy,
    getByTitle: title.getBy,
    findAllByTitle: title.findAllBy,
    findByTitle: title.findBy,
  };
}

function bindQuery<Match, Options>(
  container: HTMLElement,
  kind: QueryKind<Match, Options>
): BoundQuery<Match, Options> {
  const describe = (matcher: Match, options: Options | undefined): string =>
    `the ${kind.description} "${String(matcher)}"${kind.describeOptions(options)}`;

  const queryAllBy = (
    matcher: Match,
    options?: Options
  ): Array<HTMLElement> => {
    const matches = getQueryScopes(container).flatMap((scope) =>
      kind
        // Testing Library types its containers as HTMLElement but only needs
        // querySelectorAll, which a shadow root has as well.
        .queryAllInRoot(scope.root as HTMLElement, matcher, options)
        .filter((element) => isInScope(element, scope))
    );
    return [...new Set(matches)]
      .filter((element) => kind.matchesShadowHosts || !element.shadowRoot)
      .filter(
        (element) =>
          kind.includesHidden(options) ||
          !isHiddenInComposedTree(element, {
            isAccessibilityTree: kind.isAccessibilityTree,
          })
      );
  };

  const createMissingError = (
    matcher: Match,
    options: Options | undefined,
    caller: QueryFunction
  ): Error =>
    createQueryError(
      `Unable to find an element with ${describe(matcher, options)}.`,
      container,
      caller
    );

  const getOnly = (
    matches: Array<HTMLElement>,
    matcher: Match,
    options: Options | undefined,
    caller: QueryFunction
  ): HTMLElement | undefined => {
    if (matches.length > 1) {
      throw createQueryError(
        `Found ${matches.length} elements with ${describe(matcher, options)}.`,
        container,
        caller
      );
    }
    return matches[0];
  };

  const getAllBy = (matcher: Match, options?: Options): Array<HTMLElement> => {
    const matches = queryAllBy(matcher, options);
    if (matches.length === 0) {
      throw createMissingError(matcher, options, getAllBy);
    }
    return matches;
  };

  const queryBy = (matcher: Match, options?: Options): HTMLElement | null =>
    getOnly(queryAllBy(matcher, options), matcher, options, queryBy) ?? null;

  const getBy = (matcher: Match, options?: Options): HTMLElement => {
    const match = getOnly(
      queryAllBy(matcher, options),
      matcher,
      options,
      getBy
    );
    if (!match) {
      throw createMissingError(matcher, options, getBy);
    }
    return match;
  };

  return {
    queryAllBy,
    queryBy,
    getAllBy,
    getBy,
    findAllBy: (matcher, options, waitOptions) =>
      waitFor(() => getAllBy(matcher, options), waitOptions),
    findBy: (matcher, options, waitOptions) =>
      waitFor(() => getBy(matcher, options), waitOptions),
  };
}

function getTextKindDefaults(): Pick<
  QueryKind<Matcher, MatcherOptions>,
  | 'isAccessibilityTree'
  | 'matchesShadowHosts'
  | 'includesHidden'
  | 'describeOptions'
> {
  return {
    isAccessibilityTree: false,
    matchesShadowHosts: true,
    includesHidden: () => false,
    describeOptions: () => '',
  };
}

function createQueryError(
  message: string,
  container: HTMLElement,
  caller: QueryFunction
): Error {
  const error = new Error(
    `${message}\n\n${prettyDOM(cloneComposedTree(container) as Element)}`
  );
  error.name = 'TestingLibraryElementError';
  Error.captureStackTrace(error, caller);
  return error;
}
