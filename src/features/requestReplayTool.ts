export type RequestSource = 'captured' | 'replay' | 'mock';

export type ReplayEnvironment = {
  id: string;
  label: string;
  baseUrl: string;
  variablesText: string;
};

export type RequestPreset = {
  id: string;
  name: string;
  group: string;
  method: string;
  path: string;
  queryParamsText: string;
  headersText: string;
  bodyText: string;
  environmentId: string;
  useMockResponse: boolean;
  mockResponseText: string;
};

export type CapturedRequestRecord = {
  id: string;
  source: RequestSource;
  method: string;
  url: string;
  path: string;
  headers: Record<string, string>;
  requestBody: string;
  startedAt: string;
  durationMs?: number;
  status?: number;
  responseBody?: string;
  responseHeaders?: Record<string, string>;
  error?: string;
  pending?: boolean;
  environmentId?: string;
};

export type ReplayRequestInput = {
  environmentId: string;
  baseUrl: string;
  variablesText: string;
  method: string;
  path: string;
  queryParamsText: string;
  headersText: string;
  bodyText: string;
  useMockResponse: boolean;
  mockResponseText: string;
};

export type ResolvedReplayRequest = {
  method: string;
  url: string;
  headers: Record<string, string>;
  bodyText: string;
  variables: Record<string, string>;
};

export type SplitReplayUrlResult = {
  path: string;
  queryParamsText: string;
};

export type ImportedCurlRequest = {
  method: string;
  path: string;
  queryParamsText: string;
  headersText: string;
  bodyText: string;
};

const MAX_HISTORY = 80;

export const DEFAULT_REPLAY_ENVIRONMENTS: ReplayEnvironment[] = [
  {
    id: 'dev',
    label: 'Dev',
    baseUrl: 'https://dev-api.example.com',
    variablesText: JSON.stringify(
      {
        token: 'dev-token',
        userId: '42',
      },
      null,
      2,
    ),
  },
  {
    id: 'staging',
    label: 'Staging',
    baseUrl: 'https://staging-api.example.com',
    variablesText: JSON.stringify(
      {
        token: 'staging-token',
        userId: '42',
      },
      null,
      2,
    ),
  },
  {
    id: 'prod',
    label: 'Prod',
    baseUrl: 'https://api.example.com',
    variablesText: JSON.stringify(
      {
        token: 'prod-token',
        userId: '42',
      },
      null,
      2,
    ),
  },
];

export const DEFAULT_REQUEST_PRESETS: RequestPreset[] = [
  {
    id: 'preset_login',
    name: '用户登录',
    group: 'Auth',
    method: 'POST',
    path: '/api/v1/auth/login',
    queryParamsText: '{}',
    headersText: JSON.stringify(
      { 'Content-Type': 'application/json' },
      null,
      2,
    ),
    bodyText: JSON.stringify(
      {
        username: 'demo@example.com',
        password: '123456',
      },
      null,
      2,
    ),
    environmentId: 'dev',
    useMockResponse: false,
    mockResponseText: '',
  },
  {
    id: 'preset_search',
    name: '搜索列表',
    group: 'Search',
    method: 'POST',
    path: '/api/v1/search',
    queryParamsText: JSON.stringify(
      {
        page: 1,
        pageSize: 20,
      },
      null,
      2,
    ),
    headersText: JSON.stringify(
      {
        'Content-Type': 'application/json',
        Authorization: 'Bearer {{token}}',
      },
      null,
      2,
    ),
    bodyText: JSON.stringify(
      {
        keyword: 'codex',
        page: 1,
        pageSize: 20,
      },
      null,
      2,
    ),
    environmentId: 'staging',
    useMockResponse: false,
    mockResponseText: '',
  },
  {
    id: 'preset_mock_user',
    name: '用户详情 Mock',
    group: 'Mock',
    method: 'GET',
    path: '/api/v1/users/{{userId}}',
    queryParamsText: '{}',
    headersText: JSON.stringify(
      {
        Authorization: 'Bearer {{token}}',
      },
      null,
      2,
    ),
    bodyText: '',
    environmentId: 'dev',
    useMockResponse: true,
    mockResponseText: JSON.stringify(
      {
        code: 0,
        message: 'success',
        data: {
          id: 42,
          name: 'Codex Demo',
          role: 'admin',
        },
      },
      null,
      2,
    ),
  },
];

