using System.Security.Cryptography;
using System.Text;
using BarberBooking.Business.Caching;
using BarberBooking.Business.Notifications;
using BarberBooking.Business.Security;
using BarberBooking.DataAccess.Repositories;
using BarberBooking.Entities.Businesses;
using BarberBooking.Entities.Identity;
using BarberBooking.Shared.Configuration;
using BarberBooking.Shared.DTOs.Auth;
using BarberBooking.Shared.Results;
using Google.Apis.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace BarberBooking.Business.Services
{
    public class AuthManager : IAuthService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IPasswordHasher _passwordHasher;
        private readonly ITokenService _tokenService;
        private readonly GoogleAuthSettings _googleAuthSettings;
        private readonly ICacheService _cacheService;
        private readonly IEmailSender _emailSender;
        private readonly ILogger<AuthManager> _logger;

        public AuthManager(
            IUnitOfWork unitOfWork,
            IPasswordHasher passwordHasher,
            ITokenService tokenService,
            IOptions<GoogleAuthSettings> googleAuthOptions,
            ICacheService cacheService,
            IEmailSender emailSender,
            ILogger<AuthManager> logger)
        {
            _unitOfWork = unitOfWork;
            _passwordHasher = passwordHasher;
            _tokenService = tokenService;
            _googleAuthSettings = googleAuthOptions.Value;
            _cacheService = cacheService;
            _emailSender = emailSender;
            _logger = logger;
        }

        public async Task<IDataResult<AuthResponseDto>> RegisterAsync(RegisterRequestDto request, CancellationToken cancellationToken = default)
        {
            var userRepo = _unitOfWork.Repository<User>();

            var emailTrimmed = request.Email.Trim();
            var emailNormalized = emailTrimmed.ToUpperInvariant();

            var exists = await userRepo.AnyAsync(u => u.NormalizedEmail == emailNormalized, cancellationToken);
            if (exists)
            {
                return DataResult<AuthResponseDto>.Fail("Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.", 400);
            }

            var passwordHash = _passwordHasher.HashPassword(request.Password);

            var user = new User
            {
                Id = Guid.NewGuid(),
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = emailTrimmed,
                NormalizedEmail = emailNormalized,
                PhoneNumber = request.PhoneNumber.Trim(),
                PasswordHash = passwordHash,
                IsActive = true
            };

            await userRepo.AddAsync(user, cancellationToken);

            // Varsayılan Customer rolü
            var roleRepo = _unitOfWork.Repository<Role>();
            var customerRole = await roleRepo.FirstOrDefaultAsync(r => r.Name == "Customer", cancellationToken);
            if (customerRole == null)
            {
                customerRole = new Role { Id = Guid.NewGuid(), Name = "Customer" };
                await roleRepo.AddAsync(customerRole, cancellationToken);
            }

            var userRoleRepo = _unitOfWork.Repository<UserRole>();
            await userRoleRepo.AddAsync(new UserRole
            {
                UserId = user.Id,
                RoleId = customerRole.Id
            }, cancellationToken);

            var tokenResponse = _tokenService.CreateToken(user, new[] { customerRole.Name });

            // Refresh token veritabanında hash'lenerek saklanır
            var refreshTokenRepo = _unitOfWork.Repository<RefreshToken>();
            await refreshTokenRepo.AddAsync(new RefreshToken
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                TokenHash = HashToken(tokenResponse.RefreshToken),
                ExpiresAt = tokenResponse.RefreshTokenExpiresAt,
                CreatedAt = DateTime.UtcNow
            }, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return DataResult<AuthResponseDto>.Ok(tokenResponse, "Kayıt işlemi başarıyla tamamlandı.");
        }

        public async Task<IDataResult<AuthResponseDto>> LoginAsync(LoginRequestDto request, CancellationToken cancellationToken = default)
        {
            var userRepo = _unitOfWork.Repository<User>();
            var emailNormalized = request.Email.Trim().ToUpperInvariant();

            var user = await userRepo.Query()
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.NormalizedEmail == emailNormalized, cancellationToken);

            if (user == null || !user.IsActive)
            {
                return DataResult<AuthResponseDto>.Fail("Geçersiz e-posta veya şifre.", 401);
            }

            var nowUtc = DateTimeOffset.UtcNow;
            if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > nowUtc)
            {
                var remainingMin = Math.Max(1, (int)Math.Ceiling((user.LockoutEnd.Value - nowUtc).TotalMinutes));
                return DataResult<AuthResponseDto>.Fail(
                    $"Çok fazla başarısız giriş denemesi. Hesabınız {remainingMin} dakika süreyle kilitlendi.",
                    429);
            }

            var isPasswordValid = _passwordHasher.VerifyPassword(request.Password, user.PasswordHash);
            if (!isPasswordValid)
            {
                user.FailedLoginAttempts++;
                if (user.FailedLoginAttempts >= 5)
                {
                    user.LockoutEnd = nowUtc.AddMinutes(10);
                    user.FailedLoginAttempts = 0;
                }
                userRepo.Update(user);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                return DataResult<AuthResponseDto>.Fail("Geçersiz e-posta veya şifre.", 401);
            }

            if (user.FailedLoginAttempts > 0 || user.LockoutEnd.HasValue)
            {
                user.FailedLoginAttempts = 0;
                user.LockoutEnd = null;
                userRepo.Update(user);
            }

            var roles = user.UserRoles.Select(ur => ur.Role.Name).ToList();

            // İşletme üyeliği kontrolü (Aktif ve en yüksek yetkili rol öncelikli)
            var member = await _unitOfWork.Repository<BusinessMember>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(m => m.UserId == user.Id && m.IsActive)
                .OrderBy(m => m.Role)
                .FirstOrDefaultAsync(cancellationToken);
            Guid? businessId = member?.BusinessId;

            var tokenResponse = _tokenService.CreateToken(user, roles, businessId);

            var refreshTokenRepo = _unitOfWork.Repository<RefreshToken>();
            await refreshTokenRepo.AddAsync(new RefreshToken
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                TokenHash = HashToken(tokenResponse.RefreshToken),
                ExpiresAt = tokenResponse.RefreshTokenExpiresAt,
                CreatedAt = DateTime.UtcNow
            }, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return DataResult<AuthResponseDto>.Ok(tokenResponse, "Giriş başarılı.");
        }

        public async Task<IDataResult<AuthResponseDto>> LoginWithGoogleAsync(GoogleLoginRequestDto request, CancellationToken cancellationToken = default)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.IdToken))
            {
                return DataResult<AuthResponseDto>.Fail("Google kimlik belirteci (IdToken) zorunludur.", 400);
            }

            if (string.IsNullOrWhiteSpace(_googleAuthSettings.ClientId))
            {
                return DataResult<AuthResponseDto>.Fail("Google ile giriş henüz yapılandırılmamış (GoogleAuth:ClientId eksik).", 503);
            }

            GoogleJsonWebSignature.Payload payload;
            try
            {
                var settings = new GoogleJsonWebSignature.ValidationSettings
                {
                    Audience = new[] { _googleAuthSettings.ClientId }
                };
                payload = await GoogleJsonWebSignature.ValidateAsync(request.IdToken.Trim(), settings);
            }
            catch (InvalidJwtException)
            {
                return DataResult<AuthResponseDto>.Fail("Geçersiz veya süresi dolmuş Google oturumu.", 401);
            }
            catch
            {
                return DataResult<AuthResponseDto>.Fail("Google kimlik doğrulaması başarısız oldu.", 401);
            }

            if (!payload.EmailVerified || string.IsNullOrWhiteSpace(payload.Email) || string.IsNullOrWhiteSpace(payload.Subject))
            {
                return DataResult<AuthResponseDto>.Fail("Doğrulanmış bir Google e-posta hesabı gereklidir.", 401);
            }

            var emailTrimmed = payload.Email.Trim();
            var emailNormalized = emailTrimmed.ToUpperInvariant();
            var googleSub = payload.Subject.Trim();
            var userRepo = _unitOfWork.Repository<User>();

            // Önce değişmez GoogleSubjectId ile, yoksa doğrulanmış e-posta ile ara
            var user = await userRepo.Query()
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(
                    u => u.GoogleSubjectId == googleSub || u.NormalizedEmail == emailNormalized,
                    cancellationToken);

            var isNewUser = false;
            List<string> roles;

            if (user != null)
            {
                if (!user.IsActive)
                {
                    return DataResult<AuthResponseDto>.Fail("Hesabınız pasif durumdadır. Lütfen yönetici ile iletişime geçin.", 403);
                }

                var nowUtc = DateTimeOffset.UtcNow;
                if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > nowUtc)
                {
                    var remainingMin = Math.Max(1, (int)Math.Ceiling((user.LockoutEnd.Value - nowUtc).TotalMinutes));
                    return DataResult<AuthResponseDto>.Fail(
                        $"Çok fazla başarısız giriş denemesi. Hesabınız {remainingMin} dakika süreyle kilitlendi.",
                        429);
                }

                roles = user.UserRoles.Select(ur => ur.Role.Name).ToList();

                // Kritik güvenlik kuralı: SystemAdmin hesapları Google OAuth ile giriş yapamaz
                if (roles.Contains("SystemAdmin", StringComparer.OrdinalIgnoreCase))
                {
                    return DataResult<AuthResponseDto>.Fail("SystemAdmin hesapları için Google ile giriş güvenlik gereği kapalıdır.", 403);
                }

                // Hesap ele geçirme koruması: Farklı bir Google hesabıyla önceden bağlanmışsa reddet
                if (!string.IsNullOrEmpty(user.GoogleSubjectId) &&
                    !user.GoogleSubjectId.Equals(googleSub, StringComparison.Ordinal))
                {
                    return DataResult<AuthResponseDto>.Fail("Bu e-posta adresi farklı bir Google hesabıyla ilişkilendirilmiş.", 403);
                }

                if (string.IsNullOrEmpty(user.GoogleSubjectId) || !user.IsEmailVerified || user.FailedLoginAttempts > 0)
                {
                    user.GoogleSubjectId = googleSub;
                    user.IsEmailVerified = true;
                    user.FailedLoginAttempts = 0;
                    user.LockoutEnd = null;
                    userRepo.Update(user);
                }
            }
            else
            {
                isNewUser = true;
                var givenName = string.IsNullOrWhiteSpace(payload.GivenName)
                    ? emailTrimmed.Split('@')[0]
                    : payload.GivenName.Trim();
                var familyName = string.IsNullOrWhiteSpace(payload.FamilyName)
                    ? "-"
                    : payload.FamilyName.Trim();

                // Tahmin edilemez kriptografik rastgele şifre hash'i
                var randomSecret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
                user = new User
                {
                    Id = Guid.NewGuid(),
                    FirstName = givenName,
                    LastName = familyName,
                    Email = emailTrimmed,
                    NormalizedEmail = emailNormalized,
                    PasswordHash = _passwordHasher.HashPassword(randomSecret),
                    GoogleSubjectId = googleSub,
                    IsEmailVerified = true,
                    IsActive = true
                };

                await userRepo.AddAsync(user, cancellationToken);

                var roleRepo = _unitOfWork.Repository<Role>();
                var customerRole = await roleRepo.FirstOrDefaultAsync(r => r.Name == "Customer", cancellationToken);
                if (customerRole == null)
                {
                    customerRole = new Role { Id = Guid.NewGuid(), Name = "Customer" };
                    await roleRepo.AddAsync(customerRole, cancellationToken);
                }

                await _unitOfWork.Repository<UserRole>().AddAsync(new UserRole
                {
                    UserId = user.Id,
                    RoleId = customerRole.Id
                }, cancellationToken);

                roles = new List<string> { customerRole.Name };
            }

            var member = await _unitOfWork.Repository<BusinessMember>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(m => m.UserId == user.Id && m.IsActive)
                .OrderBy(m => m.Role)
                .FirstOrDefaultAsync(cancellationToken);
            Guid? businessId = member?.BusinessId;

            var tokenResponse = _tokenService.CreateToken(user, roles, businessId);

            await _unitOfWork.Repository<RefreshToken>().AddAsync(new RefreshToken
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                TokenHash = HashToken(tokenResponse.RefreshToken),
                ExpiresAt = tokenResponse.RefreshTokenExpiresAt,
                CreatedAt = DateTime.UtcNow
            }, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return DataResult<AuthResponseDto>.Ok(
                tokenResponse,
                isNewUser ? "Google hesabınızla kayıt tamamlandı." : "Google ile giriş başarılı.");
        }

        public async Task<IDataResult<AuthResponseDto>> RefreshTokenAsync(RefreshTokenRequestDto request, CancellationToken cancellationToken = default)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.RefreshToken))
            {
                return DataResult<AuthResponseDto>.Fail("Refresh token zorunludur.", 400);
            }

            var incomingTokenHash = HashToken(request.RefreshToken.Trim());

            var refreshTokenRepo = _unitOfWork.Repository<RefreshToken>();
            var storedToken = await refreshTokenRepo.FirstOrDefaultAsync(
                rt => rt.TokenHash == incomingTokenHash,
                cancellationToken);

            if (storedToken == null || storedToken.ExpiresAt <= DateTime.UtcNow)
            {
                return DataResult<AuthResponseDto>.Fail("Geçersiz veya süresi dolmuş refresh token.", 401);
            }

            // Güvenlik: İptal edilmiş bir refresh token tekrar kullanılırsa (token hırsızlığı şüphesi)
            // kullanıcının tüm aktif oturumlarını anında iptal et (Refresh Token Reuse Detection)
            if (storedToken.RevokedAt != null)
            {
                var nowUtc = DateTime.UtcNow;
                await refreshTokenRepo.Query()
                    .Where(rt => rt.UserId == storedToken.UserId && rt.RevokedAt == null)
                    .ExecuteUpdateAsync(
                        setters => setters.SetProperty(rt => rt.RevokedAt, nowUtc),
                        cancellationToken);

                _logger.LogWarning("Refresh token reuse detected for UserId {UserId}. All active refresh tokens revoked.", storedToken.UserId);
                return DataResult<AuthResponseDto>.Fail("Güvenlik ihlali tespit edildi: İptal edilmiş oturum belirteci tekrar kullanıldı. Tüm oturumlarınız sonlandırıldı.", 401);
            }

            var userRepo = _unitOfWork.Repository<User>();
            var user = await userRepo.Query()
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Id == storedToken.UserId, cancellationToken);

            if (user == null || !user.IsActive)
            {
                return DataResult<AuthResponseDto>.Fail("Kullanıcı bulunamadı veya pasif durumda.", 401);
            }

            // Eski token iptali (Token Rotation)
            storedToken.RevokedAt = DateTime.UtcNow;
            refreshTokenRepo.Update(storedToken);

            var roles = user.UserRoles.Select(ur => ur.Role.Name).ToList();

            var member = await _unitOfWork.Repository<BusinessMember>().QueryAsNoTracking()
                .IgnoreQueryFilters()
                .Where(m => m.UserId == user.Id && m.IsActive)
                .OrderBy(m => m.Role)
                .FirstOrDefaultAsync(cancellationToken);
            Guid? businessId = member?.BusinessId;

            var tokenResponse = _tokenService.CreateToken(user, roles, businessId);

            // Yeni token kaydı
            await refreshTokenRepo.AddAsync(new RefreshToken
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                TokenHash = HashToken(tokenResponse.RefreshToken),
                ExpiresAt = tokenResponse.RefreshTokenExpiresAt,
                CreatedAt = DateTime.UtcNow
            }, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return DataResult<AuthResponseDto>.Ok(tokenResponse, "Token başarıyla yenilendi.");
        }

        public async Task<IResult> LogoutAsync(
            string? accessTokenJti,
            DateTimeOffset? accessTokenExpiresAt,
            string? refreshToken = null,
            CancellationToken cancellationToken = default)
        {
            if (!string.IsNullOrWhiteSpace(accessTokenJti))
            {
                var remainingTtl = accessTokenExpiresAt.HasValue
                    ? accessTokenExpiresAt.Value - DateTimeOffset.UtcNow
                    : TimeSpan.FromHours(1);

                if (remainingTtl > TimeSpan.Zero)
                {
                    await _cacheService.SetAsync($"blacklist:{accessTokenJti}", "revoked", remainingTtl, cancellationToken);
                }
            }

            if (!string.IsNullOrWhiteSpace(refreshToken))
            {
                var incomingTokenHash = HashToken(refreshToken.Trim());
                var refreshTokenRepo = _unitOfWork.Repository<RefreshToken>();
                var storedToken = await refreshTokenRepo.FirstOrDefaultAsync(
                    rt => rt.TokenHash == incomingTokenHash && rt.RevokedAt == null,
                    cancellationToken);

                if (storedToken != null)
                {
                    storedToken.RevokedAt = DateTime.UtcNow;
                    refreshTokenRepo.Update(storedToken);
                    await _unitOfWork.SaveChangesAsync(cancellationToken);
                }
            }

            return Result.Ok("Oturum başarıyla sonlandırıldı.");
        }

        public async Task<IResult> ForgotPasswordAsync(ForgotPasswordRequestDto request, CancellationToken cancellationToken = default)
        {
            const string genericMessage = "Eğer bu e-posta adresi sistemde kayıtlıysa, şifre sıfırlama kodu gönderildi.";

            if (request == null || string.IsNullOrWhiteSpace(request.Email))
            {
                return Result.Fail("E-posta adresi zorunludur.", 400);
            }

            var emailNormalized = request.Email.Trim().ToUpperInvariant();
            var user = await _unitOfWork.Repository<User>().FirstOrDefaultAsync(
                u => u.NormalizedEmail == emailNormalized && u.IsActive,
                cancellationToken);

            if (user == null)
            {
                // User enumeration koruması: kullanıcı yoksa da aynı başarılı yanıtı dön
                return Result.Ok(genericMessage);
            }

            var resetCode = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
            var codeHash = HashToken($"{emailNormalized}:{resetCode}");

            await _cacheService.SetAsync($"pwd-reset:{emailNormalized}", codeHash, TimeSpan.FromMinutes(15), cancellationToken);
            await _cacheService.RemoveAsync($"pwd-reset-attempts:{emailNormalized}", cancellationToken);

            try
            {
                await _emailSender.SendEmailAsync(
                    user.Email,
                    "BarberBooking Şifre Sıfırlama Kodu",
                    $"Şifre sıfırlama kodunuz: {resetCode}. Bu kod 15 dakika süreyle geçerlidir.",
                    cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Password reset email could not be sent for UserId {UserId}.", user.Id);
            }

            _logger.LogInformation("Password reset code generated for UserId {UserId}.", user.Id);
            return Result.Ok(genericMessage);
        }

        public async Task<IResult> ResetPasswordAsync(ResetPasswordRequestDto request, CancellationToken cancellationToken = default)
        {
            if (request == null ||
                string.IsNullOrWhiteSpace(request.Email) ||
                string.IsNullOrWhiteSpace(request.ResetCode) ||
                string.IsNullOrWhiteSpace(request.NewPassword))
            {
                return Result.Fail("E-posta, sıfırlama kodu ve yeni şifre zorunludur.", 400);
            }

            if (request.NewPassword.Length < 8 ||
                !request.NewPassword.Any(char.IsUpper) ||
                !request.NewPassword.Any(char.IsLower) ||
                !request.NewPassword.Any(char.IsDigit))
            {
                return Result.Fail("Yeni şifre en az 8 karakter olmalı ve en az bir büyük harf, bir küçük harf ve bir rakam içermelidir.", 400);
            }

            var emailNormalized = request.Email.Trim().ToUpperInvariant();
            var resetKey = $"pwd-reset:{emailNormalized}";
            var attemptsKey = $"pwd-reset-attempts:{emailNormalized}";

            var attempts = await _cacheService.GetAsync<int>(attemptsKey, cancellationToken);
            if (attempts >= 5)
            {
                await _cacheService.RemoveAsync(resetKey, cancellationToken);
                return Result.Fail("Çok fazla hatalı kod denemesi. Lütfen yeni bir sıfırlama kodu talep ediniz.", 429);
            }

            var storedHash = await _cacheService.GetAsync<string>(resetKey, cancellationToken);
            if (string.IsNullOrWhiteSpace(storedHash))
            {
                return Result.Fail("Sıfırlama kodu geçersiz veya süresi dolmuş.", 400);
            }

            var incomingHash = HashToken($"{emailNormalized}:{request.ResetCode.Trim()}");
            var storedBytes = Encoding.UTF8.GetBytes(storedHash);
            var incomingBytes = Encoding.UTF8.GetBytes(incomingHash);

            if (storedBytes.Length != incomingBytes.Length ||
                !CryptographicOperations.FixedTimeEquals(storedBytes, incomingBytes))
            {
                await _cacheService.SetAsync(attemptsKey, attempts + 1, TimeSpan.FromMinutes(15), cancellationToken);
                return Result.Fail("Sıfırlama kodu geçersiz veya süresi dolmuş.", 400);
            }

            var userRepo = _unitOfWork.Repository<User>();
            var user = await userRepo.FirstOrDefaultAsync(
                u => u.NormalizedEmail == emailNormalized && u.IsActive,
                cancellationToken);

            if (user == null)
            {
                return Result.Fail("Kullanıcı bulunamadı.", 404);
            }

            user.PasswordHash = _passwordHasher.HashPassword(request.NewPassword);
            user.FailedLoginAttempts = 0;
            user.LockoutEnd = null;
            userRepo.Update(user);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            // Tek kullanımlık sıfırlama kodunu sil ve tüm aktif oturumları sonlandır
            await _cacheService.RemoveAsync(resetKey, cancellationToken);
            await _cacheService.RemoveAsync(attemptsKey, cancellationToken);

            var nowUtc = DateTime.UtcNow;
            await _unitOfWork.Repository<RefreshToken>().Query()
                .Where(rt => rt.UserId == user.Id && rt.RevokedAt == null)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(rt => rt.RevokedAt, nowUtc),
                    cancellationToken);

            return Result.Ok("Şifreniz başarıyla sıfırlandı. Yeni şifrenizle giriş yapabilirsiniz.");
        }

        private static string HashToken(string token)
        {
            using var sha256 = SHA256.Create();
            var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(token));
            return Convert.ToBase64String(bytes);
        }
    }
}