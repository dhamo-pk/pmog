import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';

// Mock google-token module
const mockEnsureFreshToken = vi.fn();
vi.mock('../lib/google-token', () => ({
  ensureFreshToken: (...args: any[]) => mockEnsureFreshToken(...args),
}));

import { requireAuth } from '../middleware/auth';

function mockResponse(): Response {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response;
}

describe('requireAuth middleware', () => {
  let next: NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();
    next = vi.fn();
  });

  it('returns 401 when isAuthenticated is not a function', async () => {
    const req = { isAuthenticated: undefined, user: undefined } as unknown as Request;
    const res = mockResponse();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required. Please sign in.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when isAuthenticated returns false', async () => {
    const req = { isAuthenticated: () => false, user: undefined } as unknown as Request;
    const res = mockResponse();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required. Please sign in.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when user is missing', async () => {
    const req = { isAuthenticated: () => true, user: undefined } as unknown as Request;
    const res = mockResponse();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid session. Please sign in again.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when user has no accessToken', async () => {
    const req = {
      isAuthenticated: () => true,
      user: { id: '1', accessToken: '' },
    } as unknown as Request;
    const res = mockResponse();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid session. Please sign in again.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('calls next() when token refresh succeeds', async () => {
    const req = {
      isAuthenticated: () => true,
      user: { id: '1', accessToken: 'valid-token', refreshToken: 'rt' },
    } as unknown as Request;
    const res = mockResponse();
    mockEnsureFreshToken.mockResolvedValue('valid-token');

    await requireAuth(req, res, next);

    expect(mockEnsureFreshToken).toHaveBeenCalledWith(req);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 401 when token refresh throws', async () => {
    const req = {
      isAuthenticated: () => true,
      user: { id: '1', accessToken: 'expired-token', refreshToken: 'rt' },
    } as unknown as Request;
    const res = mockResponse();
    mockEnsureFreshToken.mockRejectedValue(new Error('invalid_grant'));

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Session expired. Please sign in again.' });
    expect(next).not.toHaveBeenCalled();
  });
});
