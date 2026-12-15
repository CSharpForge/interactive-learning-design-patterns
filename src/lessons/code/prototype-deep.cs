public class Goblin
{
    public int Health { get; set; } = 30;
    public List<string> Buffs { get; set; } = [];

    public Goblin Clone()
    {
        var copy = (Goblin)MemberwiseClone();
        copy.Buffs = [.. Buffs];
        return copy;
    }
}

public static class Spawner
{
    public static Goblin Spawn(Goblin prototype)
    {
        var goblin = prototype.Clone();
        goblin.Buffs.Add("burning");
        return goblin;
    }
}
