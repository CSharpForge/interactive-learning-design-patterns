public interface IPart
{
    string Name { get; }
}

public record Camera(string Name = "camera") : IPart;
public record Gps(string Name = "gps") : IPart;
public record Speaker(string Name = "speaker") : IPart;
public record Light(string Name = "light") : IPart;

public class Drone
{
    private readonly List<IPart> parts = [];

    public Drone Add(IPart part) { parts.Add(part); return this; }

    public void Swap(IPart old, IPart next) =>
        parts[parts.IndexOf(old)] = next;
}
