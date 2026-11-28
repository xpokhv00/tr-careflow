using System.Globalization;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reading.SqlScripts;

namespace RT_CareFlow.Application;

/// <summary>Registers the application layer in the dependency injection container.</summary>
public static class DependencyInjection
{
    /// <summary>
    /// Adds the MediatR handlers with the validation pipeline, the FluentValidation validators and the
    /// legacy migration services of this assembly.
    /// </summary>
    /// <param name="services">The service collection to add to.</param>
    /// <returns>The same service collection, so that calls can be chained.</returns>
    /// <example>
    /// <code>
    /// builder.Services.AddApplication();
    /// builder.Services.AddInfrastructure(builder.Configuration);
    /// </code>
    /// </example>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(typeof(DependencyInjection).Assembly);
            cfg.AddBehavior(typeof(IPipelineBehavior<,>), typeof(ValidationBehaviour<,>));
        });
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        // The application is Czech, so the built-in validation messages are shown in Czech as well.
        ValidatorOptions.Global.LanguageManager.Culture = new CultureInfo("cs");

        services.TryAddSingleton(TimeProvider.System);
        services.AddOptions<LegacyMigrationOptions>();
        services.AddSingleton<ILegacyDatasetReader, SqlScriptLegacyDatasetReader>();
        services.AddScoped<LegacyDatasetMigrator>();
        return services;
    }
}
