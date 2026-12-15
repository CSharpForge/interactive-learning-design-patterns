public class EmailSender
{
    public void Send(string to, string text) =>
        Console.WriteLine($"Email to {to}: {text}");
}

public class Checkout
{
    private readonly EmailSender sender = new();

    public void Place(string customer) =>
        sender.Send(customer, "Your order is placed");
}
