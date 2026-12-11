namespace Workshop.Api.Pricing;

/// <summary>Standard pricing plus a 15% rush fee, for work the customer needs done first.</summary>
public class RushPricing : StandardPricing
{
    public const decimal RushFeeRate = 0.15m;

    public new decimal Calculate(decimal partsTotal, decimal laborHours)
    {
        var standard = base.Calculate(partsTotal, laborHours);
        var rushFee = Math.Round(standard * RushFeeRate, 2);
        return standard + rushFee;
    }
}
