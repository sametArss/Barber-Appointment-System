using BarberBooking.Shared.DTOs.SuperAdmin;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace BarberBooking.API.Logging
{
    public class LogArchiveService
    {
        private static readonly Regex SafeFileNameRegex = new(@"^barber-[a-zA-Z0-9_\-]+\.json$", RegexOptions.Compiled);
        private readonly string _logsDirectory;

        public LogArchiveService(IWebHostEnvironment env)
        {
            _logsDirectory = Path.Combine(env.ContentRootPath, "logs");
            Directory.CreateDirectory(_logsDirectory);
        }

        public string LogsDirectory => _logsDirectory;

        public IReadOnlyList<LogFileInfoDto> ListFiles()
        {
            if (!Directory.Exists(_logsDirectory))
            {
                return Array.Empty<LogFileInfoDto>();
            }

            var todayStamp = DateTime.UtcNow.ToString("yyyyMMdd", CultureInfo.InvariantCulture);

            return new DirectoryInfo(_logsDirectory)
                .GetFiles("barber-*.json")
                .OrderByDescending(f => f.LastWriteTimeUtc)
                .Select(f => new LogFileInfoDto
                {
                    FileName = f.Name,
                    SizeBytes = f.Length,
                    SizeMb = Math.Round(f.Length / (1024.0 * 1024.0), 3),
                    LastModified = new DateTimeOffset(f.LastWriteTimeUtc, TimeSpan.Zero),
                    IsToday = f.Name.Contains(todayStamp, StringComparison.OrdinalIgnoreCase)
                })
                .ToList();
        }

        public async Task<LogFileContentResponseDto?> ReadFileAsync(
            string fileName,
            int limit = 200,
            string? level = null,
            string? search = null,
            CancellationToken cancellationToken = default)
        {
            var fullPath = ResolveSafePath(fileName);
            if (fullPath == null || !File.Exists(fullPath))
            {
                return null;
            }

            var safeLimit = Math.Clamp(limit, 1, 500);
            var levelFilter = string.IsNullOrWhiteSpace(level) || level.Equals("ALL", StringComparison.OrdinalIgnoreCase)
                ? null
                : level.Trim().ToUpperInvariant();
            var searchFilter = string.IsNullOrWhiteSpace(search) ? null : search.Trim();

            var fileInfo = new FileInfo(fullPath);
            var tailQueue = new Queue<SystemLogEntryDto>(safeLimit + 1);
            long lineNo = 0;

            await using var stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream, Encoding.UTF8);

            while (await reader.ReadLineAsync(cancellationToken) is { } line)
            {
                lineNo++;
                if (string.IsNullOrWhiteSpace(line)) continue;

                var entry = ParseClefLine(line, lineNo);
                if (entry == null) continue;

                if (levelFilter != null && !entry.Level.Equals(levelFilter, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (searchFilter != null &&
                    !(entry.Message?.Contains(searchFilter, StringComparison.OrdinalIgnoreCase) == true ||
                      entry.RequestPath?.Contains(searchFilter, StringComparison.OrdinalIgnoreCase) == true ||
                      entry.UserEmail?.Contains(searchFilter, StringComparison.OrdinalIgnoreCase) == true ||
                      entry.SourceContext?.Contains(searchFilter, StringComparison.OrdinalIgnoreCase) == true ||
                      entry.Exception?.Contains(searchFilter, StringComparison.OrdinalIgnoreCase) == true))
                {
                    continue;
                }

                tailQueue.Enqueue(entry);
                if (tailQueue.Count > safeLimit)
                {
                    tailQueue.Dequeue();
                }
            }

            var items = tailQueue.ToList();
            return new LogFileContentResponseDto
            {
                FileName = fileInfo.Name,
                SizeBytes = fileInfo.Length,
                ReturnedCount = items.Count,
                Items = items
            };
        }

        public FileStream? OpenForDownload(string fileName)
        {
            var fullPath = ResolveSafePath(fileName);
            if (fullPath == null || !File.Exists(fullPath))
            {
                return null;
            }

            return new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
        }

        private string? ResolveSafePath(string fileName)
        {
            if (string.IsNullOrWhiteSpace(fileName)) return null;
            if (Path.GetFileName(fileName) != fileName) return null;
            if (!SafeFileNameRegex.IsMatch(fileName)) return null;

            var combined = Path.GetFullPath(Path.Combine(_logsDirectory, fileName));
            var root = Path.GetFullPath(_logsDirectory);
            if (!combined.StartsWith(root, StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            return combined;
        }

        private static SystemLogEntryDto? ParseClefLine(string line, long id)
        {
            try
            {
                using var doc = JsonDocument.Parse(line);
                var root = doc.RootElement;

                var timestamp = root.TryGetProperty("@t", out var tProp) &&
                                DateTimeOffset.TryParse(tProp.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var parsedTs)
                    ? parsedTs
                    : DateTimeOffset.UtcNow;

                var rawLevel = root.TryGetProperty("@l", out var lProp) ? lProp.GetString() : "Information";
                var level = rawLevel switch
                {
                    "Verbose" => "VRB",
                    "Debug" => "DBG",
                    "Information" => "INF",
                    "Warning" => "WRN",
                    "Error" => "ERR",
                    "Fatal" => "FTL",
                    _ => "INF"
                };

                var message = root.TryGetProperty("@m", out var mProp)
                    ? mProp.GetString() ?? string.Empty
                    : (root.TryGetProperty("@mt", out var mtProp) ? mtProp.GetString() ?? string.Empty : string.Empty);

                // If @m wasn't rendered (CompactJsonFormatter writes @mt), substitute known HTTP properties for readability
                if (!root.TryGetProperty("@m", out _) && root.TryGetProperty("@mt", out _))
                {
                    message = RenderBasicTemplate(message, root);
                }

                return new SystemLogEntryDto
                {
                    Id = id,
                    Timestamp = timestamp,
                    Level = level,
                    Message = message,
                    SourceContext = GetStringProp(root, "SourceContext"),
                    Exception = GetStringProp(root, "@x"),
                    RequestMethod = GetStringProp(root, "RequestMethod"),
                    RequestPath = GetStringProp(root, "RequestPath"),
                    StatusCode = GetIntProp(root, "StatusCode"),
                    ElapsedMs = GetDoubleProp(root, "Elapsed"),
                    UserEmail = GetStringProp(root, "UserEmail"),
                    TenantId = GetStringProp(root, "TenantId"),
                    TraceId = GetStringProp(root, "TraceId") ?? GetStringProp(root, "RequestId")
                };
            }
            catch
            {
                return null;
            }
        }

        private static string RenderBasicTemplate(string template, JsonElement root)
        {
            if (string.IsNullOrEmpty(template)) return string.Empty;
            var result = template;
            foreach (var prop in root.EnumerateObject())
            {
                if (prop.Name.StartsWith('@')) continue;
                var val = prop.Value.ValueKind == JsonValueKind.String
                    ? prop.Value.GetString() ?? string.Empty
                    : prop.Value.ToString();
                result = result.Replace("{" + prop.Name + "}", val, StringComparison.Ordinal);
                // Also handle formatted placeholders like {Elapsed:0.0000}
                result = Regex.Replace(result, @"\{" + Regex.Escape(prop.Name) + @":[^}]+\}", val);
            }
            return result;
        }

        private static string? GetStringProp(JsonElement root, string name)
        {
            if (root.TryGetProperty(name, out var prop) && prop.ValueKind != JsonValueKind.Null)
            {
                return prop.ValueKind == JsonValueKind.String ? prop.GetString() : prop.ToString();
            }
            return null;
        }

        private static int? GetIntProp(JsonElement root, string name)
        {
            if (root.TryGetProperty(name, out var prop) && prop.ValueKind == JsonValueKind.Number && prop.TryGetInt32(out var val))
            {
                return val;
            }
            return null;
        }

        private static double? GetDoubleProp(JsonElement root, string name)
        {
            if (root.TryGetProperty(name, out var prop) && prop.ValueKind == JsonValueKind.Number && prop.TryGetDouble(out var val))
            {
                return Math.Round(val, 2);
            }
            return null;
        }
    }
}
