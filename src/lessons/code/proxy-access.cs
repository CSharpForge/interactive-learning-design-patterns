public interface IReports
{
    string Get(int id);
}

public class ReportStore : IReports
{
    public string Get(int id) => $"report {id}";
}

public class GuardedReports(IReports store, Func<bool> canRead) : IReports
{
    public string Get(int id) =>
        canRead() ? store.Get(id) : throw new UnauthorizedAccessException();
}

public class Dashboard(IReports reports)
{
    public string Show(int id) => reports.Get(id);
}