let history: CapturedRequestRecord[] = [];
let installed = false;
let sequence = 0;
let originalFetch: typeof fetch | null = null;

const listeners = new Set<() => void>();

export function installRequestCapture() {
  if (installed) {
    return;
  }

  const globalObject = globalThis as typeof globalThis & {
    fetch?: typeof fetch;
  };

  if (typeof globalObject.fetch !== 'function') {
    return;
  }

  originalFetch = globalObject.fetch.bind(globalObject);
  globalObject.fetch = async (
    input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1],
  ) => {
    const descriptor = normalizeFetchRequest(input, init);

    return captureExecution(descriptor, 'captured', () => {
      if (!originalFetch) {
        throw new Error('当前环境不支持请求抓取。');
      }

      return originalFetch(input, init);
    });
  };

  installed = true;
}

export function getRequestHistory() {
  return history;
}

export function subscribeRequestHistory(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function clearRequestHistory() {
  history = [];
  emit();
}

export function resolveReplayRequest(
  input: Pick<
    ReplayRequestInput,
    | 'baseUrl'
    | 'variablesText'
    | 'method'
    | 'path'
    | 'queryParamsText'
    | 'headersText'
    | 'bodyText'
  >,
): ResolvedReplayRequest {
  const variables = parseVariablesText(input.variablesText);
  const method = input.method.trim().toUpperCase() || 'GET';
  const headers = resolveRecordPlaceholders(
    parseHeadersText(input.headersText),
    variables,
  );
  const url = buildReplayUrl(
    input.baseUrl,
    input.path,
    input.queryParamsText,
    variables,
  );
  const bodyText = allowsRequestBody(method)
    ? resolveTemplateVariables(input.bodyText, variables)
    : '';

  return {
    method,
    url,
    headers,
    bodyText,
    variables,
  };
}

export async function replayRequest(input: ReplayRequestInput) {
  const { method, url, headers, bodyText: requestBody, variables } =
    resolveReplayRequest(input);

  if (input.useMockResponse) {
    pushRecord({
      id: nextId(),
      source: 'mock',
      method,
      url,
      path: extractPath(url),
      headers,
      requestBody,
      startedAt: new Date().toISOString(),
      durationMs: 0,
      status: 200,
      responseBody: resolveTemplateVariables(input.mockResponseText, variables),
      responseHeaders: { 'x-mock-mode': 'true' },
      environmentId: input.environmentId,
      pending: false,
    });
    return;
  }

  if (!originalFetch) {
    throw new Error('当前运行环境还没有可用的 fetch 实现。');
  }

  const descriptor: RequestDescriptor = {
    url,
    method,
    headers,
    bodyText: requestBody,
    environmentId: input.environmentId,
  };

  await captureExecution(descriptor, 'replay', () => {
    const requestInit: RequestInit = {
      method,
      headers,
    };

    if (allowsRequestBody(method) && requestBody) {
      requestInit.body = requestBody;
    }

    return originalFetch!(url, requestInit);
  });
}

export function splitReplayUrlForEditor(
  url: string,
  currentBaseUrl: string,
): SplitReplayUrlResult {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) {
    return {
      path: '/',
      queryParamsText: '{}',
    };
  }

  try {
    const parsedUrl = new URL(trimmedUrl);
    return {
      path: stripBaseUrlFromPath(parsedUrl, currentBaseUrl),
      queryParamsText: toPrettyJson(searchParamsToRecord(parsedUrl.searchParams)),
    };
  } catch {
    const queryIndex = trimmedUrl.indexOf('?');
    const path = queryIndex >= 0 ? trimmedUrl.slice(0, queryIndex) : trimmedUrl;
    const rawQuery = queryIndex >= 0 ? trimmedUrl.slice(queryIndex + 1) : '';

    return {
      path: path || '/',
      queryParamsText: toPrettyJson(searchParamsToRecord(new URLSearchParams(rawQuery))),
    };
  }
}

