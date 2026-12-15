public record Cart(decimal Total, bool Member, int Items);

public static class Checkout
{
    public static decimal Price(Cart cart) =>
        (cart.Total > 100 && cart.Member) || cart.Items > 5 ? cart.Total * 0.9m : cart.Total;
}
