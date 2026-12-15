using System.Security.Cryptography;

public static class Saver
{
    public static void Save(string path, byte[] log, Aes aes)
    {
        using Stream file = File.Create(path);
        using Stream crypto = new CryptoStream(file, aes.CreateEncryptor(), CryptoStreamMode.Write);
        crypto.Write(log);
    }
}
