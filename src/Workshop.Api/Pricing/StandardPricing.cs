namespace Workshop.Api.Pricing;

/// <summary>Parts plus labor at the workshop's hourly rate.</summary>
public class StandardPricing : IPricingRule
{
    public const decimal LaborRatePerHour = 95.00m;

    public virtual decimal Calculate(decimal partsTotal, decimal laborHours)
    {
        return partsTotal + Math.Round(laborHours * LaborRatePerHour, 2);
    }
}
