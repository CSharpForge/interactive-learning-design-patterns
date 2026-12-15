public interface IItem
{
    long Size();
}

public class FileItem(string name, long kb) : IItem
{
    public string Name => name;
    public long Size() => kb;
}

public class Folder(string name) : IItem
{
    private readonly List<IItem> items = [];
    public string Name => name;
    public Folder Add(IItem item) { items.Add(item); return this; }
    public long Size() => items.Sum(item => item.Size());
}

public class Shortcut(string target) : IItem
{
    public string Target => target;
    public long Size() => 1;
}

public static class Explorer
{
    public static long Show(IItem item) => item.Size();
}
