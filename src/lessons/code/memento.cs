public interface ISave
{
    DateTime Taken { get; }
}

public class Hero
{
    private int health = 100;
    private int gold;
    private (int X, int Y) position;

    public void Walk(int dx, int dy) => position = (position.X + dx, position.Y + dy);
    public void Loot(int coins) => gold += coins;
    public void Hit(int damage) => health = Math.Max(0, health - damage);

    public ISave Save() => new Snapshot(health, gold, position);

    public void Restore(ISave save)
    {
        if (save is Snapshot s) (health, gold, position) = (s.Health, s.Gold, s.Position);
    }

    private sealed record Snapshot(int Health, int Gold, (int X, int Y) Position) : ISave
    {
        public DateTime Taken { get; } = DateTime.Now;
    }
}

public class SaveSlots
{
    private readonly Stack<ISave> saves = new();
    public void Keep(ISave save) => saves.Push(save);
    public ISave Latest() => saves.Peek();
}

public static class Game
{
    public static void Play(Hero hero, SaveSlots slots)
    {
        hero.Walk(3, 1);
        hero.Loot(20);
        slots.Keep(hero.Save());
        hero.Hit(100);
        hero.Restore(slots.Latest());
    }
}
