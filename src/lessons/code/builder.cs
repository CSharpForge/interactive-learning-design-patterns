public record Report(string Title, IReadOnlyList<string> Sections);

public class ReportBuilder
{
    private string? title;
    private readonly List<string> sections = [];

    public ReportBuilder Title(string text) { title = text; return this; }
    public ReportBuilder Table() { sections.Add("table"); return this; }
    public ReportBuilder Chart() { sections.Add("chart"); return this; }
    public ReportBuilder Summary() { sections.Add("summary"); return this; }

    public Report Build() =>
        title is null
            ? throw new InvalidOperationException("A report needs a title.")
            : new Report(title, sections);
}

public static class Monthly
{
    public static Report Make() =>
        new ReportBuilder().Title("March").Table().Chart().Build();
}
