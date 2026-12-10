import { z } from 'zod';
import './jitless';

describe('zod jitless config', () => {
  it('SEG-06 turns off the eval probe that strict CSPs report as a violation', () => {
    expect(z.config().jitless).toBe(true);
  });

  it('keeps validating objects without the compiled fast path', () => {
    const schema = z.object({ name: z.string().min(1) });

    expect(schema.safeParse({ name: 'Ana' }).success).toBe(true);
    expect(schema.safeParse({ name: '' }).success).toBe(false);
  });
});
