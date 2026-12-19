using BarberBooking.Shared.DTOs.Appointments;
using BarberBooking.Shared.DTOs.Customer;
using BarberBooking.Shared.DTOs.Customers;
using FluentValidation;

namespace BarberBooking.Business.ValidationRules.Domain
{
    public class CancelAppointmentRequestValidator : AbstractValidator<CancelAppointmentRequestDto>
    {
        public CancelAppointmentRequestValidator()
        {
            RuleFor(x => x.AppointmentId)
                .NotEmpty().WithMessage("Randevu kimliği zorunludur.");

            RuleFor(x => x.Reason)
                .MaximumLength(500).WithMessage("İptal nedeni en fazla 500 karakter olabilir.");
        }
    }

    public class UpdateProfileRequestValidator : AbstractValidator<UpdateProfileRequestDto>
    {
        public UpdateProfileRequestValidator()
        {
            RuleFor(x => x.FirstName)
                .NotEmpty().WithMessage("Ad alanı zorunludur.")
                .MaximumLength(50).WithMessage("Ad 50 karakterden uzun olamaz.");

            RuleFor(x => x.LastName)
                .NotEmpty().WithMessage("Soyad alanı zorunludur.")
                .MaximumLength(50).WithMessage("Soyad 50 karakterden uzun olamaz.");

            RuleFor(x => x.PhoneNumber)
                .NotEmpty().WithMessage("Telefon numarası zorunludur.")
                .Matches(@"^(05|\+905)[0-9]{9}$").WithMessage("Geçerli bir Türkiye telefon numarası giriniz.");
        }
    }

    public class ChangePasswordRequestValidator : AbstractValidator<ChangePasswordRequestDto>
    {
        public ChangePasswordRequestValidator()
        {
            RuleFor(x => x.CurrentPassword)
                .NotEmpty().WithMessage("Mevcut şifre zorunludur.");

            RuleFor(x => x.NewPassword)
                .NotEmpty().WithMessage("Yeni şifre zorunludur.")
                .MinimumLength(8).WithMessage("Yeni şifre en az 8 karakter olmalıdır.")
                .Matches(@"[A-Z]").WithMessage("Yeni şifre en az bir büyük harf içermelidir.")
                .Matches(@"[a-z]").WithMessage("Yeni şifre en az bir küçük harf içermelidir.")
                .Matches(@"[0-9]").WithMessage("Yeni şifre en az bir rakam içermelidir.");
        }
    }

    public class CreatePenaltyRequestValidator : AbstractValidator<CreatePenaltyRequestDto>
    {
        public CreatePenaltyRequestValidator()
        {
            RuleFor(x => x.CustomerUserId)
                .NotEmpty().WithMessage("Müşteri kimliği zorunludur.");

            RuleFor(x => x.Note)
                .MaximumLength(500).WithMessage("Ceza notu en fazla 500 karakter olabilir.");
        }
    }
}
