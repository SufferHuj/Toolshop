import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { test, expect } from '@fixtures/index';
import { redactTrace } from '../../src/reporters/redactTrace';

const marker = 'sensitive-probe-value';
const context = {
  type: 'context-options',
  version: 10,
  origin: 'testRunner',
  browserName: 'chromium',
  playwrightVersion: '1.66.1',
  platform: 'linux',
  wallTime: 1000,
  monotonicTime: 100,
  options: { storageState: marker },
};

function events(...rows: unknown[]) {
  return strToU8(rows.map((row) => JSON.stringify(row)).join('\n'));
}

test.describe('Playwright trace redaction', () => {
  test('keeps the action timeline without user data or binary resources', () => {
    const trace = zipSync({
      'test.trace': events(
        context,
        {
          type: 'before',
          callId: 'pw@1',
          class: 'Frame',
          method: 'fill',
          startTime: 123,
          title: marker,
          params: { value: marker },
        },
        { type: 'after', callId: 'pw@1', endTime: 145, result: marker, error: { message: marker } },
        { type: 'console', text: marker },
        { type: 'frame-snapshot', snapshot: { html: marker } },
        { type: 'error', message: marker, stack: [marker] },
        { type: 'unknown', data: marker },
      ),
      'resources/body': strToU8(marker),
      'attachments/image.png': strToU8(marker),
      'src/test.ts': strToU8(marker),
      'screencast/frame.jpeg': strToU8(marker),
    });
    const files = unzipSync(redactTrace(trace));
    expect(Object.keys(files)).toEqual(['test.trace']);
    const timeline = strFromU8(files['test.trace'] ?? new Uint8Array());
    expect(timeline).toContain('Frame.fill');
    expect(timeline).toContain('"endTime":145');
    expect(timeline).toContain('[REDACTED]');
    expect(timeline).not.toContain(marker);
  });

  test('retains HTTP metadata without URLs, headers, cookies or payloads', () => {
    const trace = zipSync({
      'test.trace': events(context),
      '0-trace.network': events({
        type: 'resource-snapshot',
        snapshot: {
          startedDateTime: '2026-01-01T00:00:00.000Z',
          time: 25,
          _monotonicTime: 120,
          request: {
            method: 'POST',
            url: 'https://example.invalid/?token=' + marker,
            headers: [{ name: 'Authorization', value: 'Bearer ' + marker }],
            cookies: [{ name: 'session', value: marker }],
            postData: { text: marker },
          },
          response: {
            status: 401,
            content: { text: marker },
            redirectURL: marker,
            headers: [{ name: 'Set-Cookie', value: marker }],
          },
          timings: { send: 1, wait: 22, receive: 2 },
        },
      }),
    });
    const files = unzipSync(redactTrace(trace));
    const network = strFromU8(files['0-trace.network'] ?? new Uint8Array());
    expect(network).toContain('"method":"POST"');
    expect(network).toContain('"status":401');
    expect(network).not.toContain(marker);
  });

  test('rejects corrupt and unsupported archives', () => {
    expect(() => redactTrace(strToU8(marker))).toThrow();
    const unsupported = zipSync({ 'test.trace': events({ ...context, version: 999 }) });
    expect(() => redactTrace(unsupported)).toThrow();
  });
});
