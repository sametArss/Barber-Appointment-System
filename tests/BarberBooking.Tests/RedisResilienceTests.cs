using BarberBooking.Business.Caching;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using StackExchange.Redis;
using Xunit;

namespace BarberBooking.Tests
{
    public class RedisResilienceTests
    {
        [Fact]
        public async Task RedisCacheService_ShouldDegradeGracefullyOnTimeoutException()
        {
            var dbMock = new Mock<IDatabase>();
            dbMock.Setup(d => d.StringGetAsync(It.IsAny<RedisKey>(), It.IsAny<CommandFlags>()))
                .ThrowsAsync(new TimeoutException("Simulated Redis timeout"));

            var muxMock = new Mock<IConnectionMultiplexer>();
            muxMock.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(dbMock.Object);

            var cache = new RedisCacheService(muxMock.Object, NullLogger<RedisCacheService>.Instance);

            var result = await cache.GetAsync<string>("slots:test");
            Assert.Null(result);
        }

        [Fact]
        public async Task RedisDistributedLockService_ShouldReturnNullWhenLockIsAlreadyHeld()
        {
            var dbMock = new Mock<IDatabase>();
            dbMock.Setup(d => d.LockTakeAsync(
                    It.IsAny<RedisKey>(),
                    It.IsAny<RedisValue>(),
                    It.IsAny<TimeSpan>(),
                    It.IsAny<CommandFlags>()))
                .ReturnsAsync(false);

            var muxMock = new Mock<IConnectionMultiplexer>();
            muxMock.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(dbMock.Object);

            var lockService = new RedisDistributedLockService(muxMock.Object, NullLogger<RedisDistributedLockService>.Instance);

            var handle = await lockService.AcquireLockAsync("lock:appointment:test", TimeSpan.FromSeconds(10));
            Assert.Null(handle);
        }

        [Fact]
        public async Task RedisDistributedLockService_ShouldFallbackToNoOpHandleOnTimeout()
        {
            var dbMock = new Mock<IDatabase>();
            dbMock.Setup(d => d.LockTakeAsync(
                    It.IsAny<RedisKey>(),
                    It.IsAny<RedisValue>(),
                    It.IsAny<TimeSpan>(),
                    It.IsAny<CommandFlags>()))
                .ThrowsAsync(new TimeoutException("Simulated Redis timeout"));

            var muxMock = new Mock<IConnectionMultiplexer>();
            muxMock.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(dbMock.Object);

            var lockService = new RedisDistributedLockService(muxMock.Object, NullLogger<RedisDistributedLockService>.Instance);

            await using var handle = await lockService.AcquireLockAsync("lock:appointment:test", TimeSpan.FromSeconds(10));
            Assert.NotNull(handle);
        }
    }
}