export function importCurlCommand(
  command: string,
  currentBaseUrl: string,
): ImportedCurlRequest {
  const tokens = tokenizeCurlCommand(command);
  if (tokens.length === 0) {
    throw new Error('请先输入 cURL 命令。');
  }

  const [firstToken, ...restTokens] = tokens;
  if (firstToken !== 'curl') {
    throw new Error('当前文本不是以 curl 开头的命令。');
  }

  let method = 'GET';
  let explicitMethod = false;
  let url = '';
  let useGet = false;
  const headers: Record<string, string> = {};
  const dataParts: string[] = [];

  for (let index = 0; index < restTokens.length; index += 1) {
    const token = restTokens[index];

    if (!token) {
      continue;
    }

    if (token === '-X' || token === '--request') {
      const value = restTokens[index + 1];
      if (!value) {
        throw new Error('cURL 的请求方法参数不完整。');
      }

      method = value.trim().toUpperCase() || 'GET';
      explicitMethod = true;
      index += 1;
      continue;
    }

    if (token.startsWith('--request=')) {
      method = token.slice('--request='.length).trim().toUpperCase() || 'GET';
      explicitMethod = true;
      continue;
    }

    if (token.startsWith('-X') && token.length > 2) {
      method = token.slice(2).trim().toUpperCase() || 'GET';
      explicitMethod = true;
      continue;
    }

    if (token === '--url') {
      const value = restTokens[index + 1];
      if (!value) {
        throw new Error('cURL 缺少 --url 对应的地址。');
      }

      url = value;
      index += 1;
      continue;
    }

    if (token.startsWith('--url=')) {
      url = token.slice('--url='.length);
      continue;
    }

    if (token === '-H' || token === '--header') {
      const value = restTokens[index + 1];
      if (!value) {
        throw new Error('cURL 的请求头参数不完整。');
      }

      applyCurlHeader(headers, value);
      index += 1;
      continue;
    }

    if (token.startsWith('--header=')) {
      applyCurlHeader(headers, token.slice('--header='.length));
      continue;
    }

    if (token.startsWith('-H') && token.length > 2) {
      applyCurlHeader(headers, token.slice(2));
      continue;
    }

    if (
      token === '-d' ||
      token === '--data' ||
      token === '--data-raw' ||
      token === '--data-binary' ||
      token === '--data-ascii' ||
      token === '--data-urlencode'
    ) {
      const value = restTokens[index + 1];
      if (value === undefined) {
        throw new Error('cURL 的请求体参数不完整。');
      }

      dataParts.push(value);
      index += 1;
      continue;
    }

    if (
      token.startsWith('--data=') ||
      token.startsWith('--data-raw=') ||
      token.startsWith('--data-binary=') ||
      token.startsWith('--data-ascii=') ||
      token.startsWith('--data-urlencode=')
    ) {
      const separatorIndex = token.indexOf('=');
      dataParts.push(token.slice(separatorIndex + 1));
      continue;
    }

    if (token.startsWith('-d') && token.length > 2) {
      dataParts.push(token.slice(2));
      continue;
    }

    if (token === '-G' || token === '--get') {
      useGet = true;
      continue;
    }

    if (token === '-I' || token === '--head') {
      method = 'HEAD';
      explicitMethod = true;
      continue;
    }

    if (token === '-b' || token === '--cookie') {
      const value = restTokens[index + 1];
      if (value !== undefined) {
        headers.Cookie = value;
        index += 1;
      }
      continue;
    }

    if (!token.startsWith('-') && !url) {
      url = token;
    }
  }

  if (!url) {
    throw new Error('cURL 命令里没有找到 URL。');
  }

  if (!explicitMethod && dataParts.length > 0 && !useGet) {
    method = 'POST';
  }

  let bodyText = dataParts.join('&');
  if (useGet) {
    const moved = moveCurlDataToQuery(url, bodyText, headers);
    url = moved.url;
    bodyText = moved.bodyText;
    method = 'GET';
  }

  const splitResult = splitReplayUrlForEditor(url, currentBaseUrl);

  return {
    method,
    path: splitResult.path,
    queryParamsText: splitResult.queryParamsText,
    headersText: toPrettyJson(headers),
    bodyText,
  };
}

