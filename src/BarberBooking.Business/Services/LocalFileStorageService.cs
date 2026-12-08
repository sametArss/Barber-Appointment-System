using Microsoft.Extensions.Configuration;

namespace BarberBooking.Business.Services
{
    public class LocalFileStorageService : IFileStorageService
    {
        private readonly string _uploadsRoot;

        public LocalFileStorageService(IConfiguration configuration)
        {
            var configuredPath = configuration["Storage:UploadsPath"];
            _uploadsRoot = string.IsNullOrWhiteSpace(configuredPath)
                ? Path.Combine(Directory.GetCurrentDirectory(), "uploads")
                : Path.GetFullPath(configuredPath);

            Directory.CreateDirectory(_uploadsRoot);
        }

        public async Task<(string Url, string StorageKey)> SaveWebpAsync(Guid businessId, byte[] webpBytes, CancellationToken cancellationToken = default)
        {
            var bizFolderName = businessId.ToString("N");
            var fileName = $"{Guid.NewGuid():N}.webp";
            var relativeKey = $"{bizFolderName}/{fileName}";

            var bizDir = Path.Combine(_uploadsRoot, bizFolderName);
            Directory.CreateDirectory(bizDir);

            var fullPath = Path.Combine(bizDir, fileName);
            await File.WriteAllBytesAsync(fullPath, webpBytes, cancellationToken);

            var publicUrl = $"/uploads/{relativeKey}";
            return (publicUrl, relativeKey);
        }

        public Task DeleteAsync(string storageKey, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(storageKey)) return Task.CompletedTask;

            var normalizedKey = storageKey.Replace('/', Path.DirectorySeparatorChar).Replace('\\', Path.DirectorySeparatorChar);
            var fullPath = Path.GetFullPath(Path.Combine(_uploadsRoot, normalizedKey));
            var rootFull = Path.GetFullPath(_uploadsRoot);

            // Path traversal koruması
            if (!fullPath.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase))
            {
                return Task.CompletedTask;
            }

            if (File.Exists(fullPath))
            {
                File.Delete(fullPath);
            }

            return Task.CompletedTask;
        }
    }
}
