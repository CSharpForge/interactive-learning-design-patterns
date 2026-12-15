public sealed class Settings
{
    private static Settings? instance;

    private Settings() { }

    public string Theme { get; set; } = "light";

    public static Settings Instance
    {
        get
        {
            if (instance is null)
                instance = new Settings();
            return instance;
        }
    }
}