export function exportCurlCommand(
  input: Pick<
    ReplayRequestInput,
    | 'baseUrl'
    | 'variablesText'
    | 'method'
    | 'path'
    | 'queryParamsText'
    | 'headersText'
    | 'bodyText'
  >,
) {
  const resolved = resolveReplayRequest(input);
  const lines = [
    'curl',
    `--request ${shellQuote(resolved.method)}`,
    `--url ${shellQuote(resolved.url)}`,
    ...Object.entries(resolved.headers).map(
      ([key, value]) => `--header ${shellQuote(`${key}: ${value}`)}`,
    ),
  ];

  if (resolved.bodyText) {
    lines.push(`--data ${shellQuote(resolved.bodyText)}`);
  }

  return `${lines[0]} \\\n  ${lines.slice(1).join(' \\\n  ')}`;
}

function captureExecution(
  request: RequestDescriptor,
  source: RequestSource,
  runner: () => Promise<Response>,
) {
  const startedAt = Date.now();
  const recordId = nextId();

  pushRecord({
    id: recordId,
    source,
    method: request.method,
    url: request.url,
    path: extractPath(request.url),
    headers: request.headers,
    requestBody: request.bodyText,
    startedAt: new Date(startedAt).toISOString(),
    environmentId: request.environmentId,
    pending: true,
  });

  return runner()
    .then(async (response) => {
      const responseBody = await response
        .clone()
        .text()
        .catch(() => '');

      updateRecord(recordId, {
        pending: false,
        status: response.status,
        durationMs: Date.now() - startedAt,
        responseBody,
        responseHeaders: headersToRecord(response.headers),
      });

      return response;
    })
    .catch((error: unknown) => {
      updateRecord(recordId, {
        pending: false,
        durationMs: Date.now() - startedAt,
        error: getErrorMessage(error),
      });
      throw error;
    });
}

function normalizeFetchRequest(
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
): RequestDescriptor {
  let url = '';
  let method = init?.method?.toUpperCase() ?? 'GET';
  let headers = headersToRecord(init?.headers);
  let bodyText = bodyToText(init?.body);

  if (typeof input === 'string') {
    url = input;
  } else if (typeof URL !== 'undefined' && input instanceof URL) {
    url = input.toString();
  } else if (typeof Request !== 'undefined' && input instanceof Request) {
    url = input.url;
    method = init?.method?.toUpperCase() ?? input.method.toUpperCase();
    headers = {
      ...headersToRecord(input.headers),
      ...headers,
    };
  } else {
    url = String(input);
  }

  return {
    url,
    method,
    headers,
    bodyText,
  };
}

function headersToRecord(
  headersInit?:
    | Headers
    | Record<string, string | string[] | undefined>
    | Array<[string, string]>,
): Record<string, string> {
  const result: Record<string, string> = {};

  if (!headersInit) {
    return result;
  }

  if (typeof Headers !== 'undefined' && headersInit instanceof Headers) {
    headersInit.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  if (Array.isArray(headersInit)) {
    headersInit.forEach(([key, value]) => {
      result[key] = value;
    });
    return result;
  }

  Object.entries(headersInit).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      result[key] = value.join(', ');
    } else if (value !== undefined) {
      result[key] = String(value);
    }
  });

  return result;
}

function bodyToText(body: RequestInit['body']): string {
  if (body === undefined || body === null) {
    return '';
  }

  if (typeof body === 'string') {
    return body;
  }

  if (
    typeof URLSearchParams !== 'undefined' &&
    body instanceof URLSearchParams
  ) {
    return body.toString();
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return '[FormData]';
  }

  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    return '[Blob]';
  }

  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
    return '[Binary]';
  }

  return String(body);
}

