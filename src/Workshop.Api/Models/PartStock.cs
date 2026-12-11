namespace Workshop.Api.Models;

public class PartStock
{
    public string PartNumber { get; set; }
    public string Name { get; set; }
    public int Stock { get; set; }
    public int OnOrder { get; set; }
    public int ReorderLevel { get; set; }
}
