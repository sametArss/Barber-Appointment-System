using System.IdentityModel.Tokens.Jwt;
using BarberBooking.Business.Security;
using BarberBooking.Business.ValidationRules.Auth;
using BarberBooking.Entities.Identity;
using BarberBooking.Shared.Configuration;
using BarberBooking.Shared.DTOs.Auth;
using Microsoft.Extensions.Options;
using Xunit;

namespace BarberBooking.Tests
{
    public class SecurityAndValidationTests
    {
        [Fact]
        public void PasswordHasher_ShouldHashAndVerifyCorrectPassword()
        {
            var hasher = new PasswordHasher();
            var hash = hasher.HashPassword("StrongPass123!");

            Assert.True(hasher.VerifyPassword("StrongPass123!", hash));
            Assert.False(hasher.VerifyPassword("WrongPass123!", hash));
        }

        [Fact]
        public void TokenService_ShouldEmitJtiAndBusinessIdClaims()
        {
            var settings = Options.Create(new JwtSettings
            {
                SecretKey = "UnitTest_SuperSecretKey_AtLeast32CharactersLong_2026!",
                Issuer = "BarberBookingAPI",
                Audience = "BarberBookingClient",
                AccessTokenExpirationMinutes = 60,
                RefreshTokenExpirationDays = 7
            });

            var service = new TokenService(settings);
            var businessId = Guid.NewGuid();
            var user = new User
            {
                Id = Guid.NewGuid(),
                FirstName = "Ahmet",
                LastName = "Usta",
                Email = "ahmet@test.com",
                NormalizedEmail = "AHMET@TEST.COM",
                PhoneNumber = "05551112233",
                PasswordHash = "hash"
            };

            var response = service.CreateToken(user, new[] { "BusinessOwner" }, businessId);
            var jwt = new JwtSecurityTokenHandler().ReadJwtToken(response.AccessToken);

            var jti = jwt.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Jti)?.Value;
            var bid = jwt.Claims.FirstOrDefault(c => c.Type == "business_id")?.Value;

            Assert.False(string.IsNullOrWhiteSpace(jti));
            Assert.Equal(businessId.ToString(), bid);
        }

        [Theory]
        [InlineData("Abc123", false)]          // 6 chars - too short
        [InlineData("abcdefgh", false)]        // no upper, no digit
        [InlineData("ABCDEFGH1", false)]       // no lower
        [InlineData("StrongPass1", true)]      // valid 8+ with upper/lower/digit
        public void RegisterRequestValidator_EnforcesStrongPasswordPolicy(string password, bool expectedValid)
        {
            var validator = new RegisterRequestValidator();
            var result = validator.Validate(new RegisterRequestDto
            {
                FirstName = "Test",
                LastName = "User",
                Email = "test@example.com",
                PhoneNumber = "05551234567",
                Password = password
            });

            Assert.Equal(expectedValid, result.IsValid);
        }

        [Fact]
        public void ResetPasswordRequestValidator_RejectsInvalidCodeLength()
        {
            var validator = new ResetPasswordRequestValidator();
            var result = validator.Validate(new ResetPasswordRequestDto
            {
                Email = "test@example.com",
                ResetCode = "123",
                NewPassword = "StrongPassword1"
            });

            Assert.False(result.IsValid);
        }
    }
}
