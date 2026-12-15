public abstract class Node
{
    public abstract string ToHtml();
    public abstract int Words();
}

public class Heading(string text) : Node
{
    public override string ToHtml() => $"<h1>{text}</h1>";
    public override int Words() => text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
}

public class Paragraph(string text) : Node
{
    public override string ToHtml() => $"<p>{text}</p>";
    public override int Words() => text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
}

public class Image(string alt) : Node
{
    public override string ToHtml() => $"<img alt=\"{alt}\">";
    public override int Words() => 0;
}

public class Document(List<Node> nodes)
{
    public string ToHtml() => string.Concat(nodes.Select(n => n.ToHtml()));
    public int Words() => nodes.Sum(n => n.Words());
}

public static class Editor
{
    public static int Words(Document doc) => doc.Words();
    public static string Html(Document doc) => doc.ToHtml();
}
