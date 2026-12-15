public class Hero
{
    public int Health { get; set; } = 100;
    public int Gold { get; set; }
    public (int X, int Y) Position { get; set; }

    public void Walk(int dx, int dy) => Position = (Position.X + dx, Position.Y + dy);
    public void Loot(int coins) => Gold += coins;
    public void Hit(int damage) => Health = Math.Max(0, Health - damage);
}

public record SaveData(int Health, (int X, int Y) Position);

public class SaveSlots
{
    private readonly Stack<SaveData> saves = new();
    public void Keep(Hero hero) => saves.Push(new SaveData(hero.Health, hero.Position));

    public void Load(Hero hero)
    {
        var save = saves.Peek();
        hero.Health = save.Health;
        hero.Position = save.Position;
    }
}

public static class Game
{
    public static void Play(Hero hero, SaveSlots slots)
    {
        hero.Walk(3, 1);
        hero.Loot(20);
        slots.Keep(hero);
        hero.Hit(100);
        slots.Load(hero);
    }
}
