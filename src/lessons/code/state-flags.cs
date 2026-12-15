public static class Payments
{
    public static void Refund() { }
}

public class Order
{
    public string Status { get; private set; } = "pending";

    public void Pay()
    {
        if (Status != "pending") throw new InvalidOperationException(Status);
        Status = "paid";
    }

    public void Ship()
    {
        if (Status != "paid") throw new InvalidOperationException(Status);
        Status = "shipped";
    }

    public void Cancel()
    {
        if (Status == "paid") Payments.Refund();
        Status = "cancelled";
    }
}
