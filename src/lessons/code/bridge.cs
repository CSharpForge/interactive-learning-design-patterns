public interface IRenderer
{
    void Polygon(int sides, float size);
}

public class SvgRenderer : IRenderer
{
    public void Polygon(int sides, float size) => Console.WriteLine($"svg {sides} {size}");
}

public class CanvasRenderer : IRenderer
{
    public void Polygon(int sides, float size) => Console.WriteLine($"canvas {sides} {size}");
}

public class PrintRenderer : IRenderer
{
    public void Polygon(int sides, float size) => Console.WriteLine($"print {sides} {size}");
}

public abstract class Shape(IRenderer renderer)
{
    protected IRenderer Renderer { get; } = renderer;
    public abstract void Draw();
}

public class Triangle(IRenderer r) : Shape(r) { public override void Draw() => Renderer.Polygon(3, 10); }
public class Square(IRenderer r) : Shape(r) { public override void Draw() => Renderer.Polygon(4, 10); }
public class Pentagon(IRenderer r) : Shape(r) { public override void Draw() => Renderer.Polygon(5, 10); }
public class Hexagon(IRenderer r) : Shape(r) { public override void Draw() => Renderer.Polygon(6, 10); }

public static class Demo
{
    public static void Run() => new Square(new CanvasRenderer()).Draw();
}
