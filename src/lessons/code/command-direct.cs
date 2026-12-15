public class Editor
{
    public string Text { get; private set; } = "";

    public void TypeText(string text) => Text += text;
    public void MakeUpper() => Text = Text.ToUpperInvariant();
    public void Undo() => throw new NotSupportedException("Nothing remembers what was done");
}

public static class Session
{
    public static string Write(Editor editor)
    {
        editor.TypeText("Hi");
        editor.TypeText(" there");
        editor.MakeUpper();
        return editor.Text;
    }
}
