using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json.Nodes;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Fhir;

public sealed class FhirOptions
{
    public bool Enabled { get; set; }
    public string BaseUrl { get; set; } = "http://127.0.0.1:52773/fhir/r4";
    public string Dataset { get; set; } = "rtcareflow-local";
    public string Username { get; set; } = "SuperUser";
    public string Password { get; set; } = "SYS";
}

public sealed record FhirChange(string Method, string Endpoint, JsonObject? Resource, string? Version = null);

public sealed class FhirRequestException(HttpStatusCode statusCode, string message, Exception? innerException = null)
    : ClinicalStoreException(message, innerException)
{
    public HttpStatusCode StatusCode { get; } = statusCode;
}

public sealed class FhirClient
{
    private const string FhirJson = "application/fhir+json";
    private readonly HttpClient _http;
    private readonly Uri _baseUrl;
    private readonly AuthenticationHeaderValue _authorization;
    private readonly ConcurrentDictionary<(string Type, string Dataset), DateTimeOffset[]> _searchCuts = new();

    public FhirClient(HttpClient http, FhirOptions options)
    {
        _http = http;
        _baseUrl = new Uri(options.BaseUrl.TrimEnd('/') + "/", UriKind.Absolute);
        _authorization = new AuthenticationHeaderValue("Basic",
            Convert.ToBase64String(Encoding.UTF8.GetBytes($"{options.Username}:{options.Password}")));
    }

    public async Task<List<JsonObject>> SearchAsync(string type, string dataset, CancellationToken ct)
    {
        var cuts = _searchCuts.GetValueOrDefault((type, dataset)) ?? [];
        var result = new List<JsonObject>();
        var newCuts = new List<DateTimeOffset>();
        DateTimeOffset? lower = null;
        foreach (var upper in cuts.Select(cut => (DateTimeOffset?)cut).Append(null))
        {
            var slice = await SearchRangeAsync(type, dataset, lower, upper, ct);
            result.AddRange(slice.Resources);
            newCuts.AddRange(slice.Cuts);
            if (upper is { } bound)
                newCuts.Add(bound);
            lower = upper;
        }
        _searchCuts[(type, dataset)] = newCuts.ToArray();
        return result;
    }

    private async Task<(List<JsonObject> Resources, DateTimeOffset[] Cuts)> SearchRangeAsync(
        string type, string dataset, DateTimeOffset? lower, DateTimeOffset? upper, CancellationToken ct)
    {
        try
        {
            return (await SearchSliceAsync(type, dataset, lower, upper, ct), []);
        }
        catch (FhirRequestException error) when (error.StatusCode == HttpStatusCode.RequestEntityTooLarge)
        {
            // IRIS limits the number of matches before it serves the first page. Find
            // smaller disjoint search ranges and remember the successful split points.
            var first = lower ?? DateTimeOffset.UnixEpoch;
            var last = upper ?? DateTimeOffset.UtcNow.AddDays(1);
            if ((last - first).TotalMilliseconds <= 2)
                throw;
            var split = first.AddTicks((last - first).Ticks / 2);
            var left = await SearchRangeAsync(type, dataset, lower, split, ct);
            var right = await SearchRangeAsync(type, dataset, split, upper, ct);
            if (left.Resources.Count == 0)
                return right;
            if (right.Resources.Count == 0)
                return left;
            left.Resources.AddRange(right.Resources);
            return (left.Resources, [.. left.Cuts, split, .. right.Cuts]);
        }
    }

    private async Task<List<JsonObject>> SearchSliceAsync(string type, string dataset,
        DateTimeOffset? lower, DateTimeOffset? upper, CancellationToken ct)
    {
        var result = new List<JsonObject>();
        var tag = Uri.EscapeDataString($"{ClinicalResourceCodec.DatasetSystem}|{dataset}");
        var query = $"{type}?_tag={tag}&_count=1000";
        if (lower is { } first)
            query += "&_lastUpdated=ge" + SearchInstant(first);
        if (upper is { } last)
            query += "&_lastUpdated=lt" + SearchInstant(last);
        var url = new Uri(_baseUrl, query);
        var visited = new HashSet<Uri>();
        while (visited.Add(url))
        {
            var bundle = await SendAsync(HttpMethod.Get, url, null, ct);
            foreach (var entry in bundle["entry"]?.AsArray() ?? [])
            {
                if (entry?["resource"] is JsonObject resource)
                    result.Add(resource);
            }
            var next = (bundle["link"] as JsonArray)?.FirstOrDefault(link => (string?)link?["relation"] == "next");
            if ((string?)next?["url"] is not { } link)
                return result;
            url = new Uri(url, link);
            if (url.Scheme != _baseUrl.Scheme ||
                !url.Host.Equals(_baseUrl.Host, StringComparison.OrdinalIgnoreCase) ||
                url.Port != _baseUrl.Port || !url.AbsolutePath.StartsWith(_baseUrl.AbsolutePath, StringComparison.Ordinal))
                throw new InvalidOperationException("FHIR response supplied a paging link outside the configured base URL.");
        }
        throw new InvalidOperationException("The FHIR search returned a repeated paging link.");
    }

