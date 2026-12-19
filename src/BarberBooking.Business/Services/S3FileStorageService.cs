using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BarberBooking.Business.Services
{
    /// <summary>
    /// Cloudflare R2, AWS S3 ve MinIO uyumlu S3 dosya depolama servisi.
    /// Storage:Provider=S3 ve ilgili ortam değişkenleri tanımlandığında otomatik devreye girer.
    /// </summary>
    public sealed class S3FileStorageService : IFileStorageService, IDisposable
    {
        private readonly IAmazonS3 _s3Client;
        private readonly string _bucket;
        private readonly string _publicBaseUrl;
        private readonly ILogger<S3FileStorageService> _logger;

        public S3FileStorageService(IConfiguration configuration, ILogger<S3FileStorageService> logger)
        {
            _logger = logger;

            var endpoint = configuration["Storage:Endpoint"]?.Trim();
            var region = configuration["Storage:Region"]?.Trim();
            _bucket = configuration["Storage:Bucket"]?.Trim()
                ?? throw new InvalidOperationException("Storage:Bucket ayarı S3 sağlayıcısı için zorunludur.");

            var accessKey = configuration["Storage:AccessKey"]?.Trim()
                ?? throw new InvalidOperationException("Storage:AccessKey ayarı S3 sağlayıcısı için zorunludur.");

            var secretKey = configuration["Storage:SecretKey"]?.Trim()
                ?? throw new InvalidOperationException("Storage:SecretKey ayarı S3 sağlayıcısı için zorunludur.");

            var forcePathStyle = !bool.TryParse(configuration["Storage:ForcePathStyle"], out var parsedForcePath)
                || parsedForcePath;

            var config = new AmazonS3Config
            {
                ForcePathStyle = forcePathStyle
            };

            if (!string.IsNullOrWhiteSpace(endpoint))
            {
                config.ServiceURL = endpoint;
                config.AuthenticationRegion = string.IsNullOrWhiteSpace(region) ? "auto" : region;
            }
            else
            {
                config.RegionEndpoint = RegionEndpoint.GetBySystemName(
                    string.IsNullOrWhiteSpace(region) ? "eu-central-1" : region);
            }

            var credentials = new BasicAWSCredentials(accessKey, secretKey);
            _s3Client = new AmazonS3Client(credentials, config);

            var configuredBaseUrl = configuration["Storage:PublicBaseUrl"]?.Trim().TrimEnd('/');
            if (!string.IsNullOrWhiteSpace(configuredBaseUrl))
            {
                _publicBaseUrl = configuredBaseUrl;
            }
            else if (!string.IsNullOrWhiteSpace(endpoint))
            {
                _publicBaseUrl = $"{endpoint.TrimEnd('/')}/{_bucket}";
            }
            else
            {
                var awsRegion = string.IsNullOrWhiteSpace(region) ? "eu-central-1" : region;
                _publicBaseUrl = $"https://{_bucket}.s3.{awsRegion}.amazonaws.com";
            }
        }

        public async Task<(string Url, string StorageKey)> SaveWebpAsync(
            Guid businessId,
            byte[] webpBytes,
            CancellationToken cancellationToken = default)
        {
            var storageKey = $"{businessId:N}/{Guid.NewGuid():N}.webp";

            using var stream = new MemoryStream(webpBytes);
            var request = new PutObjectRequest
            {
                BucketName = _bucket,
                Key = storageKey,
                InputStream = stream,
                ContentType = "image/webp",
                // Cloudflare R2 ve S3 uyumlu servislerde streaming chunked imzalamayı devre dışı bırakır.
                DisablePayloadSigning = true,
                AutoCloseStream = false
            };
            request.Headers.CacheControl = "public, max-age=31536000, immutable";

            await _s3Client.PutObjectAsync(request, cancellationToken);

            var publicUrl = $"{_publicBaseUrl}/{storageKey}";
            return (publicUrl, storageKey);
        }

        public async Task DeleteAsync(string storageKey, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(storageKey)) return;

            var normalizedKey = storageKey.TrimStart('/');
            try
            {
                await _s3Client.DeleteObjectAsync(new DeleteObjectRequest
                {
                    BucketName = _bucket,
                    Key = normalizedKey
                }, cancellationToken);
            }
            catch (AmazonS3Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "S3 nesnesi silinirken hata oluştu (Bucket: {Bucket}, Key: {Key})",
                    _bucket,
                    normalizedKey);
            }
        }

        public void Dispose()
        {
            _s3Client.Dispose();
        }
    }
}
