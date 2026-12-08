using BarberBooking.Entities.Businesses;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BarberBooking.DataAccess.Configurations
{
    public class BusinessMediaConfiguration : IEntityTypeConfiguration<BusinessMedia>
    {
        public void Configure(EntityTypeBuilder<BusinessMedia> builder)
        {
            builder.ToTable("BusinessMedias");
            builder.HasKey(m => m.Id);

            builder.Property(m => m.Url)
                .IsRequired()
                .HasMaxLength(300);

            builder.Property(m => m.StorageKey)
                .IsRequired()
                .HasMaxLength(300);

            builder.HasIndex(m => new { m.BusinessId, m.BranchId, m.IsCover });

            builder.HasOne(m => m.Business)
                .WithMany()
                .HasForeignKey(m => m.BusinessId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne(m => m.Branch)
                .WithMany()
                .HasForeignKey(m => m.BranchId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
