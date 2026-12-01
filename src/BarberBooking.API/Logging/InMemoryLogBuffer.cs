using BarberBooking.Shared.DTOs.SuperAdmin;

namespace BarberBooking.API.Logging
{
    public class InMemoryLogBuffer
    {
        public const int MaxCapacity = 500;

        private readonly object _lock = new();
        private readonly LinkedList<SystemLogEntryDto> _entries = new();
        private long _sequence;

        public void Add(SystemLogEntryDto entry)
        {
            lock (_lock)
            {
                entry.Id = ++_sequence;
                _entries.AddLast(entry);
                while (_entries.Count > MaxCapacity)
                {
                    _entries.RemoveFirst();
                }
            }
        }

        public LiveLogsResponseDto Query(long? sinceId, int limit = 200, string? level = null, string? search = null)
        {
            var safeLimit = Math.Clamp(limit, 1, MaxCapacity);
            var levelFilter = string.IsNullOrWhiteSpace(level) || level.Equals("ALL", StringComparison.OrdinalIgnoreCase)
                ? null
                : level.Trim().ToUpperInvariant();
            var searchFilter = string.IsNullOrWhiteSpace(search) ? null : search.Trim();

            List<SystemLogEntryDto> snapshot;
            long lastId;
            int totalBuffered;

            lock (_lock)
            {
                lastId = _sequence;
                totalBuffered = _entries.Count;
                snapshot = new List<SystemLogEntryDto>(_entries);
            }

            IEnumerable<SystemLogEntryDto> filtered = snapshot;

            if (sinceId.HasValue && sinceId.Value > 0)
            {
                filtered = filtered.Where(e => e.Id > sinceId.Value);
            }

            if (levelFilter != null)
            {
                filtered = filtered.Where(e => e.Level.Equals(levelFilter, StringComparison.OrdinalIgnoreCase));
            }

            if (searchFilter != null)
            {
                filtered = filtered.Where(e =>
                    (e.Message != null && e.Message.Contains(searchFilter, StringComparison.OrdinalIgnoreCase)) ||
                    (e.RequestPath != null && e.RequestPath.Contains(searchFilter, StringComparison.OrdinalIgnoreCase)) ||
                    (e.UserEmail != null && e.UserEmail.Contains(searchFilter, StringComparison.OrdinalIgnoreCase)) ||
                    (e.SourceContext != null && e.SourceContext.Contains(searchFilter, StringComparison.OrdinalIgnoreCase)) ||
                    (e.Exception != null && e.Exception.Contains(searchFilter, StringComparison.OrdinalIgnoreCase)));
            }

            var list = filtered.ToList();
            if (list.Count > safeLimit)
            {
                list = list.Skip(list.Count - safeLimit).ToList();
            }

            return new LiveLogsResponseDto
            {
                LastId = lastId,
                BufferCapacity = MaxCapacity,
                TotalBuffered = totalBuffered,
                Items = list
            };
        }
    }
}