function applyCurlHeader(
  headers: Record<string, string>,
  headerLine: string,
) {
  const separatorIndex = headerLine.indexOf(':');
  if (separatorIndex <= 0) {
    return;
  }

  const key = headerLine.slice(0, separatorIndex).trim();
  const value = headerLine.slice(separatorIndex + 1).trim();

  if (!key) {
    return;
  }

  headers[key] = value;
}

function parseHeadersText(headersText: string): Record<string, string> {
  const trimmed = headersText.trim();

  if (!trimmed) {
    return {};
  }

  const parsed = JSON.parse(trimmed) as Record<string, unknown>;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('请求头必须是 JSON 对象。');
  }

  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [key, String(value)]),
  );
}

function parseVariablesText(variablesText: string): Record<string, string> {
  const trimmed = variablesText.trim();

  if (!trimmed) {
    return {};
  }

  const parsed = JSON.parse(trimmed) as Record<string, unknown>;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('环境变量必须是 JSON 对象。');
  }

  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [key, String(value)]),
  );
}

function parseQueryParamsText(queryParamsText: string): Record<string, string> {
  const trimmed = queryParamsText.trim();

  if (!trimmed) {
    return {};
  }

  const parsed = JSON.parse(trimmed) as Record<string, unknown>;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Query 参数必须是 JSON 对象。');
  }

  return Object.fromEntries(
    Object.entries(parsed)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => [key, String(value)]),
  );
}

function buildReplayUrl(
  baseUrl: string,
  path: string,
  queryParamsText: string,
  variables: Record<string, string>,
) {
  const trimmedPath = resolveTemplateVariables(path.trim(), variables);
  if (!trimmedPath) {
    throw new Error('请先输入接口路径或完整 URL。');
  }

  const queryParams = resolveRecordPlaceholders(
    parseQueryParamsText(queryParamsText),
    variables,
  );

  if (/^https?:\/\//i.test(trimmedPath)) {
    return appendQueryParams(trimmedPath, queryParams);
  }

  const normalizedBase = baseUrl.trim().replace(/\/+$/g, '');
  if (!normalizedBase) {
    throw new Error('当前环境的 Base URL 不能为空。');
  }

  if (trimmedPath.startsWith('/')) {
    return appendQueryParams(`${normalizedBase}${trimmedPath}`, queryParams);
  }

  return appendQueryParams(`${normalizedBase}/${trimmedPath}`, queryParams);
}

function extractPath(url: string) {
  try {
    const parsed = new URL(url);
    const query = parsed.search || '';
    return `${parsed.pathname}${query}`;
  } catch {
    return url;
  }
}

function allowsRequestBody(method: string) {
  return !['GET', 'HEAD'].includes(method.toUpperCase());
}

function appendQueryParams(url: string, queryParams: Record<string, string>) {
  const entries = Object.entries(queryParams);
  if (entries.length === 0) {
    return url;
  }

  const separator = url.includes('?') ? '&' : '?';
  const queryString = entries
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
    )
    .join('&');

  return `${url}${separator}${queryString}`;
}

function moveCurlDataToQuery(
  url: string,
  bodyText: string,
  headers: Record<string, string>,
) {
  const trimmedBody = bodyText.trim();
  if (!trimmedBody) {
    return {
      url,
      bodyText,
    };
  }

  const contentType = Object.entries(headers).find(([key]) =>
    key.toLowerCase() === 'content-type',
  )?.[1];
  const looksLikeFormData =
    /application\/x-www-form-urlencoded/i.test(contentType ?? '') ||
    (!trimmedBody.startsWith('{') &&
      !trimmedBody.startsWith('[') &&
      trimmedBody.includes('='));

  if (!looksLikeFormData) {
    return {
      url,
      bodyText,
    };
  }

  const queryParams = searchParamsToRecord(new URLSearchParams(trimmedBody));

  return {
    url: appendQueryParams(url, queryParams),
    bodyText: '',
  };
}

