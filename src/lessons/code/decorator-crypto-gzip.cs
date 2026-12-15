using System.IO.Compression;
using System.Security.Cryptography;

public static class Saver
{
    public static void Save(string path, byte[] log, Aes aes)
    {
        using Stream file = File.Create(path);
        using Stream gzip = new GZipStream(file, CompressionLevel.Optimal);
        using Stream crypto = new CryptoStream(gzip, aes.CreateEncryptor(), CryptoStreamMode.Write);
        crypto.Write(log);
    }
}
