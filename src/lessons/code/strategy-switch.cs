public record Player(string Name, int Score, TimeSpan Time);

public class Leaderboard(List<Player> players)
{
    public List<Player> Ranked(string order)
    {
        var copy = new List<Player>(players);
        switch (order)
        {
            case "score": copy.Sort((a, b) => b.Score.CompareTo(a.Score)); break;
            case "time": copy.Sort((a, b) => a.Time.CompareTo(b.Time)); break;
            case "name": copy.Sort((a, b) => string.Compare(a.Name, b.Name, StringComparison.Ordinal)); break;
            default: throw new ArgumentException(order);
        }
        return copy;
    }
}

public static class Game
{
    public static List<Player> Show(Leaderboard board) => board.Ranked("score");
}
