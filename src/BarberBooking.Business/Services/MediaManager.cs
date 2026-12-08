using BarberBooking.DataAccess.Repositories;
using BarberBooking.Entities.Businesses;
using BarberBooking.Entities.Common;
using BarberBooking.Shared.DTOs.Media;
using BarberBooking.Shared.Results;
using Microsoft.EntityFrameworkCore;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace BarberBooking.Business.Services
{
    public class MediaManager : IMediaService
    {
        private const long MaxFileSizeBytes = 5L * 1024 * 1024; // 5 MB
        private const int MaxPhotosPerScope = 10;
        private const int MaxWidthPx = 1600;
        private const int MaxHeightPx = 1600;

        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentTenantService _tenantService;
        private readonly IFileStorageService _storageService;

        public MediaManager(
            IUnitOfWork unitOfWork,
            ICurrentTenantService tenantService,
            IFileStorageService storageService)
        {
            _unitOfWork = unitOfWork;
            _tenantService = tenantService;
            _storageService = storageService;
        }

        public async Task<IDataResult<BusinessMediaDto>> UploadAsync(
            Stream fileStream,
            long fileLength,
            Guid? branchId,
            bool isCover,
            CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return DataResult<BusinessMediaDto>.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            if (fileLength <= 0 || fileLength > MaxFileSizeBytes)
            {
                return DataResult<BusinessMediaDto>.Fail("Dosya boyutu 0'dan büyük ve en fazla 5 MB olmalıdır.", 400);
            }

            // IDOR koruması: Şube gerçekten bu işletmeye mi ait?
            if (branchId.HasValue)
            {
                var ownsBranch = await _unitOfWork.Repository<Branch>().QueryAsNoTracking()
                    .IgnoreQueryFilters()
                    .AnyAsync(b => b.Id == branchId.Value && b.BusinessId == businessId.Value, cancellationToken);

                if (!ownsBranch)
                {
                    return DataResult<BusinessMediaDto>.Fail("Bu şube üzerinde fotoğraf yükleme yetkiniz yok.", 403);
                }
            }

            // Kota kontrolü (şube başı maks 10 veya ortak galeri maks 10)
            var mediaRepo = _unitOfWork.Repository<BusinessMedia>();
            var existingCount = await mediaRepo.QueryAsNoTracking()
                .IgnoreQueryFilters()
                .CountAsync(m => m.BusinessId == businessId.Value && m.BranchId == branchId, cancellationToken);

            if (existingCount >= MaxPhotosPerScope)
            {
                var scopeLabel = branchId.HasValue ? "Bu şube" : "İşletme ortak galerisi";
                return DataResult<BusinessMediaDto>.Fail(
                    $"{scopeLabel} için en fazla {MaxPhotosPerScope} fotoğraf yüklenebilir.", 400);
            }

            // Stream'i belleğe al (maks 5 MB sınırından geçti) ve Magic Bytes kontrolü yap
            using var rawMs = new MemoryStream((int)Math.Min(fileLength, MaxFileSizeBytes));
            await fileStream.CopyToAsync(rawMs, cancellationToken);
            var rawBytes = rawMs.ToArray();

            if (rawBytes.Length == 0 || rawBytes.Length > MaxFileSizeBytes)
            {
                return DataResult<BusinessMediaDto>.Fail("Dosya boyutu geçersiz (maks. 5 MB).", 400);
            }

            if (!HasValidImageMagicBytes(rawBytes))
            {
                return DataResult<BusinessMediaDto>.Fail(
                    "Geçersiz dosya biçimi. Yalnızca gerçek JPEG, PNG veya WebP fotoğraflar kabul edilir.", 400);
            }

            // ImageSharp ile güvenli yeniden kodlama: EXIF/XMP/IPTC temizle + boyutlandır + WebP'ye çevir
            byte[] webpBytes;
            try
            {
                using var image = Image.Load(rawBytes);

                // Tüm metadata (EXIF GPS/kamera bilgileri, ICC, XMP, IPTC) temizlenir
                image.Metadata.ExifProfile = null;
                image.Metadata.IptcProfile = null;
                image.Metadata.XmpProfile = null;

                if (image.Width > MaxWidthPx || image.Height > MaxHeightPx)
                {
                    image.Mutate(x => x.Resize(new ResizeOptions
                    {
                        Mode = ResizeMode.Max,
                        Size = new Size(MaxWidthPx, MaxHeightPx)
                    }));
                }

                using var outMs = new MemoryStream();
                await image.SaveAsWebpAsync(outMs, new WebpEncoder { Quality = 82 }, cancellationToken);
                webpBytes = outMs.ToArray();
            }
            catch
            {
                return DataResult<BusinessMediaDto>.Fail(
                    "Görsel işlenemedi. Lütfen bozuk olmayan bir JPEG, PNG veya WebP dosyası yükleyin.", 400);
            }

            var (publicUrl, storageKey) = await _storageService.SaveWebpAsync(businessId.Value, webpBytes, cancellationToken);

            var shouldBeCover = isCover || existingCount == 0;
            if (shouldBeCover)
            {
                await mediaRepo.Query()
                    .IgnoreQueryFilters()
                    .Where(m => m.BusinessId == businessId.Value && m.BranchId == branchId && m.IsCover)
                    .ExecuteUpdateAsync(s => s.SetProperty(m => m.IsCover, false), cancellationToken);
            }

            var entity = new BusinessMedia
            {
                Id = Guid.NewGuid(),
                BusinessId = businessId.Value,
                BranchId = branchId,
                Url = publicUrl,
                StorageKey = storageKey,
                IsCover = shouldBeCover,
                DisplayOrder = existingCount + 1,
                SizeBytes = webpBytes.LongLength
            };

            await mediaRepo.AddAsync(entity, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return DataResult<BusinessMediaDto>.Ok(Map(entity), "Fotoğraf başarıyla yüklendi.");
        }

        public async Task<IDataResult<IReadOnlyList<BusinessMediaDto>>> GetMyBusinessMediaAsync(
            Guid? branchId = null,
            bool sharedOnly = false,
            CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return DataResult<IReadOnlyList<BusinessMediaDto>>.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            var query = _unitOfWork.Repository<BusinessMedia>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(m => m.BusinessId == businessId.Value);

            if (sharedOnly)
            {
                query = query.Where(m => m.BranchId == null);
            }
            else if (branchId.HasValue)
            {
                query = query.Where(m => m.BranchId == branchId.Value);
            }

            var items = await query
                .OrderByDescending(m => m.IsCover)
                .ThenBy(m => m.DisplayOrder)
                .ThenByDescending(m => m.CreatedAt)
                .ToListAsync(cancellationToken);

            return DataResult<IReadOnlyList<BusinessMediaDto>>.Ok(items.Select(Map).ToList());
        }

        public async Task<IDataResult<IReadOnlyList<BusinessMediaDto>>> GetPublicBranchGalleryAsync(
            Guid branchId,
            CancellationToken cancellationToken = default)
        {
            var branch = await _unitOfWork.Repository<Branch>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(b => b.Id == branchId)
                .Select(b => new { b.Id, b.BusinessId })
                .FirstOrDefaultAsync(cancellationToken);

            if (branch == null)
            {
                return DataResult<IReadOnlyList<BusinessMediaDto>>.Fail("Şube bulunamadı.", 404);
            }

            var items = await _unitOfWork.Repository<BusinessMedia>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(m => m.BusinessId == branch.BusinessId &&
                            (m.BranchId == branch.Id || m.BranchId == null))
                .OrderByDescending(m => m.BranchId != null) // Önce şubenin kendi fotoğrafları
                .ThenByDescending(m => m.IsCover)
                .ThenBy(m => m.DisplayOrder)
                .ThenByDescending(m => m.CreatedAt)
                .ToListAsync(cancellationToken);

            return DataResult<IReadOnlyList<BusinessMediaDto>>.Ok(items.Select(Map).ToList());
        }

        public async Task<IResult> SetCoverAsync(Guid mediaId, CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return Result.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            var mediaRepo = _unitOfWork.Repository<BusinessMedia>();
            var media = await mediaRepo.Query()
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(m => m.Id == mediaId && m.BusinessId == businessId.Value, cancellationToken);

            if (media == null)
            {
                return Result.Fail("Fotoğraf bulunamadı veya yetkiniz yok.", 404);
            }

            await mediaRepo.Query()
                .IgnoreQueryFilters()
                .Where(m => m.BusinessId == businessId.Value && m.BranchId == media.BranchId && m.IsCover)
                .ExecuteUpdateAsync(s => s.SetProperty(m => m.IsCover, false), cancellationToken);

            media.IsCover = true;
            mediaRepo.Update(media);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Ok("Kapak fotoğrafı güncellendi.");
        }

        public async Task<IResult> DeleteAsync(Guid mediaId, CancellationToken cancellationToken = default)
        {
            var businessId = _tenantService.BusinessId;
            if (!businessId.HasValue)
            {
                return Result.Fail("İşletme yetkiniz bulunamadı.", 403);
            }

            var mediaRepo = _unitOfWork.Repository<BusinessMedia>();
            var media = await mediaRepo.Query()
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(m => m.Id == mediaId && m.BusinessId == businessId.Value, cancellationToken);

            if (media == null)
            {
                return Result.Fail("Fotoğraf bulunamadı veya yetkiniz yok.", 404);
            }

            var wasCover = media.IsCover;
            var scopeBranchId = media.BranchId;
            var storageKey = media.StorageKey;

            mediaRepo.Remove(media);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            // Fiziksel dosyayı güvenli şekilde sil
            await _storageService.DeleteAsync(storageKey, cancellationToken);

            // Eğer silinen kapak fotoğrafıysa, aynı kapsamdaki ilk kalan fotoğrafı kapak yap
            if (wasCover)
            {
                var nextCover = await mediaRepo.Query()
                    .IgnoreQueryFilters()
                    .Where(m => m.BusinessId == businessId.Value && m.BranchId == scopeBranchId)
                    .OrderBy(m => m.DisplayOrder)
                    .ThenByDescending(m => m.CreatedAt)
                    .FirstOrDefaultAsync(cancellationToken);

                if (nextCover != null)
                {
                    nextCover.IsCover = true;
                    mediaRepo.Update(nextCover);
                    await _unitOfWork.SaveChangesAsync(cancellationToken);
                }
            }

            return Result.Ok("Fotoğraf silindi.");
        }

        private static bool HasValidImageMagicBytes(byte[] bytes)
        {
            if (bytes.Length < 12) return false;

            // JPEG: FF D8 FF
            if (bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
                return true;

            // PNG: 89 50 4E 47 0D 0A 1A 0A
            if (bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47 &&
                bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A)
                return true;

            // WebP: RIFF....WEBP
            if (bytes[0] == 0x52 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x46 &&
                bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50)
                return true;

            return false;
        }

        private static BusinessMediaDto Map(BusinessMedia m) => new()
        {
            Id = m.Id,
            BusinessId = m.BusinessId,
            BranchId = m.BranchId,
            Url = m.Url,
            IsCover = m.IsCover,
            DisplayOrder = m.DisplayOrder,
            SizeBytes = m.SizeBytes,
            CreatedAt = m.CreatedAt
        };
    }
}
