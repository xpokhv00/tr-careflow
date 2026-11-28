using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.LegacyMigration;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Services;

namespace RT_CareFlow.Infrastructure;

/// <summary>Registers the infrastructure layer in the dependency injection container.</summary>
public static class DependencyInjection
{
    /// <summary>
    /// Adds the SQL Server database context with the audit interceptor, the implementations of the domain
    /// interfaces, the writer of the appointment feed, the patient edit locks, the background services
    /// (notification delivery and CSV import) and the legacy migration.
    /// </summary>
    /// <param name="services">The service collection to add to.</param>
    /// <param name="config">
    /// The application configuration. It provides the connection string <c>DefaultConnection</c> and the
    /// sections <c>Import:Csv</c>, <c>LegacyMigration</c> and <c>Smtp</c>.
    /// </param>
    /// <returns>The same service collection, so that calls can be chained.</returns>
    /// <example>
    /// <code>
    /// builder.Services.AddApplication();
    /// builder.Services.AddInfrastructure(builder.Configuration);
    /// </code>
    /// </example>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddHttpContextAccessor();

        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<IWorkflowNotificationService, WorkflowNotificationService>();
        services.AddScoped<IDatabaseInitialiser, DatabaseInitialiser>();
        services.AddScoped<ILuAppointmentBatchWriter, LuAppointmentBatchWriter>();
        services.AddScoped<AuditInterceptor>();
        services.AddScoped<PatientEditLocks>();
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddHostedService<OutboxDispatcherService>();

        services.Configure<CsvImportOptions>(config.GetSection(CsvImportOptions.Section));
        services.AddHostedService<CsvImportService>();

        services.Configure<LegacyMigrationOptions>(config.GetSection(LegacyMigrationOptions.SectionName));
        services.AddSingleton<ILegacyDatasetReader, AccessLegacyDatasetReader>();
        services.AddScoped<ILegacyStartupMigration, LegacyStartupMigration>();

        services.AddDbContext<AppDbContext>((sp, options) =>
        {
            options.UseSqlServer(
                config.GetConnectionString("DefaultConnection"),
                sql => sql.EnableRetryOnFailure(3));
            options.AddInterceptors(sp.GetRequiredService<AuditInterceptor>());
        });

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        return services;
    }
}
