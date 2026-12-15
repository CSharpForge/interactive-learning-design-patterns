public sealed class Settings
{
    private static readonly Lazy<Settings> instance =
        new(() => new Settings());

    private Settings() { }

    public string Theme { get; set; } = "light";

    public static Settings Instance => instance.Value;
}
