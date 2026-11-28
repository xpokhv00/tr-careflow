import { http, HttpResponse, matchRequestUrl } from 'msw';
import type { HttpHandler, JsonBodyType } from 'msw';

const API_URL_PATTERN = '*/api/v1';
const DEFAULT_MAX_USAGE_COUNT = 1;
const HTTP_OK = 200;
const JSON_CONTENT_TYPE = 'application/json';
const MULTIPART_CONTENT_TYPE = 'multipart/form-data';
const PART_HEADERS_SEPARATOR = '\r\n\r\n';

type MockRequest = {
  query: Record<string, string>;
  body: unknown;
};

type MultipartPart = {
  name: string | undefined;
  fileName: string | undefined;
  content: string;
};

export type MockOptions<Result> = {
  result?: Result;
  errorBody?: JsonBodyType;
  status?: number;
  maxUsageCount?: number;
  onRequest?: (request: MockRequest) => void;
};

type MockEndpoint<Result> = MockOptions<Result> & {
  method: 'get' | 'post' | 'put' | 'delete';
  path: string;
  query?: Record<string, string>;
  createResponse?: () => Response;
};

export function mockEndpoint<Result extends JsonBodyType>({
  method,
  path,
  query = {},
  result,
  errorBody,
  status = HTTP_OK,
  maxUsageCount = DEFAULT_MAX_USAGE_COUNT,
  onRequest,
  createResponse,
}: MockEndpoint<Result>): HttpHandler {
  const urlPattern = `${API_URL_PATTERN}${path}`;
  let usageCount = 0;

  return http[method](
    ({ request }) => {
      const url = new URL(request.url);
      return (
        usageCount < maxUsageCount &&
        matchRequestUrl(url, urlPattern).matches &&
        Object.entries(query).every(
          ([name, value]) => url.searchParams.get(name) === value
        )
      );
    },
    async ({ request }) => {
      usageCount += 1;
      onRequest?.(await toMockRequest(request));
      if (createResponse) {
        return createResponse();
      }
      const body = errorBody ?? result;
      return body === undefined
        ? new HttpResponse(null, { status })
        : HttpResponse.json(body, { status });
    }
  );
}

async function toMockRequest(request: Request): Promise<MockRequest> {
  return {
    query: Object.fromEntries(new URL(request.url).searchParams),
    body: await readBody(request),
  };
}

async function readBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes(JSON_CONTENT_TYPE)) {
    return request.json();
  }
  if (contentType.includes(MULTIPART_CONTENT_TYPE)) {
    return parseMultipart(await request.text(), contentType);
  }
  return undefined;
}

function parseMultipart(
  text: string,
  contentType: string
): Array<MultipartPart> {
  const boundary = contentType.split('boundary=')[1];
  return text
    .split(`--${boundary}`)
    .slice(1, -1)
    .map((part) => {
      const [headers = '', ...content] = part.split(PART_HEADERS_SEPARATOR);
      return {
        name: /\bname="([^"]*)"/.exec(headers)?.[1],
        fileName: /\bfilename="([^"]*)"/.exec(headers)?.[1],
        content: content.join(PART_HEADERS_SEPARATOR).replace(/\r\n$/, ''),
      };
    });
}
