public interface IReports
{
    string Get(int id);
}

public class ReportStore : IReports
{
    public string Get(int id) => $"report {id}";
}

public class LazyReports(Func<IReports> open) : IReports
{
    private IReports? store;

    public string Get(int id)
    {
        store ??= open();
        return store.Get(id);
    }
}

public class Dashboard(IReports reports)
{
    public string Show(int id) => reports.Get(id);
}
