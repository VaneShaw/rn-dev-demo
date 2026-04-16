import { Linking } from 'react-native';

export type DeepLinkSource = 'initial' | 'event';

export type DeepLinkRecord = {
  id: string;
  source: DeepLinkSource;
  url: string;
  receivedAt: string;
  scheme: string;
  host: string;
  path: string;
  fragment: string;
  queryParams: Record<string, string>;
};

export type ParsedDeepLink = Omit<DeepLinkRecord, 'id' | 'source' | 'receivedAt'>;

export type BuildDeepLinkInput = {
  scheme: string;
  host: string;
  path: string;
  queryParamsText: string;
  fragment: string;
};

const MAX_HISTORY = 20;

let installed = false;
let sequence = 0;
let history: DeepLinkRecord[] = [];

const listeners = new Set<() => void>();

export function installDeepLinkCapture() {
  if (installed) {
    return;
  }

  installed = true;

  Linking.getInitialURL()
    .then((url) => {
      if (url) {
        captureDeepLink(url, 'initial');
      }
    })
    .catch(() => {});

  Linking.addEventListener('url', (event) => {
    captureDeepLink(event.url, 'event');
  });
}

export function getDeepLinkHistory() {
  return history;
}

export function subscribeDeepLinkHistory(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function clearDeepLinkHistory() {
  history = [];
  emit();
}

export function parseDeepLinkUrl(input: string): ParsedDeepLink {
  const url = input.trim();
  if (!url) {
    throw new Error('请先输入 Deep Link。');
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('当前链接格式无效，请检查 scheme、host 和 path。');
  }

  return {
    url: parsed.toString(),
    scheme: parsed.protocol.replace(/:$/, ''),
    host: parsed.host,
    path: parsed.pathname || '/',
    fragment: parsed.hash.replace(/^#/, ''),
    queryParams: searchParamsToRecord(parsed.searchParams),
  };
}

export function buildDeepLinkUrl(input: BuildDeepLinkInput): string {
  const scheme = normalizeScheme(input.scheme);
  const host = input.host.trim();
  const rawPath = input.path.trim();
  const queryParams = parseQueryParamsText(input.queryParamsText);
  const fragment = input.fragment.trim();

  if (!host) {
    throw new Error('Host 不能为空，例如 toolbox。');
  }

  const normalizedPath = rawPath
    ? rawPath.startsWith('/')
      ? rawPath
      : `/${rawPath}`
    : '';
  const base = `${scheme}://${host}${normalizedPath}`;
  const withQuery = appendQueryParams(base, queryParams);

  if (!fragment) {
    return withQuery;
  }

  return `${withQuery}#${encodeURIComponent(fragment)}`;
}

function captureDeepLink(url: string, source: DeepLinkSource) {
  try {
    const parsed = parseDeepLinkUrl(url);
    history = [
      {
        id: nextId(),
        source,
        receivedAt: new Date().toISOString(),
        ...parsed,
      },
      ...history,
    ].slice(0, MAX_HISTORY);
    emit();
  } catch {
    history = [
      {
        id: nextId(),
        source,
        url,
        receivedAt: new Date().toISOString(),
        scheme: '',
        host: '',
        path: '',
        fragment: '',
        queryParams: {},
      },
      ...history,
    ].slice(0, MAX_HISTORY);
    emit();
  }
}

function normalizeScheme(value: string) {
  const trimmed = value.trim().replace(/:\/?\/?$/, '');
  if (!trimmed) {
    throw new Error('Scheme 不能为空，例如 awesomeproject。');
  }

  if (!/^[A-Za-z][A-Za-z0-9+.-]*$/.test(trimmed)) {
    throw new Error('Scheme 格式无效，只支持字母开头的标准 URI scheme。');
  }

  return trimmed;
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

function appendQueryParams(url: string, queryParams: Record<string, string>) {
  const entries = Object.entries(queryParams);
  if (entries.length === 0) {
    return url;
  }

  const queryString = entries
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
    )
    .join('&');

  return `${url}?${queryString}`;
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

function emit() {
  listeners.forEach((listener) => {
    listener();
  });
}

function nextId() {
  sequence += 1;
  return `deeplink_${Date.now()}_${sequence}`;
}
