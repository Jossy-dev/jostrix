import { describe, expect, it, vi } from 'vitest';
import { rotateRuntimePassword, safeQuitRuntimeClient } from './runtime-credentials.js';

describe('rotateRuntimePassword', () => {
  it('uses ACL rotation when supported', async () => {
    const client = {
      call: vi.fn().mockResolvedValue('OK'),
      quit: vi.fn(),
      on: vi.fn(),
    } as const;

    await rotateRuntimePassword(client as any, 'next-secret');

    expect(client.call).toHaveBeenCalledTimes(1);
    expect(client.call).toHaveBeenCalledWith('ACL', 'SETUSER', 'default', 'on', '>next-secret');
  });

  it('falls back to CONFIG when ACL is unavailable', async () => {
    const client = {
      call: vi
        .fn()
        .mockRejectedValueOnce(new Error("ERR unknown command 'ACL'"))
        .mockResolvedValueOnce('OK'),
      quit: vi.fn(),
      on: vi.fn(),
    } as const;

    await rotateRuntimePassword(client as any, 'next-secret');

    expect(client.call).toHaveBeenNthCalledWith(1, 'ACL', 'SETUSER', 'default', 'on', '>next-secret');
    expect(client.call).toHaveBeenNthCalledWith(2, 'CONFIG', 'SET', 'requirepass', 'next-secret');
  });
});

describe('safeQuitRuntimeClient', () => {
  it('swallows shutdown errors', async () => {
    const client = {
      quit: vi.fn().mockRejectedValue(new Error('Connection is closed.')),
    };

    await expect(safeQuitRuntimeClient(client)).resolves.toBeUndefined();
  });
});
