public record Score(int Home, int Away);

public class Match(Scoreboard board, PhoneApp app, Commentary log, Stats stats)
{
    private Score score = new(0, 0);

    public void Goal(bool home)
    {
        score = home ? score with { Home = score.Home + 1 } : score with { Away = score.Away + 1 };
        board.Show(score);
        app.Push(score);
        log.Record(score);
        stats.Count(score);
    }
}

public class Scoreboard
{
    public void Show(Score s) => Console.WriteLine($"{s.Home} - {s.Away}");
}

public class PhoneApp
{
    public void Push(Score s) => Console.WriteLine($"Goal! {s.Home} - {s.Away}");
}

public class Commentary
{
    public List<Score> Log { get; } = [];
    public void Record(Score s) => Log.Add(s);
}

public class Stats
{
    public int Goals { get; private set; }
    public void Count(Score s) => Goals++;
}

public static class Stadium
{
    public static void Open()
    {
        var match = new Match(new Scoreboard(), new PhoneApp(), new Commentary(), new Stats());
        match.Goal(home: true);
        match.Goal(home: false);
    }
}
