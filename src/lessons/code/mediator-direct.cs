public class ShippingList
{
    public List<string> Options { get; private set; } = ["Post", "Courier"];
    public void ShowFor(string country) => Options = country == "SE" ? ["Post", "Courier"] : ["Post"];
}

public class TotalLabel
{
    public decimal Total { get; private set; } = 100m;
    public void Update(decimal total) => Total = total;
}

public class CouponBox(TotalLabel total)
{
    public string? Code { get; private set; }
    public bool Enabled { get; set; } = true;
    public void Enter(string code) { Code = code; total.Update(Enabled && code == "SAVE10" ? 90m : 100m); }
}

public class CountryBox(ShippingList shipping, CouponBox coupon, TotalLabel total)
{
    public string Country { get; private set; } = "SE";

    public void Pick(string country)
    {
        Country = country;
        shipping.ShowFor(country);
        coupon.Enabled = country == "SE";
        total.Update(coupon.Enabled && coupon.Code == "SAVE10" ? 90m : 100m);
    }
}
