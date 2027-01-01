import { authorized } from './serverless';

describe('serverless job authentication', () => {
  const original = process.env.FLOWGATE_JOB_SECRET;
  afterEach(() => {
    if (original === undefined) delete process.env.FLOWGATE_JOB_SECRET;
    else process.env.FLOWGATE_JOB_SECRET = original;
  });

  it('fails closed if the secret is missing', () => {
    delete process.env.FLOWGATE_JOB_SECRET;
    expect(authorized('Bearer undefined')).toBe(false);
  });

  it('requires the exact bearer token', () => {
    process.env.FLOWGATE_JOB_SECRET = 'example';
    expect(authorized()).toBe(false);
    expect(authorized('example')).toBe(false);
    expect(authorized('Bearer examplE')).toBe(false);
    expect(authorized('Bearer example')).toBe(true);
  });
});
