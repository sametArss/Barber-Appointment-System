namespace BarberBooking.Shared.DTOs.Media
{
    public class BusinessMediaDto
    {
        public Guid Id { get; set; }
        public Guid BusinessId { get; set; }
        public Guid? BranchId { get; set; }
        public string Url { get; set; } = string.Empty;
        public bool IsCover { get; set; }
        public bool IsShared => !BranchId.HasValue;
        public int DisplayOrder { get; set; }
        public long SizeBytes { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
    }
}
