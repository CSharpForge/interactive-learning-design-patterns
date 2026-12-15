public class FileItem(string name, long kb)
{
    public string Name => name;
    public long Kb => kb;
}

public class Folder(string name)
{
    public string Name => name;
    public List<object> Items { get; } = [];
}

public class Shortcut(string target)
{
    public string Target => target;
}

public static class Explorer
{
    public static long SizeOf(object item) => item switch
    {
        FileItem file => file.Kb,
        Folder folder => folder.Items.Sum(SizeOf),
        _ => throw new NotSupportedException(item.GetType().Name),
    };
}
