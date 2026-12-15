public interface IWriter
{
    void Write(string row);
}

public class PdfWriter : IWriter
{
    public void Write(string row) => Console.WriteLine($"[pdf] {row}");
}

public abstract class Exporter
{
    protected abstract IWriter CreateWriter();

    public void Export(IEnumerable<string> rows)
    {
        var writer = CreateWriter();
        foreach (var row in rows) writer.Write(row);
    }
}

public class PdfExporter : Exporter
{
    protected override IWriter CreateWriter() => new PdfWriter();
}