function tokenizeCurlCommand(command: string) {
  const normalized = command.replace(/\\\r?\n/g, ' ');
  const tokens: string[] = [];
  let current = '';
  let quote: 'single' | 'double' | null = null;
  let escaping = false;

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index];

    if (escaping) {
      current += char;
      escaping = false;
      continue;
    }

    if (quote === 'single') {
      if (char === "'") {
        quote = null;
      } else {
        current += char;
      }
      continue;
    }

    if (quote === 'double') {
      if (char === '"') {
        quote = null;
        continue;
      }

      if (char === '\\') {
        const nextChar = normalized[index + 1];
        if (
          nextChar === '"' ||
          nextChar === '\\' ||
          nextChar === '$' ||
          nextChar === '`'
        ) {
          current += nextChar;
          index += 1;
          continue;
        }
      }

      current += char;
      continue;
    }

    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    if (char === "'") {
      quote = 'single';
      continue;
    }

    if (char === '"') {
      quote = 'double';
      continue;
    }

    if (char === '\\') {
      escaping = true;
      continue;
    }

    current += char;
  }

  if (quote || escaping) {
    throw new Error('cURL 命令中的引号或转义没有正确闭合。');
  }

  if (current) {
    tokens.push(current);
  }

  return tokens;
}

function searchParamsToRecord(
  searchParams: URLSearchParams,
): Record<string, string> {
  const result: Record<string, string> = {};

  searchParams.forEach((value, key) => {
    if (key in result) {
      result[key] = `${result[key]},${value}`;
      return;
    }

    result[key] = value;
  });

  return result;
}

function stripBaseUrlFromPath(parsedUrl: URL, currentBaseUrl: string) {
  const trimmedBaseUrl = currentBaseUrl.trim();
  const absoluteUrl = `${parsedUrl.origin}${parsedUrl.pathname}`;

  if (!trimmedBaseUrl) {
    return absoluteUrl;
  }

  try {
    const parsedBaseUrl = new URL(trimmedBaseUrl);
    if (parsedBaseUrl.origin !== parsedUrl.origin) {
      return absoluteUrl;
    }

    const basePath = normalizePathname(parsedBaseUrl.pathname);
    const targetPath = normalizePathname(parsedUrl.pathname);

    if (!basePath || basePath === '/') {
      return targetPath || '/';
    }

    if (targetPath === basePath) {
      return '/';
    }

    if (targetPath.startsWith(`${basePath}/`)) {
      return targetPath.slice(basePath.length) || '/';
    }

    return absoluteUrl;
  } catch {
    const normalizedBaseUrl = trimmedBaseUrl.replace(/\/+$/g, '');
    if (absoluteUrl.startsWith(normalizedBaseUrl)) {
      return absoluteUrl.slice(normalizedBaseUrl.length) || '/';
    }

    return absoluteUrl;
  }
}

function normalizePathname(pathname: string) {
  if (!pathname || pathname === '/') {
    return '/';
  }

  return pathname.replace(/\/+$/g, '') || '/';
}

function toPrettyJson(value: Record<string, string>) {
  return JSON.stringify(value, null, 2);
}

function shellQuote(value: string) {
  const escapedSingleQuote = "'\"'\"'";
  return `'${value.replace(/'/g, escapedSingleQuote)}'`;
}

function resolveTemplateVariables(
  text: string,
  variables: Record<string, string>,
) {
  return text.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, rawKey: string) => {
    const key = rawKey.trim();
    return variables[key] ?? '';
  });
}

function resolveRecordPlaceholders(
  input: Record<string, string>,
  variables: Record<string, string>,
) {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      resolveTemplateVariables(value, variables),
    ]),
  );
}

function pushRecord(record: CapturedRequestRecord) {
  history = [record, ...history].slice(0, MAX_HISTORY);
  emit();
}

function updateRecord(
  recordId: string,
  patch: Partial<CapturedRequestRecord>,
) {
  history = history.map((record) =>
    record.id === recordId ? { ...record, ...patch } : record,
  );
  emit();
}

function emit() {
  listeners.forEach((listener) => {
    listener();
  });
}

function nextId() {
  sequence += 1;
  return `req_${Date.now()}_${sequence}`;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return '请求执行失败。';
}

type RequestDescriptor = {
  url: string;
  method: string;
  headers: Record<string, string>;
  bodyText: string;
  environmentId?: string;
};
