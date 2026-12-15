using System.Collections;

public class ArrayPlaylist(string[] songs) : IEnumerable<string>
{
    public IEnumerator<string> GetEnumerator()
    {
        for (var i = 0; i < songs.Length; i++) yield return songs[i];
    }
    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
}

public class Song(string title, Song? next = null)
{
    public string Title => title;
    public Song? Next => next;
}

public class LinkedPlaylist(Song? first) : IEnumerable<string>
{
    public IEnumerator<string> GetEnumerator()
    {
        for (var song = first; song is not null; song = song.Next) yield return song.Title;
    }
    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
}

public class Folder(string name, List<string> songs, List<Folder> folders)
{
    public string Name => name;
    public List<string> Songs => songs;
    public List<Folder> Folders => folders;
}

public class FolderPlaylist(Folder root) : IEnumerable<string>
{
    public IEnumerator<string> GetEnumerator() => Walk(root).GetEnumerator();
    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

    private static IEnumerable<string> Walk(Folder folder)
    {
        foreach (var song in folder.Songs) yield return song;
        foreach (var sub in folder.Folders)
            foreach (var song in Walk(sub)) yield return song;
    }
}

public static class Player
{
    public static void PlayAll(IEnumerable<string> playlist)
    {
        foreach (var title in playlist) Console.WriteLine(title);
    }
}
