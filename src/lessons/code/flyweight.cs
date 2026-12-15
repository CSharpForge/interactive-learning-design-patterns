public sealed class TreeKind(string name, byte[] mesh, byte[] texture)
{
    public string Name => name;
    public int Bytes => mesh.Length + texture.Length;
    public void Draw(float x, float y, float scale) { }
}

public static class TreeKinds
{
    private static readonly Dictionary<string, TreeKind> cache = [];

    public static TreeKind Get(string name)
    {
        if (!cache.TryGetValue(name, out var kind))
        {
            kind = new TreeKind(name, File.ReadAllBytes($"{name}.mesh"), File.ReadAllBytes($"{name}.png"));
            cache[name] = kind;
        }
        return kind;
    }
}

public readonly record struct Tree(float X, float Y, float Scale, TreeKind Kind)
{
    public void Draw() => Kind.Draw(X, Y, Scale);
}

public static class Forest
{
    public static Tree Plant(string name, float x, float y) => new(x, y, 1f, TreeKinds.Get(name));
}
