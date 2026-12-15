public interface INotifier
{
    void Send(string to, string text);
}

public class EmailNotifier : INotifier
{
    public void Send(string to, string text) =>
        Console.WriteLine($"Email to {to}: {text}");
}

public class Checkout(INotifier notifier)
{
    public void Place(string customer) =>
        notifier.Send(customer, "Your order is placed");
}

public static class Shop
{
    public static void Run() =>
        new Checkout(new EmailNotifier()).Place("sam@example.com");
}
