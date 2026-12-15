using System.IO.Compression;

public static class Saver
{
    public static void Save(string path, byte[] log)
    {
        using Stream file = File.Create(path);
        using Stream gzip = new GZipStream(file, CompressionLevel.Optimal);
        gzip.Write(log);
    }
}
