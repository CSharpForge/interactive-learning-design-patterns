public class LegacyPay
{
    public void MakePayment(int cents, string currency) { }
}

public class Checkout
{
    private readonly LegacyPay legacy = new();

    public void Pay(decimal total) =>
        legacy.MakePayment((int)Math.Round(total * 100), "EUR");

    public void PayShipping(decimal fee) =>
        legacy.MakePayment((int)Math.Round(fee * 100), "EUR");

    public void Tip(decimal tip) =>
        legacy.MakePayment((int)Math.Round(tip * 100), "EUR");
}

public static class Shop
{
    public static void Run() => new Checkout().Pay(19.99m);
}
