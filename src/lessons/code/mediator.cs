public interface IFormMediator
{
    void Changed(Widget sender);
}

public abstract class Widget
{
    public IFormMediator? Form { get; set; }
    protected void Notify() => Form?.Changed(this);
}

public class CountryBox : Widget
{
    public string Country { get; private set; } = "SE";
    public void Pick(string country) { Country = country; Notify(); }
}

public class ShippingList : Widget
{
    public List<string> Options { get; private set; } = ["Post", "Courier"];
    public void ShowFor(string country) => Options = country == "SE" ? ["Post", "Courier"] : ["Post"];
}

public class CouponBox : Widget
{
    public string? Code { get; private set; }
    public bool Enabled { get; set; } = true;
    public void Enter(string code) { Code = code; Notify(); }
}

public class TotalLabel : Widget
{
    public decimal Total { get; private set; } = 100m;
    public void Update(decimal total) => Total = total;
}

public class CheckoutForm : IFormMediator
{
    private readonly CountryBox country = new();
    private readonly ShippingList shipping = new();
    private readonly CouponBox coupon = new();
    private readonly TotalLabel total = new();

    public CheckoutForm()
    {
        foreach (Widget w in new Widget[] { country, shipping, coupon, total }) w.Form = this;
    }

    public void Changed(Widget sender)
    {
        if (sender == country)
        {
            shipping.ShowFor(country.Country);
            coupon.Enabled = country.Country == "SE";
        }
        total.Update(coupon.Enabled && coupon.Code == "SAVE10" ? 90m : 100m);
    }
}
