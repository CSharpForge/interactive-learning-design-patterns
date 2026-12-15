public interface IGround { }
public interface ITree { }
public interface IEnemy { }
public class Ice : IGround { }
public class Pine : ITree { }
public class Yeti : IEnemy { }

public interface ILevelKit
{
    IGround CreateGround();
    ITree CreateTree();
    IEnemy CreateEnemy();
}

public class SnowKit : ILevelKit
{
    public IGround CreateGround() => new Ice();
    public ITree CreateTree() => new Pine();
    public IEnemy CreateEnemy() => new Yeti();
}

public class Level(ILevelKit kit)
{
    public IGround Ground { get; } = kit.CreateGround();
    public ITree Tree { get; } = kit.CreateTree();
    public IEnemy Enemy { get; } = kit.CreateEnemy();
}
