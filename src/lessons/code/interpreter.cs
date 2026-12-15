public record Cart(decimal Total, bool Member, int Items);

public interface IRule
{
    bool Matches(Cart cart);
}

public record TotalOver(decimal Amount) : IRule
{
    public bool Matches(Cart cart) => cart.Total > Amount;
}

public record ItemsOver(int Count) : IRule
{
    public bool Matches(Cart cart) => cart.Items > Count;
}

public record IsMember : IRule
{
    public bool Matches(Cart cart) => cart.Member;
}

public record And(IRule Left, IRule Right) : IRule
{
    public bool Matches(Cart cart) => Left.Matches(cart) && Right.Matches(cart);
}

public record Or(IRule Left, IRule Right) : IRule
{
    public bool Matches(Cart cart) => Left.Matches(cart) || Right.Matches(cart);
}

public static class RuleText
{
    public static IRule Parse(string text)
    {
        foreach (var op in new[] { " or ", " and " })
        {
            var at = text.IndexOf(op, StringComparison.Ordinal);
            if (at < 0) continue;
            var (left, right) = (Parse(text[..at]), Parse(text[(at + op.Length)..]));
            return op == " or " ? new Or(left, right) : new And(left, right);
        }
        if (text.StartsWith("total > ")) return new TotalOver(int.Parse(text[8..]));
        if (text.StartsWith("items > ")) return new ItemsOver(int.Parse(text[8..]));
        return text == "member" ? new IsMember() : throw new FormatException(text);
    }
}

public static class Checkout
{
    public static string Rule { get; set; } = "total > 100 and member or items > 5";

    public static decimal Price(Cart cart) =>
        RuleText.Parse(Rule).Matches(cart) ? cart.Total * 0.9m : cart.Total;
}
