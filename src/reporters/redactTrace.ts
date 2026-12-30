import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { z } from 'zod';

const redacted = '[REDACTED]';

// Rebuild from Playwright protocol metadata. Never copy arbitrary strings, nested
// parameters, snapshots or resources, even if a future release adds more fields.
const context = z.object({
  type: z.literal('context-options'),
  version: z.literal(10),
  origin: z.enum(['library', 'testRunner']),
  browserName: z.enum(['', 'chromium', 'firefox', 'webkit']),
  playwrightVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  platform: z.enum(['win32', 'darwin', 'linux']),
  wallTime: z.number(),
  monotonicTime: z.number(),
  testTimeout: z.number().optional(),
});

const callId = z.string().regex(/^[a-zA-Z0-9_-]+@\d+$/);
const before = z.object({
  type: z.literal('before'),
  callId,
  parentId: callId.optional(),
  startTime: z.number(),
  class: z.string().regex(/^\w+$/),
  method: z.string().regex(/^[\w.:]+$/),
});
const after = z.object({ type: z.literal('after'), callId, endTime: z.number() });

const resource = z.object({
  startedDateTime: z.iso.datetime(),
  time: z.number(),
  _monotonicTime: z.number(),
  request: z.object({
    method: z
      .enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'OTHER'])
      .catch('OTHER'),
  }),
  response: z.object({ status: z.number() }),
  timings: z.object({ send: z.number(), wait: z.number(), receive: z.number() }),
});

function networkEvent(value: unknown) {
  const entry = resource.parse(value);
  const empty = { headers: [], cookies: [], headersSize: -1, bodySize: -1, httpVersion: '' };
  return {
    type: 'resource-snapshot',
    snapshot: {
      ...entry,
      request: { ...entry.request, ...empty, url: 'https://redacted.invalid/', queryString: [] },
      response: {
        ...entry.response,
        ...empty,
        statusText: '',
        redirectURL: '',
        content: { size: -1, mimeType: 'application/octet-stream' },
      },
      cache: {},
    },
  };
}

function safeEvent(event: Record<string, unknown>) {
  switch (event.type) {
    case 'context-options':
      return { ...context.parse(event), options: {}, sdkLanguage: 'javascript' };
    case 'before': {
      const action = before.parse(event);
      return { ...action, title: `${action.class}.${action.method}`, params: {} };
    }
    case 'after':
      return {
        ...after.parse(event),
        error: event.error ? { name: 'Error', message: redacted } : undefined,
      };
    case 'error':
      return { type: 'error', message: redacted, stack: [] };
    case 'resource-snapshot':
      return networkEvent(event.snapshot);
    default:
      return undefined;
  }
}

export function redactTrace(input: Uint8Array): Uint8Array {
  const files = unzipSync(input, {
    filter: ({ name }) => /^(?:test|(?:\d+-)?trace)\.(?:trace|network)$/.test(name),
  });
  if (!files['test.trace']) throw new Error('Missing Playwright test trace');

  const output: Record<string, Uint8Array> = {};
  for (const [name, data] of Object.entries(files)) {
    const lines: string[] = [];
    for (const line of strFromU8(data).split('\n')) {
      if (!line) continue;
      const event = safeEvent(JSON.parse(line) as Record<string, unknown>);
      if (!event) continue;
      if (!lines.length && name.endsWith('.trace') && event.type !== 'context-options') {
        throw new Error('Unsupported Playwright trace format');
      }
      lines.push(JSON.stringify(event));
    }
    if (name.endsWith('.trace') && !lines.length) throw new Error('Empty Playwright trace');
    output[name] = strToU8(lines.join('\n'));
  }
  return zipSync(output);
}
