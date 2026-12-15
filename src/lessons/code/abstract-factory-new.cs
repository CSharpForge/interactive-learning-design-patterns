public interface IGround { }
public interface ITree { }
public interface IEnemy { }
public class Ice : IGround { }
public class Pine : ITree { }
public class Scorpion : IEnemy { }

public class Level
{
    public IGround Ground { get; } = new Ice();
    public ITree Tree { get; } = new Pine();
    public IEnemy Enemy { get; } = new Scorpion();
}
