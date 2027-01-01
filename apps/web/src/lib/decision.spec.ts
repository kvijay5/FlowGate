import { submitGuidedDecision } from './api';

const session = {
  accessToken: 'token',
  tenant: { id: 'tenant', slug: 'visit-acme-corp-test' },
  user: { id: 'linda' },
};
const pending = {
  id: 'purchase',
  tenantId: 'tenant',
  status: 'IN_PROGRESS',
  steps: [
    { id: 'legal', status: 'IN_REVIEW', assignees: [{ assignedToId: 'linda', status: 'PENDING' }] },
  ],
};
const done = { ...pending, status: 'REJECTED' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const vote = () => submitGuidedDecision('purchase', 'legal', 'REJECT', 'Missing agreement');
const transport = jest.fn();
const original = global.fetch;
beforeEach(() => {
  transport.mockReset();
  global.fetch = transport;
  Object.assign(global, {
    window: {},
    sessionStorage: {
      getItem: (key: string) =>
        key === 'visit_auth' ? JSON.stringify(session) : session.accessToken,
    },
  });
});
afterEach(() => {
  global.fetch = original;
  Reflect.deleteProperty(global, 'window');
  Reflect.deleteProperty(global, 'sessionStorage');
});
it('reconciles a lost response without repeating a committed decision', async () => {
  transport.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(reply(done));
  await expect(vote()).resolves.toEqual(done);
  expect(transport).toHaveBeenCalledTimes(2);
  expect(transport.mock.calls[1][0]).toBe('/api/v1/requests/purchase');
});
it('sends the exact same pending decision through the proxy once', async () => {
  transport
    .mockResolvedValueOnce(reply({}, 504))
    .mockResolvedValueOnce(reply(pending))
    .mockResolvedValueOnce(reply(done));
  await expect(vote()).resolves.toEqual(done);
  expect(transport.mock.calls[2][1].body).toBe(transport.mock.calls[0][1].body);
  expect(transport.mock.calls[2][0]).toBe('/api/v1/requests/purchase/actions');
});
it('checks the stored outcome after a late vote wins a race', async () => {
  transport
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce(reply(pending))
    .mockResolvedValueOnce(reply({}, 409))
    .mockResolvedValueOnce(reply(done));
  await expect(vote()).resolves.toEqual(done);
  expect(transport).toHaveBeenCalledTimes(4);
});
it('never repeats denied decisions', async () => {
  transport.mockResolvedValueOnce(reply({}, 403));
  await expect(vote()).rejects.toMatchObject({ statusCode: 403 });
  expect(transport).toHaveBeenCalledTimes(1);
});
it('never repeats a vote after a change of role', async () => {
  transport.mockRejectedValueOnce(new Error('offline')).mockImplementationOnce(() => {
    sessionStorage.getItem = () => 'other';
    return Promise.resolve(reply(pending));
  });
  await expect(vote()).rejects.toMatchObject({ statusCode: 401 });
  expect(transport).toHaveBeenCalledTimes(2);
});
