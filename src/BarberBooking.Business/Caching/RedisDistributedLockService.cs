using Microsoft.Extensions.Logging;
using StackExchange.Redis;

namespace BarberBooking.Business.Caching
{
    public class RedisDistributedLockService : IDistributedLockService
    {
        private readonly IConnectionMultiplexer _redis;
        private readonly ILogger<RedisDistributedLockService> _logger;

        public RedisDistributedLockService(IConnectionMultiplexer redis, ILogger<RedisDistributedLockService> logger)
        {
            _redis = redis;
            _logger = logger;
        }

        public async Task<IAsyncDisposable?> AcquireLockAsync(string resourceKey, TimeSpan expiry, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(resourceKey))
            {
                throw new ArgumentException("Lock resourceKey cannot be null or empty.", nameof(resourceKey));
            }

            var lockToken = Guid.NewGuid().ToString("N");

            try
            {
                ct.ThrowIfCancellationRequested();
                var db = _redis.GetDatabase();
                var acquired = await db.LockTakeAsync(resourceKey, lockToken, expiry);
                if (!acquired)
                {
                    return null;
                }

                return new RedisLockHandle(db, resourceKey, lockToken, _logger);
            }
            catch (Exception ex) when (ex is RedisException or TimeoutException)
            {
                // Graceful Degradation: Redis erişilemezse sistem PostgreSQL exclusion constraint ile çalışmaya devam eder
                _logger.LogWarning(ex, "Redis distributed lock failed for key {LockKey}. Continuing with database-level protection.", resourceKey);
                return NoOpLockHandle.Instance;
            }
        }

        private sealed class RedisLockHandle : IAsyncDisposable
        {
            private readonly IDatabase _db;
            private readonly string _resourceKey;
            private readonly string _lockToken;
            private readonly ILogger _logger;
            private int _disposed;

            public RedisLockHandle(IDatabase db, string resourceKey, string lockToken, ILogger logger)
            {
                _db = db;
                _resourceKey = resourceKey;
                _lockToken = lockToken;
                _logger = logger;
            }

            public async ValueTask DisposeAsync()
            {
                if (Interlocked.Exchange(ref _disposed, 1) != 0)
                {
                    return;
                }

                try
                {
                    await _db.LockReleaseAsync(_resourceKey, _lockToken);
                }
                catch (Exception ex) when (ex is RedisException or TimeoutException)
                {
                    _logger.LogWarning(ex, "Redis lock release failed for key {LockKey}. Lock will auto-expire via TTL.", _resourceKey);
                }
            }
        }

        private sealed class NoOpLockHandle : IAsyncDisposable
        {
            public static readonly NoOpLockHandle Instance = new();
            public ValueTask DisposeAsync() => ValueTask.CompletedTask;
        }
    }
}
