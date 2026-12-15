public interface IOrderState
{
    IOrderState Pay();
    IOrderState Ship();
    IOrderState Cancel();
}

public class Pending : IOrderState
{
    public IOrderState Pay() => new Paid();
    public IOrderState Ship() => throw new InvalidOperationException("Not paid yet");
    public IOrderState Cancel() => new Cancelled();
}

public class Paid : IOrderState
{
    public IOrderState Pay() => throw new InvalidOperationException("Already paid");
    public IOrderState Ship() => new Shipped();
    public IOrderState Cancel() { Payments.Refund(); return new Cancelled(); }
}

public class Shipped : IOrderState
{
    public IOrderState Pay() => throw new InvalidOperationException("Already paid");
    public IOrderState Ship() => throw new InvalidOperationException("Already shipped");
    public IOrderState Cancel() => throw new InvalidOperationException("Already shipped: start a return");
}

public class Cancelled : IOrderState
{
    public IOrderState Pay() => throw new InvalidOperationException("Cancelled");
    public IOrderState Ship() => throw new InvalidOperationException("Cancelled");
    public IOrderState Cancel() => this;
}

public static class Payments
{
    public static void Refund() { }
}

public class Order
{
    public IOrderState State { get; private set; } = new Pending();
    public void Pay() => State = State.Pay();
    public void Ship() => State = State.Ship();
    public void Cancel() => State = State.Cancel();
}
