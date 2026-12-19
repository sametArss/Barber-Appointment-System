using BarberBooking.API.BackgroundServices;
using BarberBooking.API.Filters;
using BarberBooking.API.Logging;
using BarberBooking.API.Middlewares;
using BarberBooking.Business;
using BarberBooking.Business.Caching;
using BarberBooking.Business.Security;
using BarberBooking.DataAccess;
using BarberBooking.DataAccess.Context;
using BarberBooking.DataAccess.Seed;
using BarberBooking.Shared.Configuration;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Scalar.AspNetCore;
using Serilog;
using Serilog.Events;
using Serilog.Formatting.Compact;
using StackExchange.Redis;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// Profesyonel Serilog Yapılandırması (Günlük + 100MB Rolling JSON + In-Memory Live Ring Buffer)
var liveLogBuffer = new InMemoryLogBuffer();
builder.Services.AddSingleton(liveLogBuffer);
builder.Services.AddSingleton<LogArchiveService>();

var logsDirectory = Path.Combine(builder.Environment.ContentRootPath, "logs");
Directory.CreateDirectory(logsDirectory);

builder.Host.UseSerilog((context, services, configuration) =>
{
    configuration
        .MinimumLevel.Information()
        .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
        .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
        .MinimumLevel.Override("System.Net.Http.HttpClient", LogEventLevel.Warning)
        .Enrich.FromLogContext()
        .WriteTo.Console(outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}")
        .WriteTo.File(
            formatter: new RenderedCompactJsonFormatter(),
            path: Path.Combine(logsDirectory, "barber-.json"),
            rollingInterval: RollingInterval.Day,
            fileSizeLimitBytes: 100L * 1024 * 1024, // 100 MB
            rollOnFileSizeLimit: true,
            retainedFileCountLimit: 30,
            shared: true,
            flushToDiskInterval: TimeSpan.FromSeconds(2))
        .WriteTo.Sink(new InMemoryLogSink(liveLogBuffer));
});

// Redis Bağlantısı (Singleton, AbortOnConnectFail = false ile Graceful Degradation)
var redisConnectionString = builder.Configuration.GetConnectionString("Redis") ?? "localhost:6379";
var redisOptions = ConfigurationOptions.Parse(redisConnectionString);
redisOptions.AbortOnConnectFail = false;
redisOptions.ConnectTimeout = 2000;
redisOptions.SyncTimeout = 2000;
redisOptions.AsyncTimeout = 2000;

var redisConnection = ConnectionMultiplexer.Connect(redisOptions);
builder.Services.AddSingleton<IConnectionMultiplexer>(redisConnection);
builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = redisConnectionString;
    options.ConnectionMultiplexerFactory = () => Task.FromResult<IConnectionMultiplexer>(redisConnection);
});

// DataAccess & Business Kayıtları
builder.Services.AddDataAccess(builder.Configuration);
builder.Services.AddBusinessServices(builder.Configuration);
builder.Services.AddHostedService<AppointmentReminderBackgroundService>();

// Exception Handling & ProblemDetails
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

// Health Checks Kaydı (Database + Redis Kontrolü ile)
builder.Services.AddHealthChecks()
    .AddDbContextCheck<BarberBookingDbContext>("Database")
    .AddRedis(redisConnectionString, name: "Redis");

// JWT Authentication Kaydı (eksik veya zayıf secret varsa startup'ta hata fırlat)
var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>()
    ?? throw new InvalidOperationException("JwtSettings yapılandırması bulunamadı.");
if (string.IsNullOrWhiteSpace(jwtSettings.SecretKey) || jwtSettings.SecretKey.Length < 32)
{
    throw new InvalidOperationException("JwtSettings:SecretKey en az 32 karakter olmalıdır.");
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings.Issuer,
        ValidAudience = jwtSettings.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.SecretKey)),
        ClockSkew = TimeSpan.Zero
    };

    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var jti = context.Principal?.FindFirstValue(JwtRegisteredClaimNames.Jti);
            if (!string.IsNullOrWhiteSpace(jti))
            {
                var cacheService = context.HttpContext.RequestServices.GetRequiredService<ICacheService>();
                var isBlacklisted = await cacheService.ExistsAsync($"blacklist:{jti}", context.HttpContext.RequestAborted);
                if (isBlacklisted)
                {
                    context.Fail("Oturum sonlandırılmış.");
                }
            }
        }
    };
});

// Rate Limiting (IP bazlı global + auth endpointleri için sıkı limit)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(new
        {
            success = false,
            message = "Çok fazla istek gönderdiniz. Lütfen kısa bir süre sonra tekrar deneyiniz.",
            statusCode = 429
        }, token);
    };

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
    {
        var clientIp = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var path = httpContext.Request.Path.Value ?? string.Empty;
        var isAuthEndpoint = path.StartsWith("/api/auth/", StringComparison.OrdinalIgnoreCase);
        var isUploadEndpoint = path.StartsWith("/api/media/upload", StringComparison.OrdinalIgnoreCase);

        var partitionKey = isUploadEndpoint
            ? $"upload:{clientIp}"
            : (isAuthEndpoint ? $"auth:{clientIp}" : $"api:{clientIp}");
        var permitLimit = isUploadEndpoint ? 20 : (isAuthEndpoint ? 30 : 200);

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: partitionKey,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            });
    });
});

