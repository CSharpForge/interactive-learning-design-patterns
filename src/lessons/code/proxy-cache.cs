public interface IReports
{
    string Get(int id);
}

public class ReportStore : IReports
{
    public string Get(int id) => $"report {id}";
}

public class CachingReports(IReports store) : IReports
{
    private readonly Dictionary<int, string> cache = [];

    public string Get(int id)
    {
        if (!cache.TryGetValue(id, out var report))
        {
            report = store.Get(id);
            cache[id] = report;
        }
        return report;
    }
}

public class Dashboard(IReports reports)
{
    public string Show(int id) => reports.Get(id);
}
