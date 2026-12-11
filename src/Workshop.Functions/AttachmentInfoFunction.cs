using System.Net;
using System.Text.Json;
using Amazon.Lambda.APIGatewayEvents;
using Amazon.Lambda.Core;
using Amazon.Lambda.Serialization.SystemTextJson;
using Amazon.S3;
using Amazon.S3.Model;

[assembly: LambdaSerializer(typeof(DefaultLambdaJsonSerializer))]

namespace Workshop.Functions;

/// <summary>
/// AWS Lambda function behind API Gateway:
///   GET /work-orders/{workOrderId}/attachments/{fileName}
///
/// Files attached to a work order (photos, inspection reports) are stored in an S3 bucket
/// under the key work-orders/{workOrderId}/{fileName}. This function returns the details
/// of one attached file.
/// </summary>
public class AttachmentInfoFunction
{
    private static readonly string Bucket =
        Environment.GetEnvironmentVariable("ATTACHMENTS_BUCKET") ?? "workshop-attachments";

    private readonly IAmazonS3 _s3;

    public AttachmentInfoFunction() : this(S3ClientFactory.Create())
    {
    }

    public AttachmentInfoFunction(IAmazonS3 s3)
    {
        _s3 = s3;
    }

    public async Task<APIGatewayProxyResponse> Handler(APIGatewayProxyRequest request, ILambdaContext context)
    {
        if (!int.TryParse(request.PathParameters["workOrderId"], out var workOrderId))
        {
            return Respond(HttpStatusCode.BadRequest, new { message = "workOrderId must be a number." });
        }

        var fileName = request.PathParameters["fileName"];
        var key = $"work-orders/{workOrderId}/{fileName}";

        var metadata = await _s3.GetObjectMetadataAsync(new GetObjectMetadataRequest
        {
            BucketName = Bucket,
            Key = key,
        });

        return Respond(HttpStatusCode.OK, new
        {
            workOrderId,
            fileName,
            sizeBytes = metadata.ContentLength,
            contentType = metadata.Headers.ContentType,
        });
    }

    private static APIGatewayProxyResponse Respond(HttpStatusCode status, object body)
    {
        return new APIGatewayProxyResponse
        {
            StatusCode = (int)status,
            Headers = new Dictionary<string, string> { ["Content-Type"] = "application/json" },
            Body = JsonSerializer.Serialize(body),
        };
    }
}