    private static string SearchInstant(DateTimeOffset timestamp) =>
        Uri.EscapeDataString(timestamp.UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", CultureInfo.InvariantCulture));

    public async Task<JsonObject?> ReadAsync(string endpoint, CancellationToken ct) =>
        (await ReadStateAsync(endpoint, ct)).Resource;

    public async Task<(JsonObject? Resource, bool Deleted)> ReadStateAsync(string endpoint, CancellationToken ct)
    {
        try
        {
            return (await SendAsync(HttpMethod.Get, Route(endpoint), null, ct), false);
        }
        catch (FhirRequestException error) when (error.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
        {
            return (null, error.StatusCode == HttpStatusCode.Gone);
        }
    }

    public async Task<IReadOnlyDictionary<string, string>> ApplyAsync(IReadOnlyList<FhirChange> changes, CancellationToken ct)
    {
        var versions = new Dictionary<string, string>(StringComparer.Ordinal);
        if (changes.Count == 0)
            return versions;
        var entries = new JsonArray();
        foreach (var change in changes)
        {
            Route(change.Endpoint);
            var request = new JsonObject { ["method"] = change.Method, ["url"] = change.Endpoint };
            if (change.Version is { Length: > 0 } version)
                request["ifMatch"] = $"W/\"{version}\"";
            else if (change.Method == "PUT")
                request["ifNoneMatch"] = "*";
            var entry = new JsonObject { ["request"] = request };
            if (change.Resource is not null)
                entry["resource"] = change.Resource.DeepClone();
            entries.Add(entry);
        }
        var transaction = new JsonObject { ["resourceType"] = "Bundle", ["type"] = "transaction", ["entry"] = entries };
        var response = await SendAsync(HttpMethod.Post, new Uri(_baseUrl.AbsoluteUri.TrimEnd('/')), transaction, ct);
        if ((string?)response["type"] != "transaction-response" || response["entry"] is not JsonArray responseEntries ||
            responseEntries.Count != entries.Count)
            throw new InvalidOperationException("FHIR returned an incomplete transaction response.");
        for (var index = 0; index < responseEntries.Count; index++)
        {
            var info = responseEntries[index]?["response"];
            var status = (string?)info?["status"];
            if (status is null || !status.StartsWith('2'))
                throw new InvalidOperationException($"FHIR rejected a transaction entry with status '{status}'.");
            if (changes[index].Method != "DELETE" && (string?)info?["etag"] is { } etag)
                versions.Add(changes[index].Endpoint, etag.StartsWith("W/", StringComparison.Ordinal) ? etag[2..].Trim('"') : etag.Trim('"'));
        }
        return versions;
    }

    public static string? Version(JsonObject resource) => (string?)resource["meta"]?["versionId"];

    public static bool HasSameContent(JsonObject? actual, JsonObject expected)
    {
        if (actual is null)
            return false;
        var copy = actual.DeepClone().AsObject();
        if (copy["meta"] is JsonObject meta)
        {
            meta.Remove("versionId");
            meta.Remove("lastUpdated");
        }
        return JsonNode.DeepEquals(copy, expected);
    }

    private Uri Route(string endpoint)
    {
        if (endpoint.Count(ch => ch == '/') != 1 ||
            endpoint.Any(ch => !char.IsAsciiLetterOrDigit(ch) && ch is not ('-' or '.' or '/')))
            throw new ArgumentException("Invalid FHIR resource route.", nameof(endpoint));
        return new Uri(_baseUrl, endpoint);
    }

    private async Task<JsonObject> SendAsync(HttpMethod method, Uri url, JsonObject? body, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(method, url);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue(FhirJson));
        request.Headers.Authorization = _authorization;
        if (body is not null)
            request.Content = new StringContent(body.ToJsonString(), Encoding.UTF8, FhirJson);
        using var response = await SendHttpAsync(request, ct);
        var content = await response.Content.ReadAsStringAsync(ct);
        if (!response.IsSuccessStatusCode)
        {
            var diagnostic = TryDiagnostic(content);
            throw new FhirRequestException(response.StatusCode,
                $"FHIR {method} {url.AbsolutePath} returned HTTP {(int)response.StatusCode}{diagnostic}");
        }
        return JsonNode.Parse(content)?.AsObject() ?? throw new InvalidOperationException("FHIR returned an empty response.");
    }

    private async Task<HttpResponseMessage> SendHttpAsync(HttpRequestMessage request, CancellationToken ct)
    {
        try
        {
            return await _http.SendAsync(request, ct);
        }
        catch (Exception error) when (error is HttpRequestException || error is OperationCanceledException && !ct.IsCancellationRequested)
        {
            throw new FhirRequestException(HttpStatusCode.ServiceUnavailable, "The clinical data store could not be reached.", error);
        }
    }

    private static string TryDiagnostic(string content)
    {
        try
        {
            var issue = (JsonNode.Parse(content)?["issue"] as JsonArray)?.FirstOrDefault();
            var details = (string?)issue?["details"]?["text"] ?? (string?)issue?["diagnostics"];
            return string.IsNullOrEmpty(details) ? "." : $": {details}";
        }
        catch (System.Text.Json.JsonException)
        {
            return ".";
        }
    }
}
