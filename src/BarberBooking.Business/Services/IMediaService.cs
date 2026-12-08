using BarberBooking.Shared.DTOs.Media;
using BarberBooking.Shared.Results;

namespace BarberBooking.Business.Services
{
    public interface IMediaService
    {
        Task<IDataResult<BusinessMediaDto>> UploadAsync(
            Stream fileStream,
            long fileLength,
            Guid? branchId,
            bool isCover,
            CancellationToken cancellationToken = default);

        Task<IDataResult<IReadOnlyList<BusinessMediaDto>>> GetMyBusinessMediaAsync(
            Guid? branchId = null,
            bool sharedOnly = false,
            CancellationToken cancellationToken = default);

        Task<IDataResult<IReadOnlyList<BusinessMediaDto>>> GetPublicBranchGalleryAsync(
            Guid branchId,
            CancellationToken cancellationToken = default);

        Task<IResult> SetCoverAsync(Guid mediaId, CancellationToken cancellationToken = default);

        Task<IResult> DeleteAsync(Guid mediaId, CancellationToken cancellationToken = default);
    }
}
