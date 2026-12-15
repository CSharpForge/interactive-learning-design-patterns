public record Row(string Email, int Age);

public abstract class Importer
{
    public int Import(string text)
    {
        var rows = Parse(text);
        var valid = rows.Where(Validate).ToList();
        Save(valid);
        return valid.Count;
    }

    protected abstract List<Row> Parse(string text);

    private static bool Validate(Row row) => row.Email.Contains('@') && row.Age is >= 0 and < 150;

    private static void Save(List<Row> rows) => Console.WriteLine($"saved {rows.Count}");
}

public class CsvImporter : Importer
{
    protected override List<Row> Parse(string text) =>
        text.Split('\n').Select(line => line.Split(',')).Select(p => new Row(p[0], int.Parse(p[1]))).ToList();
}

public class JsonImporter : Importer
{
    protected override List<Row> Parse(string text) =>
        System.Text.Json.JsonSerializer.Deserialize<List<Row>>(text) ?? [];
}
