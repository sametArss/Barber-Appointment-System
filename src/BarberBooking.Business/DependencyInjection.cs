using System.Reflection;
using FluentValidation;
using BarberBooking.Business.Caching;
using BarberBooking.Business.Security;
using BarberBooking.Business.Services;
using BarberBooking.Entities.Common;
using BarberBooking.Shared.Configuration;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using BarberBooking.Business.Notifications;

namespace BarberBooking.Business
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddBusinessServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.Configure<JwtSettings>(configuration.GetSection("JwtSettings"));
            services.Configure<GoogleAuthSettings>(configuration.GetSection("GoogleAuth"));

            services.AddHttpContextAccessor();
            services.AddSingleton<ICacheService, RedisCacheService>();
            services.AddSingleton<IDistributedLockService, RedisDistributedLockService>();
            services.AddScoped<ICurrentTenantService, CurrentTenantService>();
            services.AddSingleton<IPasswordHasher, PasswordHasher>();
            services.AddScoped<ITokenService, TokenService>();
            services.AddScoped<IAuthService, AuthManager>();
            services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());
            services.AddScoped<IBusinessService, BusinessManager>();
            services.AddScoped<IStaffService, StaffManager>();
            services.AddScoped<IServiceManagementService, ServiceManager>();
            services.AddScoped<IScheduleService, ScheduleManager>();
            services.AddScoped<IAppointmentService, AppointmentManager>();
            services.AddScoped<ISearchService, SearchManager>();
            services.AddScoped<IPenaltyService, PenaltyManager>();
            services.AddScoped<ISubscriptionService, SubscriptionManager>();
            services.AddScoped<IReviewService, ReviewManager>();

            var emailProvider = configuration["Email:Provider"];
            if (string.Equals(emailProvider, "Resend", StringComparison.OrdinalIgnoreCase) &&
                !string.IsNullOrWhiteSpace(configuration["Email:ApiKey"]))
            {
                services.AddSingleton<IEmailSender, ResendEmailSender>();
            }
            else if (string.Equals(emailProvider, "Smtp", StringComparison.OrdinalIgnoreCase) &&
                     !string.IsNullOrWhiteSpace(configuration["Email:Host"]))
            {
                services.AddSingleton<IEmailSender, SmtpEmailSender>();
            }
            else
            {
                services.AddSingleton<IEmailSender, NullEmailSender>();
            }

            var smsProvider = configuration["Sms:Provider"];
            if (string.Equals(smsProvider, "Netgsm", StringComparison.OrdinalIgnoreCase) &&
                !string.IsNullOrWhiteSpace(configuration["Sms:UserCode"]) &&
                !string.IsNullOrWhiteSpace(configuration["Sms:Password"]) &&
                !string.IsNullOrWhiteSpace(configuration["Sms:MsgHeader"]))
            {
                services.AddSingleton<ISmsSender, NetgsmSmsSender>();
            }
            else
            {
                services.AddSingleton<ISmsSender, NullSmsSender>();
            }

            services.AddScoped<INotificationService, NotificationManager>();
            services.AddScoped<IReportingService, ReportingManager>();
            services.AddScoped<ICustomerService, CustomerManager>();
            services.AddScoped<IFavoriteService, FavoriteManager>();
            services.AddScoped<IAppointmentReminderProcessor, AppointmentReminderProcessor>();
            services.AddScoped<ISuperAdminService, SuperAdminManager>();

            var storageProvider = configuration["Storage:Provider"];
            var hasS3Config =
                string.Equals(storageProvider, "S3", StringComparison.OrdinalIgnoreCase) &&
                !string.IsNullOrWhiteSpace(configuration["Storage:Bucket"]) &&
                !string.IsNullOrWhiteSpace(configuration["Storage:AccessKey"]) &&
                !string.IsNullOrWhiteSpace(configuration["Storage:SecretKey"]);

            if (hasS3Config)
            {
                services.AddSingleton<IFileStorageService, S3FileStorageService>();
            }
            else
            {
                services.AddSingleton<IFileStorageService, LocalFileStorageService>();
            }

            services.AddScoped<IMediaService, MediaManager>();

            return services;
        }
    }
}