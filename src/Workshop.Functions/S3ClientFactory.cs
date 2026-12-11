using Amazon.S3;

namespace Workshop.Functions;

/// <summary>Creates the Amazon S3 client. Not part of any exercise.</summary>
public static class S3ClientFactory
{
    public static IAmazonS3 Create()
    {
        var config = new AmazonS3Config();

        // In this workspace AWS_ENDPOINT_URL points at a local AWS emulator.
        // When the function is deployed the variable is not set and the client uses real S3.
        var endpoint = Environment.GetEnvironmentVariable("AWS_ENDPOINT_URL");
        if (!string.IsNullOrEmpty(endpoint))
        {
            config.ServiceURL = endpoint;
            config.ForcePathStyle = true;
        }

        return new AmazonS3Client(config);
    }
}
