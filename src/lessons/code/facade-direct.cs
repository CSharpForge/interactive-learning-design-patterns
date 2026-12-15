public record Order(string Sku, decimal Total, string Address, string Email);

public class Inventory { public void Reserve(string sku) { } }
public class Payments { public void Charge(decimal amount) { } }
public class Shipping { public void Book(string address) { } }
public class Mailer { public void Confirm(string email) { } }

public class WebCheckout(Inventory stock, Payments pay, Shipping ship, Mailer mail)
{
    public void Submit(Order o)
    {
        stock.Reserve(o.Sku);
        pay.Charge(o.Total);
        ship.Book(o.Address);
        mail.Confirm(o.Email);
    }
}

public class MobileCheckout(Inventory stock, Payments pay, Shipping ship, Mailer mail)
{
    public void Submit(Order o)
    {
        stock.Reserve(o.Sku);
        pay.Charge(o.Total);
        ship.Book(o.Address);
        mail.Confirm(o.Email);
    }
}

public class PhoneOrders(Inventory stock, Payments pay, Shipping ship, Mailer mail)
{
    public void Submit(Order o)
    {
        stock.Reserve(o.Sku);
        pay.Charge(o.Total);
        ship.Book(o.Address);
        mail.Confirm(o.Email);
    }
}
