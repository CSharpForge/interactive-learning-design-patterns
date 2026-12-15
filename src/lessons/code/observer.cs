public record Score(int Home, int Away);

public class Match
{
    public event EventHandler<Score>? ScoreChanged;
    private Score score = new(0, 0);

    public void Goal(bool home)
    {
        score = home ? score with { Home = score.Home + 1 } : score with { Away = score.Away + 1 };
        ScoreChanged?.Invoke(this, score);
    }
}

public class Scoreboard
{
    public void Show(object? sender, Score s) => Console.WriteLine($"{s.Home} - {s.Away}");
}

public class PhoneApp
{
    public void Push(object? sender, Score s) => Console.WriteLine($"Goal! {s.Home} - {s.Away}");
}

public class Commentary
{
    public List<Score> Log { get; } = [];
    public void Record(object? sender, Score s) => Log.Add(s);
}

public class Stats
{
    public int Goals { get; private set; }
    public void Count(object? sender, Score s) => Goals++;
}

public static class Stadium
{
    public static void Open(Match match)
    {
        var board = new Scoreboard();
        var app = new PhoneApp();
        var log = new Commentary();
        var stats = new Stats();
        match.ScoreChanged += board.Show;
        match.ScoreChanged += app.Push;
        match.ScoreChanged += log.Record;
        match.ScoreChanged += stats.Count;
        match.Goal(home: true);
        match.ScoreChanged -= stats.Count;
        match.Goal(home: false);
    }
}
