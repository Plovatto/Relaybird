import { expect, test, type WebSocket } from '@playwright/test';
import { createAccount, openPage, signIn } from './support';

test('RF-DOC-07 the dashboard opens a staff socket for the current organization', async ({
  page,
  request,
}) => {
  const sockets: WebSocket[] = [];
  const joinFrame = new Promise<string>((resolve) => {
    page.on('websocket', (socket) => {
      sockets.push(socket);
      socket.on('framesent', ({ payload }) => {
        const text = typeof payload === 'string' ? payload : payload.toString();
        if (text.includes('"org:join"')) {
          resolve(text);
        }
      });
    });
  });

  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await openPage(page, '/en/app');

  const frame = await joinFrame;

  expect(frame).toMatch(/^42\/staff,\d*\["org:join",\{"orgId":"[0-9a-f-]{36}"\}\]$/);
  expect(sockets.some((socket) => socket.url().includes('/socket.io/'))).toBe(true);
});
