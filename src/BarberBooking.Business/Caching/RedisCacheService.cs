using System.Text.Json;
using Microsoft.Extensions.Logging;
using StackExchange.Redis;

namespace BarberBooking.Business.Caching
{
    public class RedisCacheService : ICacheService
    {
        private readonly IConnectionMultiplexer _redis;
        private readonly ILogger<RedisCacheService> _logger;

        private static readonly JsonSerializerOptions SerializerOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            PropertyNameCaseInsensitive = true
        };

        public RedisCacheService(IConnectionMultiplexer redis, ILogger<RedisCacheService> logger)
        {
            _redis = redis;
            _logger = logger;
        }

        public async Task<T?> GetAsync<T>(string key, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(key))
            {
                return default;
            }

            try
            {
                ct.ThrowIfCancellationRequested();
                var db = _redis.GetDatabase();
                var value = await db.StringGetAsync(key);
                if (value.IsNullOrEmpty)
                {
                    return default;
                }

                return JsonSerializer.Deserialize<T>(value.ToString(), SerializerOptions);
            }
            catch (Exception ex) when (ex is RedisException or TimeoutException)
            {
                _logger.LogWarning(ex, "Redis GET failed for key {CacheKey}. Falling back to database.", key);
                return default;
            }
            catch (JsonException ex)
            {
                _logger.LogWarning(ex, "Redis cache deserialization failed for key {CacheKey}. Removing corrupted entry.", key);
                await RemoveAsync(key, ct);
                return default;
            }
        }

        public async Task SetAsync<T>(string key, T value, TimeSpan? expiry = null, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(key) || value is null)
            {
                return;
            }

            try
            {
                ct.ThrowIfCancellationRequested();
                var db = _redis.GetDatabase();
                var serialized = JsonSerializer.Serialize(value, SerializerOptions);
                await db.StringSetAsync(key, serialized, expiry.HasValue ? new Expiration(expiry.Value) : Expiration.Default);
            }
            catch (Exception ex) when (ex is RedisException or TimeoutException)
            {
                _logger.LogWarning(ex, "Redis SET failed for key {CacheKey}. Continuing without caching.", key);
            }
        }

        public async Task<bool> ExistsAsync(string key, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(key))
            {
                return false;
            }

            try
            {
                ct.ThrowIfCancellationRequested();
                var db = _redis.GetDatabase();
                return await db.KeyExistsAsync(key);
            }
            catch (Exception ex) when (ex is RedisException or TimeoutException)
            {
                _logger.LogWarning(ex, "Redis EXISTS check failed for key {CacheKey}.", key);
                return false;
            }
        }

        public async Task RemoveAsync(string key, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(key))
            {
                return;
            }

            try
            {
                ct.ThrowIfCancellationRequested();
                var db = _redis.GetDatabase();
                await db.KeyDeleteAsync(key);
            }
            catch (Exception ex) when (ex is RedisException or TimeoutException)
            {
                _logger.LogWarning(ex, "Redis DELETE failed for key {CacheKey}.", key);
            }
        }

        public async Task RemoveByPrefixAsync(string prefixKey, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(prefixKey))
            {
                return;
            }

            try
            {
                var db = _redis.GetDatabase();
                var endpoints = _redis.GetEndPoints();
                var pattern = $"{prefixKey}*";

                foreach (var endpoint in endpoints)
                {
                    ct.ThrowIfCancellationRequested();
                    var server = _redis.GetServer(endpoint);
                    if (!server.IsConnected || server.IsReplica)
                    {
                        continue;
                    }

                    var batch = new List<RedisKey>(256);
                    await foreach (var key in server.KeysAsync(database: db.Database, pattern: pattern, pageSize: 250).WithCancellation(ct))
                    {
                        batch.Add(key);
                        if (batch.Count >= 256)
                        {
                            await db.KeyDeleteAsync(batch.ToArray());
                            batch.Clear();
                        }
                    }

                    if (batch.Count > 0)
                    {
                        await db.KeyDeleteAsync(batch.ToArray());
                    }
                }
            }
            catch (Exception ex) when (ex is RedisException or TimeoutException)
            {
                _logger.LogWarning(ex, "Redis SCAN/DELETE failed for prefix {CachePrefix}.", prefixKey);
            }
        }
    }
}
