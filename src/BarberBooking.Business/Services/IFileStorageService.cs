namespace BarberBooking.Business.Services
{
    public interface IFileStorageService
    {
        Task<(string Url, string StorageKey)> SaveWebpAsync(Guid businessId, byte[] webpBytes, CancellationToken cancellationToken = default);
        Task DeleteAsync(string storageKey, CancellationToken cancellationToken = default);
    }
}
