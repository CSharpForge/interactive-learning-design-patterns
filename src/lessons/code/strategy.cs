public record Player(string Name, int Score, TimeSpan Time);

public class ByScore : IComparer<Player>
{
    public int Compare(Player? a, Player? b) => (b?.Score ?? 0).CompareTo(a?.Score ?? 0);
}

public class ByTime : IComparer<Player>
{
    public int Compare(Player? a, Player? b) => (a?.Time ?? TimeSpan.Zero).CompareTo(b?.Time ?? TimeSpan.Zero);
}

public class ByName : IComparer<Player>
{
    public int Compare(Player? a, Player? b) => string.Compare(a?.Name, b?.Name, StringComparison.Ordinal);
}

public class Leaderboard(List<Player> players)
{
    public List<Player> Ranked(IComparer<Player> order)
    {
        var copy = new List<Player>(players);
        copy.Sort(order);
        return copy;
    }
}

public static class Game
{
    public static List<Player> Show(Leaderboard board) => board.Ranked(new ByScore());
}