// Controller & Validation Filter Kaydı
builder.Services.AddControllers(options =>
{
    options.Filters.Add<ValidateModelAttribute>();
});

// Varsayılan otomatik ModelState filtresini bizim filter'ımız yönetsin diye kapatıyoruz:
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});

builder.Services.AddOpenApi();

// CORS yapılandırması (Canlı ortamda appsettings / env üzerinden Cors:AllowedOrigins okunur)
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
if (allowedOrigins == null || allowedOrigins.Length == 0)
{
    allowedOrigins = new[] { "http://localhost:3000", "http://localhost:5173" };
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // Reverse proxy (Nginx/Docker/Cloudflare) arkasında gerçek istemci IP'sinin okunabilmesi için
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

app.UseForwardedHeaders();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

// Global HTTP Güvenlik Başlıkları
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["Permissions-Policy"] = "geolocation=(self), camera=(), microphone=()";
    await next();
});

// Otomatik Migration ve Rol Seed (Demo kullanıcı verisi yalnızca Development ortamında)
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<BarberBookingDbContext>();
    var autoMigrate = builder.Configuration.GetValue<bool?>("Database:AutoMigrate") ?? app.Environment.IsDevelopment();

    string? initialAdminEmail = builder.Configuration["InitialAdmin:Email"];
    string? initialAdminPassword = builder.Configuration["InitialAdmin:Password"];
    string? initialAdminPasswordHash = null;
    if (!string.IsNullOrWhiteSpace(initialAdminEmail) && !string.IsNullOrWhiteSpace(initialAdminPassword))
    {
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
        initialAdminPasswordHash = passwordHasher.HashPassword(initialAdminPassword);
    }

    await DatabaseSeeder.SeedAsync(
        dbContext,
        seedDemoData: app.Environment.IsDevelopment(),
        autoMigrate: autoMigrate,
        initialAdminEmail: initialAdminEmail,
        initialAdminPasswordHash: initialAdminPasswordHash,
        initialAdminFirstName: builder.Configuration["InitialAdmin:FirstName"],
        initialAdminLastName: builder.Configuration["InitialAdmin:LastName"]);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(options =>
    {
        options
            .WithTitle("BarberBooking API Docs")
            .WithTheme(ScalarTheme.Moon);
    });
}
app.UseHttpsRedirection();

// Yüklenen salon fotoğraflarını güvenli header'lar ile sun (X-Content-Type-Options: nosniff + 1 yıl cache)
var uploadsDir = Path.Combine(app.Environment.ContentRootPath, "uploads");
Directory.CreateDirectory(uploadsDir);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsDir),
    RequestPath = "/uploads",
    OnPrepareResponse = ctx =>
    {
        ctx.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        ctx.Context.Response.Headers["Cache-Control"] = "public, max-age=31536000, immutable";
    }
});

app.UseCors("AllowFrontend");
app.UseRateLimiter();
// Middlewares
app.UseMiddleware<CorrelationIdMiddleware>();
app.UseSerilogRequestLogging(options =>
{
    options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} -> {StatusCode} ({Elapsed:0.0} ms)";
    options.GetLevel = (httpContext, elapsed, ex) =>
    {
        var path = httpContext.Request.Path.Value ?? string.Empty;
        if (path.StartsWith("/api/superadmin/logs/live", StringComparison.OrdinalIgnoreCase) ||
            path.Equals("/health", StringComparison.OrdinalIgnoreCase))
        {
            return LogEventLevel.Verbose;
        }
        if (ex != null || httpContext.Response.StatusCode >= 500) return LogEventLevel.Error;
        if (httpContext.Response.StatusCode >= 400) return LogEventLevel.Warning;
        return LogEventLevel.Information;
    };
    options.EnrichDiagnosticContext = (diagnosticContext, httpContext) =>
    {
        var email = httpContext.User?.FindFirstValue(ClaimTypes.Email);
        var tenantId = httpContext.User?.FindFirstValue("business_id");
        if (!string.IsNullOrEmpty(email)) diagnosticContext.Set("UserEmail", email);
        if (!string.IsNullOrEmpty(tenantId)) diagnosticContext.Set("TenantId", tenantId);
        diagnosticContext.Set("TraceId", httpContext.TraceIdentifier);
    };
});
app.UseExceptionHandler();

// Authentication her zaman Authorization'dan önce gelmeli
app.UseAuthentication();
app.UseAuthorization();


// Health Check Endpoint'i
app.MapHealthChecks("/health", new HealthCheckOptions
{
    ResponseWriter = async (context, report) =>
    {
        context.Response.ContentType = "application/json";
        var response = new
        {
            Status = report.Status.ToString(),
            TotalDuration = report.TotalDuration.TotalMilliseconds + " ms",
            Checks = report.Entries.Select(e => new
            {
                Component = e.Key,
                Status = e.Value.Status.ToString(),
                Description = e.Value.Description,
                Duration = e.Value.Duration.TotalMilliseconds + " ms"
            })
        };
        await context.Response.WriteAsJsonAsync(response);
    }
});

app.MapControllers();

app.Run();