using BarberBooking.Entities.Common;

namespace BarberBooking.Entities.Businesses
{
    public class BusinessMedia : BaseEntity, ITenantEntity
    {
        public Guid BusinessId { get; set; }

        /// <summary>
        /// Null ise tüm şubelerde ortak işletme galerisi; dolu ise ilgili şubeye özel fotoğraf.
        /// </summary>
        public Guid? BranchId { get; set; }

        public required string Url { get; set; }

        public required string StorageKey { get; set; }

        public bool IsCover { get; set; }

        public int DisplayOrder { get; set; }

        public long SizeBytes { get; set; }

        // Navigation Properties
        public Business Business { get; set; } = null!;

        public Branch? Branch { get; set; }
    }
}
