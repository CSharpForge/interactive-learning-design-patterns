public class Song(string title, Song? next = null)
{
    public string Title => title;
    public Song? Next => next;
}

public class Folder(string name, List<string> songs, List<Folder> folders)
{
    public string Name => name;
    public List<string> Songs => songs;
    public List<Folder> Folders => folders;
}

public static class Player
{
    public static void PlayArray(string[] songs)
    {
        for (var i = 0; i < songs.Length; i++) Console.WriteLine(songs[i]);
    }

    public static void PlayLinked(Song? first)
    {
        for (var song = first; song is not null; song = song.Next) Console.WriteLine(song.Title);
    }

    public static void PlayFolders(Folder folder)
    {
        foreach (var song in folder.Songs) Console.WriteLine(song);
        foreach (var sub in folder.Folders) PlayFolders(sub);
    }
}
