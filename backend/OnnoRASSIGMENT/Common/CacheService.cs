using StackExchange.Redis;
using System.Text.Json;

namespace OnnoRASSIGMENT.Common
{
   

    public static class CacheKeys
    {
        public const string Branches = "branches:all";
        public const string Programs = "programs:all";
    }

    public interface ICacheService
    {
        Task<T?> GetAsync<T>(string key);
        Task SetAsync<T>(string key, T value, TimeSpan ttl);
        Task RemoveAsync(params string[] keys);
    }

    public class RedisCacheService : ICacheService
    {
        private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
        private readonly ILogger<RedisCacheService> _log;
        private readonly IConnectionMultiplexer? _mux;

        public RedisCacheService(string? connectionString, ILogger<RedisCacheService> log)
        {
            _log = log;
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                _log.LogWarning("Redis connection string not set; cache disabled");
                return;
            }
            try
            {
                var opts = ConfigurationOptions.Parse(connectionString);
                opts.AbortOnConnectFail = false;
                opts.ConnectTimeout = 2000;
                opts.SyncTimeout = 1000;
                opts.AsyncTimeout = 1000;
                _mux = ConnectionMultiplexer.Connect(opts);
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Redis connect failed; cache disabled");
            }
        }

        private IDatabase? Db() => _mux is { IsConnected: true } ? _mux.GetDatabase() : null;

        public async Task<T?> GetAsync<T>(string key)
        {
            var db = Db();
            if (db is null) return default;
            try
            {
                var v = await db.StringGetAsync(key);
                return v.HasValue ? JsonSerializer.Deserialize<T>(v.ToString(), Json) : default;
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Cache get failed for {Key}", key);
                return default;
            }
        }

        public async Task SetAsync<T>(string key, T value, TimeSpan ttl)
        {
            var db = Db();
            if (db is null) return;
            try
            {
                await db.StringSetAsync(key, JsonSerializer.Serialize(value, Json), ttl);
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Cache set failed for {Key}", key);
            }
        }

        public async Task RemoveAsync(params string[] keys)
        {
            var db = Db();
            if (db is null) return;
            try
            {
                await db.KeyDeleteAsync(keys.Select(k => (RedisKey)k).ToArray());
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Cache remove failed for {Keys}", string.Join(",", keys));
            }
        }
    }
}
