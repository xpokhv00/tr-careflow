using System.Diagnostics;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace RT_CareFlow.Api.Tests.TestSupport;

/// <summary>
/// Runs a controller action through the real MVC pipeline — model binding, the automatic <c>400</c> of
/// <c>[ApiController]</c>, the action itself and its result — without starting a server.
/// Authentication is not part of that pipeline, so <c>[Authorize]</c> is not checked.
/// </summary>
internal static class ControllerAction
{
    /// <summary>Calls a GET action with the given query string and returns the HTTP status of the response.</summary>
    public static async Task<int> GetAsync<TController>(string actionName, string queryString, ISender sender)
        where TController : ControllerBase
    {
        using var diagnostics = new DiagnosticListener("RT-CareFlow.Api.Tests");
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddSingleton(diagnostics);
        services.AddSingleton<DiagnosticSource>(diagnostics);
        services.AddSingleton(sender);
        services.AddControllers().AddApplicationPart(typeof(TController).Assembly);
        await using ServiceProvider provider = services.BuildServiceProvider();

        ControllerActionDescriptor action = provider.GetRequiredService<IActionDescriptorCollectionProvider>()
            .ActionDescriptors.Items
            .OfType<ControllerActionDescriptor>()
            .Single(descriptor => descriptor.ControllerTypeInfo == typeof(TController) && descriptor.ActionName == actionName);

        using var responseBody = new MemoryStream();
        var httpContext = new DefaultHttpContext { RequestServices = provider };
        httpContext.Request.Method = HttpMethods.Get;
        httpContext.Request.QueryString = new QueryString(queryString);
        httpContext.Response.Body = responseBody;

        var actionContext = new ActionContext(httpContext, new RouteData(), action);
        IActionInvoker invoker = provider.GetRequiredService<IActionInvokerFactory>().CreateInvoker(actionContext)!;
        await invoker.InvokeAsync();

        return httpContext.Response.StatusCode;
    }
}
