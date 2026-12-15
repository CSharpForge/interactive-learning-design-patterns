public interface IPayments
{
    void Charge(decimal amount);
}

public class LegacyPay
{
    public void MakePayment(int cents, string currency) { }
}

public class LegacyPayAdapter(LegacyPay legacy) : IPayments
{
    public void Charge(decimal amount) =>
        legacy.MakePayment((int)Math.Round(amount * 100), "EUR");
}

public class Checkout(IPayments payments)
{
    public void Pay(decimal total) => payments.Charge(total);
    public void PayShipping(decimal fee) => payments.Charge(fee);
    public void Tip(decimal tip) => payments.Charge(tip);
}

public static class Shop
{
    public static void Run() =>
        new Checkout(new LegacyPayAdapter(new LegacyPay())).Pay(19.99m);
}
