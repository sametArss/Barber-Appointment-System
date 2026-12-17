namespace BarberBooking.Business.Caching
{
    public interface IDistributedLockService
    {
        /// <summary>
        /// Belirtilen kaynak anahtarı için dağıtık kilit alır.
        /// Kilit başka bir işlem tarafından tutuluyorsa null döner.
        /// </summary>
        Task<IAsyncDisposable?> AcquireLockAsync(string resourceKey, TimeSpan expiry, CancellationToken ct = default);
    }
}
