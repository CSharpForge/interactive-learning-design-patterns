public sealed class Tree(float x, float y, float scale, string name)
{
    private readonly byte[] mesh = File.ReadAllBytes($"{name}.mesh");
    private readonly byte[] texture = File.ReadAllBytes($"{name}.png");

    public int Bytes => mesh.Length + texture.Length;
    public void Draw() => Console.WriteLine($"{name} at {x},{y} x{scale}");
}

public static class Forest
{
    public static Tree Plant(string name, float x, float y) => new(x, y, 1f, name);
}
