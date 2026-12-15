public record Request(string? User, string Path, int RecentCalls);
public record Response(int Status, string Body);

public abstract class Handler
{
    private Handler? next;

    public Handler Then(Handler handler)
    {
        next = handler;
        return handler;
    }

    public virtual Response Handle(Request request) =>
        next?.Handle(request) ?? new Response(404, "Not found");
}

public class SignedIn : Handler
{
    public override Response Handle(Request request) =>
        request.User is null ? new Response(401, "Sign in first") : base.Handle(request);
}

public class RateLimit : Handler
{
    public override Response Handle(Request request) =>
        request.RecentCalls > 100 ? new Response(429, "Slow down") : base.Handle(request);
}

public class Cache(Dictionary<string, string> saved) : Handler
{
    public override Response Handle(Request request) =>
        saved.TryGetValue(request.Path, out var body) ? new Response(200, body) : base.Handle(request);
}

public class Report : Handler
{
    public override Response Handle(Request request) => new(200, $"Report for {request.User}");
}

public static class Api
{
    public static Handler Build(Dictionary<string, string> saved)
    {
        var first = new SignedIn();
        first.Then(new RateLimit()).Then(new Cache(saved)).Then(new Report());
        return first;
    }
}
