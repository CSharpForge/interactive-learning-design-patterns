public interface IVisitor
{
    void Visit(Heading heading);
    void Visit(Paragraph paragraph);
    void Visit(Image image);
}

public abstract class Node
{
    public abstract void Accept(IVisitor visitor);
}

public class Heading(string text) : Node
{
    public string Text => text;
    public override void Accept(IVisitor visitor) => visitor.Visit(this);
}

public class Paragraph(string text) : Node
{
    public string Text => text;
    public override void Accept(IVisitor visitor) => visitor.Visit(this);
}

public class Image(string alt) : Node
{
    public string Alt => alt;
    public override void Accept(IVisitor visitor) => visitor.Visit(this);
}

public class Document(List<Node> nodes)
{
    public void Accept(IVisitor visitor)
    {
        foreach (var node in nodes) node.Accept(visitor);
    }
}

public class HtmlExport : IVisitor
{
    public List<string> Html { get; } = [];
    public void Visit(Heading heading) => Html.Add($"<h1>{heading.Text}</h1>");
    public void Visit(Paragraph paragraph) => Html.Add($"<p>{paragraph.Text}</p>");
    public void Visit(Image image) => Html.Add($"<img alt=\"{image.Alt}\">");
}

public class WordCount : IVisitor
{
    public int Words { get; private set; }
    public void Visit(Heading heading) => Words += Count(heading.Text);
    public void Visit(Paragraph paragraph) => Words += Count(paragraph.Text);
    public void Visit(Image image) { }
    private static int Count(string text) => text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
}

public static class Editor
{
    public static int Words(Document doc)
    {
        var count = new WordCount();
        doc.Accept(count);
        return count.Words;
    }

    public static string Html(Document doc)
    {
        var export = new HtmlExport();
        doc.Accept(export);
        return string.Concat(export.Html);
    }
}
