// Code test cloud kit: calls a .NET Lambda handler the way the Lambda service would.
//
//   FunctionRunner "<Namespace.Type>, <Assembly>" <MethodName>      (event JSON on standard input)
//
// It reads the event with the same serializer Lambda uses, calls the handler, and prints
// one line of JSON:
//   {"ok":true,"response":{...}}                       the handler returned
//   {"ok":false,"errorType":"...","error":"..."}       the handler threw
//
// A test compiles this file into a small project that references its function project.
using System.Reflection;
using System.Text;
using System.Text.Json;
using Amazon.Lambda.Core;
using Amazon.Lambda.Serialization.SystemTextJson;

if (args.Length < 2)
{
    Console.Error.WriteLine("Usage: FunctionRunner \"<Namespace.Type>, <Assembly>\" <MethodName>   (event JSON on standard input)");
    return 2;
}

try
{
    var type = Type.GetType(args[0], throwOnError: true)!;
    var method = type.GetMethod(args[1]) ?? throw new InvalidOperationException($"No public method named {args[1]} on {type.FullName}.");
    var parameters = method.GetParameters();
    ILambdaSerializer serializer = new DefaultLambdaJsonSerializer();

    object? lambdaEvent;
    using (var input = new MemoryStream(Encoding.UTF8.GetBytes(Console.In.ReadToEnd())))
    {
        var deserialize = typeof(ILambdaSerializer).GetMethod(nameof(ILambdaSerializer.Deserialize))!
            .MakeGenericMethod(parameters[0].ParameterType);
        lambdaEvent = deserialize.Invoke(serializer, new object[] { input });
    }

    var instance = Activator.CreateInstance(type);
    var callArguments = parameters.Length >= 2 ? new object?[] { lambdaEvent, null } : new object?[] { lambdaEvent };
    var result = method.Invoke(instance, callArguments);
    if (result is Task task)
    {
        await task;
        // Task<T> carries the handler's response. A plain Task carries nothing.
        result = method.ReturnType.IsGenericType ? method.ReturnType.GetProperty("Result")!.GetValue(task) : null;
    }

    using var output = new MemoryStream();
    if (result is not null)
    {
        var serialize = typeof(ILambdaSerializer).GetMethod(nameof(ILambdaSerializer.Serialize))!
            .MakeGenericMethod(result.GetType());
        serialize.Invoke(serializer, new object[] { result, output });
    }
    var responseJson = output.Length == 0 ? "null" : Encoding.UTF8.GetString(output.ToArray());
    Console.WriteLine("{\"ok\":true,\"response\":" + responseJson + "}");
    return 0;
}
catch (Exception exception)
{
    var cause = exception;
    while (cause is TargetInvocationException && cause.InnerException is not null) cause = cause.InnerException;
    Console.WriteLine(JsonSerializer.Serialize(new { ok = false, errorType = cause.GetType().Name, error = cause.Message }));
    return 0;
}
