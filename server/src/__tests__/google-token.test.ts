import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request } from 'express';

// Mock googleapis before importing the module under test
const mockRefreshAccessToken = vi.fn();
vi.mock('googleapis', () => {
  class MockOAuth2 {
    setCredentials = vi.fn();
    refreshAccessToken = mockRefreshAccessToken;
  }
  return {
    google: {
      auth: {
        OAuth2: MockOAuth2,
      },
    },
  };
});

import { ensureFreshToken } from '../lib/google-token';

function mockRequest(user: Partial<Express.User>): Request {
  return { user } as unknown as Request;
}

describe('ensureFreshToken', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
  });

  it('returns existing accessToken when no refreshToken is available', async () => {
    const req = mockRequest({
      accessToken: 'existing-token',
      refreshToken: '',
    });

    const token = await ensureFreshToken(req);
    expect(token).toBe('existing-token');
    expect(mockRefreshAccessToken).not.toHaveBeenCalled();
  });

  it('returns existing accessToken when token is still valid (not expired)', async () => {
    const req = mockRequest({
      accessToken: 'valid-token',
      refreshToken: 'refresh-token',
      tokenExpiry: Date.now() + 30 * 60 * 1000, // 30 min from now (well within buffer)
    });

    const token = await ensureFreshToken(req);
    expect(token).toBe('valid-token');
    expect(mockRefreshAccessToken).not.toHaveBeenCalled();
  });

  it('refreshes token when tokenExpiry is missing (defaults to 0)', async () => {
    const req = mockRequest({
      accessToken: 'old-token',
      refreshToken: 'refresh-token',
      // no tokenExpiry — defaults to 0, which is expired
    });

    mockRefreshAccessToken.mockResolvedValue({
      credentials: {
        access_token: 'new-token',
        expiry_date: Date.now() + 3600 * 1000,
      },
    });

    const token = await ensureFreshToken(req);
    expect(token).toBe('new-token');
    expect((req.user as Express.User).accessToken).toBe('new-token');
  });

  it('refreshes token when it is about to expire (within 5 min buffer)', async () => {
    const req = mockRequest({
      accessToken: 'expiring-token',
      refreshToken: 'refresh-token',
      tokenExpiry: Date.now() + 2 * 60 * 1000, // 2 min from now — within 5 min buffer
    });

    const futureExpiry = Date.now() + 3600 * 1000;
    mockRefreshAccessToken.mockResolvedValue({
      credentials: {
        access_token: 'refreshed-token',
        expiry_date: futureExpiry,
      },
    });

    const token = await ensureFreshToken(req);
    expect(token).toBe('refreshed-token');
    expect((req.user as Express.User).accessToken).toBe('refreshed-token');
    expect((req.user as Express.User).tokenExpiry).toBe(futureExpiry);
  });

  it('falls back to now + 1hr when expiry_date is missing from credentials', async () => {
    const now = Date.now();
    const req = mockRequest({
      accessToken: 'old-token',
      refreshToken: 'refresh-token',
      tokenExpiry: 0,
    });

    mockRefreshAccessToken.mockResolvedValue({
      credentials: {
        access_token: 'new-token',
        expiry_date: null,
      },
    });

    const token = await ensureFreshToken(req);
    expect(token).toBe('new-token');
    // tokenExpiry should be approximately now + 1hr
    const expiry = (req.user as Express.User).tokenExpiry!;
    expect(expiry).toBeGreaterThanOrEqual(now + 3600 * 1000 - 1000);
    expect(expiry).toBeLessThanOrEqual(now + 3600 * 1000 + 1000);
  });

  it('propagates errors when refresh fails', async () => {
    const req = mockRequest({
      accessToken: 'old-token',
      refreshToken: 'refresh-token',
      tokenExpiry: 0,
    });

    mockRefreshAccessToken.mockRejectedValue(new Error('invalid_grant'));

    await expect(ensureFreshToken(req)).rejects.toThrow('invalid_grant');
  });
});
