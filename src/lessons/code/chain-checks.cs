public record Request(string? User, string Path, int RecentCalls);
public record Response(int Status, string Body);

public class ReportEndpoint(Dictionary<string, string> saved)
{
    public Response Handle(Request request)
    {
        if (request.User is null) return new(401, "Sign in first");
        if (request.RecentCalls > 100) return new(429, "Slow down");
        if (saved.TryGetValue(request.Path, out var body)) return new(200, body);
        return new(200, $"Report for {request.User}");
    }
}

public class ExportEndpoint
{
    public Response Handle(Request request)
    {
        if (request.User is null) return new(401, "Sign in first");
        if (request.RecentCalls > 100) return new(429, "Slow down");
        return new(200, $"Export for {request.User}");
    }
}
