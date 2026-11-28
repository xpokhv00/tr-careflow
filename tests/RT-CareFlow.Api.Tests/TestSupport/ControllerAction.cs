using System.Diagnostics;
using System.Security.Claims;
using System.Text;
using MediatR;
using Microsoft.AspNetCore.Authentication;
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
        ControllerResponse response = await InvokeAsync<TController>(
            actionName,
            sender,
            request =>
            {
                request.Method = HttpMethods.Get;
                request.QueryString = new QueryString(queryString);
            });
        return response.StatusCode;
    }

    /// <summary>
    /// Calls a POST action with the given route values and JSON body and returns the response.
    /// <paramref name="configureRequest"/> can add the signed-in user and headers.
    /// </summary>
    public static Task<ControllerResponse> PostAsync<TController>(
        string actionName,
        IReadOnlyDictionary<string, string> routeValues,
        string jsonBody,
        ISender sender,
        Action<HttpContext>? configureRequest = null)
        where TController : ControllerBase =>
        InvokeAsync<TController>(
            actionName,
            sender,
            request =>
            {
                request.Method = HttpMethods.Post;
                request.ContentType = "application/json";
                request.Body = new MemoryStream(Encoding.UTF8.GetBytes(jsonBody));
                foreach ((string name, string value) in routeValues)
                {
                    request.RouteValues[name] = value;
                }

                configureRequest?.Invoke(request.HttpContext);
            });

    private static async Task<ControllerResponse> InvokeAsync<TController>(string actionName, ISender sender, Action<HttpRequest> configureRequest)
        where TController : ControllerBase
    {
        using var diagnostics = new DiagnosticListener("RT-CareFlow.Api.Tests");
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddSingleton(diagnostics);
        services.AddSingleton<DiagnosticSource>(diagnostics);
        services.AddSingleton(sender);
        services.AddSingleton<IAuthenticationService, StatusOnlyAuthenticationService>();
        services.AddControllers().AddApplicationPart(typeof(TController).Assembly);
        await using ServiceProvider provider = services.BuildServiceProvider();

        ControllerActionDescriptor action = provider.GetRequiredService<IActionDescriptorCollectionProvider>()
            .ActionDescriptors.Items
            .OfType<ControllerActionDescriptor>()
            .Single(descriptor => descriptor.ControllerTypeInfo == typeof(TController) && descriptor.ActionName == actionName);

        using var responseBody = new MemoryStream();
        var httpContext = new DefaultHttpContext { RequestServices = provider };
        httpContext.Response.Body = responseBody;
        configureRequest(httpContext.Request);

        var actionContext = new ActionContext(httpContext, new RouteData(httpContext.Request.RouteValues), action);
        IActionInvoker invoker = provider.GetRequiredService<IActionInvokerFactory>().CreateInvoker(actionContext)!;
        await invoker.InvokeAsync();

        return new ControllerResponse(httpContext.Response.StatusCode, Encoding.UTF8.GetString(responseBody.ToArray()));
    }

    /// <summary>
    /// Answers the <c>Challenge()</c> and <c>Forbid()</c> results of an action the way the JWT bearer
    /// authentication of the application does: with the status <c>401</c> or <c>403</c> and no body.
    /// </summary>
    private sealed class StatusOnlyAuthenticationService : IAuthenticationService
    {
        public Task ChallengeAsync(HttpContext context, string? scheme, AuthenticationProperties? properties)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        }

        public Task ForbidAsync(HttpContext context, string? scheme, AuthenticationProperties? properties)
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        }

        public Task<AuthenticateResult> AuthenticateAsync(HttpContext context, string? scheme) =>
            Task.FromResult(AuthenticateResult.NoResult());

        public Task SignInAsync(HttpContext context, string? scheme, ClaimsPrincipal principal, AuthenticationProperties? properties) =>
            throw new NotSupportedException();

        public Task SignOutAsync(HttpContext context, string? scheme, AuthenticationProperties? properties) =>
            throw new NotSupportedException();
    }
}

/// <summary>What a controller action answered: the HTTP status and the body as text.</summary>
internal sealed record ControllerResponse(int StatusCode, string Body);
