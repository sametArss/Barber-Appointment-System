import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import {
  createApiClient,
  type ApiAuthBridge,
  type RefreshAuthResponseDto,
} from '@/core/network/apiClient';

const mockRefreshedDto: RefreshAuthResponseDto = {
  accessToken: 'new-access-token',
  accessTokenExpiresAt: '2026-12-26T00:00:00Z',
  refreshToken: 'new-refresh-token',
  refreshTokenExpiresAt: '2027-01-25T00:00:00Z',
  userId: 'user-1',
  fullName: 'Samet Arslan',
  email: 'samet@example.com',
  phoneNumber: '05551112233',
  roles: ['Customer'],
  businessId: null,
};

function make401(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError('Unauthorized', '401', config, undefined, {
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config,
    data: { success: false, message: 'Unauthorized', statusCode: 401 },
  });
}

describe('createApiClient — Auth & 401 Refresh Queue', () => {
  it('attaches Authorization Bearer token and X-Correlation-ID header', async () => {
    let capturedHeaders: AxiosHeaders | undefined;

    const bridge: ApiAuthBridge = {
      getAccessToken: () => 'initial-token',
      getRefreshToken: () => 'refresh-1',
      onTokensRefreshed: jest.fn(),
      onAuthFailed: jest.fn(),
    };

    const client = createApiClient(bridge, { baseURL: 'http://test.local' });
    client.defaults.adapter = async (config) => {
      capturedHeaders = config.headers;
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await client.get('/api/search/nearby');

    expect(capturedHeaders?.get('Authorization')).toBe('Bearer initial-token');
    expect(capturedHeaders?.get('X-Correlation-ID')).toBeTruthy();
  });

  it('queues concurrent 401 requests and performs only a single token refresh', async () => {
    let accessToken = 'expired-token';
    const onTokensRefreshed = jest.fn((dto: RefreshAuthResponseDto) => {
      accessToken = dto.accessToken;
    });
    const onAuthFailed = jest.fn();

    const refreshExecutor = jest.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return mockRefreshedDto;
    });

    const client = createApiClient(
      {
        getAccessToken: () => accessToken,
        getRefreshToken: () => 'valid-refresh',
        onTokensRefreshed,
        onAuthFailed,
      },
      { baseURL: 'http://test.local', refreshExecutor },
    );

    client.defaults.adapter = async (config) => {
      const auth = config.headers?.get('Authorization');
      if (auth === 'Bearer expired-token') {
        throw make401(config);
      }
      return {
        data: { url: config.url, tokenUsed: auth },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const [r1, r2] = await Promise.all([
      client.get('/api/appointments/my'),
      client.get('/api/notifications/unread-count'),
    ]);

    expect(refreshExecutor).toHaveBeenCalledTimes(1);
    expect(onTokensRefreshed).toHaveBeenCalledTimes(1);
    expect(onAuthFailed).not.toHaveBeenCalled();
    expect(r1.data.tokenUsed).toBe('Bearer new-access-token');
    expect(r2.data.tokenUsed).toBe('Bearer new-access-token');
  });

  it('calls onAuthFailed when refresh token fails', async () => {
    const onAuthFailed = jest.fn();
    const refreshExecutor = jest.fn().mockRejectedValue(new Error('Refresh revoked'));

    const client = createApiClient(
      {
        getAccessToken: () => 'expired-token',
        getRefreshToken: () => 'bad-refresh',
        onTokensRefreshed: jest.fn(),
        onAuthFailed,
      },
      { baseURL: 'http://test.local', refreshExecutor },
    );

    client.defaults.adapter = async (config) => {
      throw make401(config);
    };

    await expect(client.get('/api/customers/me')).rejects.toThrow('Refresh revoked');
    expect(onAuthFailed).toHaveBeenCalledTimes(1);
  });
});
