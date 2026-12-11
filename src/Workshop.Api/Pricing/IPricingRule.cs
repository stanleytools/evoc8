namespace Workshop.Api.Pricing;

/// <summary>Works out what a work order costs the customer.</summary>
public interface IPricingRule
{
    decimal Calculate(decimal partsTotal, decimal laborHours);
}
