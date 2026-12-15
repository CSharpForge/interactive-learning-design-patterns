public class Document
{
    public string Text { get; set; } = "";
}

public interface ICommand
{
    void Do(Document doc);
    void Undo(Document doc);
}

public class TypeText(string text) : ICommand
{
    public void Do(Document doc) => doc.Text += text;
    public void Undo(Document doc) => doc.Text = doc.Text[..^text.Length];
}

public class MakeUpper : ICommand
{
    private string before = "";
    public void Do(Document doc) { before = doc.Text; doc.Text = doc.Text.ToUpperInvariant(); }
    public void Undo(Document doc) => doc.Text = before;
}

public class Editor
{
    private readonly Document doc = new();
    private readonly Stack<ICommand> history = new();

    public void Run(ICommand command) { command.Do(doc); history.Push(command); }
    public void Undo() { if (history.TryPop(out var last)) last.Undo(doc); }
    public string Text => doc.Text;
}

public static class Session
{
    public static string Write(Editor editor)
    {
        editor.Run(new TypeText("Hi"));
        editor.Run(new TypeText(" there"));
        editor.Run(new MakeUpper());
        return editor.Text;
    }
}
