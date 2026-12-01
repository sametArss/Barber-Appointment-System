using BarberBooking.Shared.DTOs.SuperAdmin;
using Serilog.Core;
using Serilog.Events;
using System.Globalization;

namespace BarberBooking.API.Logging
{
    public class InMemoryLogSink : ILogEventSink
    {
        private readonly InMemoryLogBuffer _buffer;

        public InMemoryLogSink(InMemoryLogBuffer buffer)
        {
            _buffer = buffer;
        }

        public void Emit(LogEvent logEvent)
        {
            var requestPath = GetScalarString(logEvent, "RequestPath");
            if (!string.IsNullOrEmpty(requestPath) &&
                (requestPath.StartsWith("/api/superadmin/logs/live", StringComparison.OrdinalIgnoreCase) ||
                 requestPath.Equals("/health", StringComparison.OrdinalIgnoreCase)))
            {
                return;
            }

            var entry = new SystemLogEntryDto
            {
                Timestamp = logEvent.Timestamp,
                Level = MapLevel(logEvent.Level),
                Message = logEvent.RenderMessage(CultureInfo.InvariantCulture),
                SourceContext = GetScalarString(logEvent, "SourceContext"),
                Exception = logEvent.Exception?.ToString(),
                RequestMethod = GetScalarString(logEvent, "RequestMethod"),
                RequestPath = requestPath,
                StatusCode = GetScalarInt(logEvent, "StatusCode"),
                ElapsedMs = GetScalarDouble(logEvent, "Elapsed"),
                UserEmail = GetScalarString(logEvent, "UserEmail"),
                TenantId = GetScalarString(logEvent, "TenantId"),
                TraceId = GetScalarString(logEvent, "TraceId") ?? GetScalarString(logEvent, "RequestId")
            };

            _buffer.Add(entry);
        }

        private static string MapLevel(LogEventLevel level) => level switch
        {
            LogEventLevel.Verbose => "VRB",
            LogEventLevel.Debug => "DBG",
            LogEventLevel.Information => "INF",
            LogEventLevel.Warning => "WRN",
            LogEventLevel.Error => "ERR",
            LogEventLevel.Fatal => "FTL",
            _ => "INF"
        };

        private static string? GetScalarString(LogEvent logEvent, string key)
        {
            if (logEvent.Properties.TryGetValue(key, out var prop) && prop is ScalarValue scalar && scalar.Value != null)
            {
                return scalar.Value.ToString();
            }
            return null;
        }

        private static int? GetScalarInt(LogEvent logEvent, string key)
        {
            if (logEvent.Properties.TryGetValue(key, out var prop) && prop is ScalarValue scalar && scalar.Value != null)
            {
                if (scalar.Value is int i) return i;
                if (int.TryParse(scalar.Value.ToString(), out var parsed)) return parsed;
            }
            return null;
        }

        private static double? GetScalarDouble(LogEvent logEvent, string key)
        {
            if (logEvent.Properties.TryGetValue(key, out var prop) && prop is ScalarValue scalar && scalar.Value != null)
            {
                if (scalar.Value is double d) return Math.Round(d, 2);
                if (double.TryParse(scalar.Value.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var parsed))
                {
                    return Math.Round(parsed, 2);
                }
            }
            return null;
        }
    }
}
