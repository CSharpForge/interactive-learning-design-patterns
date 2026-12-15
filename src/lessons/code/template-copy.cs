public record Row(string Email, int Age);

public class CsvImporter
{
    public int Import(string text)
    {
        var rows = text.Split('\n').Select(line => line.Split(',')).Select(p => new Row(p[0], int.Parse(p[1]))).ToList();
        var valid = rows.Where(r => r.Email.Contains('@') && r.Age is >= 0 and < 150).ToList();
        Console.WriteLine($"saved {valid.Count}");
        return valid.Count;
    }
}

public class JsonImporter
{
    public int Import(string text)
    {
        var rows = System.Text.Json.JsonSerializer.Deserialize<List<Row>>(text) ?? [];
        Console.WriteLine($"saved {rows.Count}");
        return rows.Count;
    }
}
