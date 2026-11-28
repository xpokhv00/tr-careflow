using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Fhir;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Services;

namespace RT_CareFlow.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        var provider = config["Database:Provider"] ?? "SqlServer";
        var useSqlite = provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase);
        if (!useSqlite && !provider.Equals("SqlServer", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException($"Unsupported database provider '{provider}'.");

        string? sqliteConnectionString = null;
        if (useSqlite)
        {
            var configured = config.GetConnectionString("Sqlite");
            if (string.IsNullOrWhiteSpace(configured))
                throw new InvalidOperationException("ConnectionStrings:Sqlite is required for the SQLite provider.");

            sqliteConnectionString = new SqliteConnectionStringBuilder(configured) { ForeignKeys = true }.ToString();
            services.AddScoped<IDatabaseInitialiser, SqliteDatabaseInitialiser>();
        }
        else
        {
            services.AddScoped<IDatabaseInitialiser, DatabaseInitialiser>();
        }

        var fhir = config.GetSection("Fhir").Get<FhirOptions>() ?? new FhirOptions();
        if (fhir.Enabled)
        {
            if (!useSqlite)
                throw new InvalidOperationException("FHIR mode requires Database:Provider=Sqlite.");
            services.AddHttpClient(nameof(FhirClient), http => http.Timeout = TimeSpan.FromMinutes(2));
            services.AddSingleton(sp => new FhirClient(sp.GetRequiredService<IHttpClientFactory>().CreateClient(nameof(FhirClient)), fhir));
            services.AddSingleton(new ClinicalResourceCodec(fhir.Dataset));
            services.AddSingleton(sp => new ClinicalSync(sp.GetRequiredService<FhirClient>(),
                sp.GetRequiredService<ClinicalResourceCodec>(), sqliteConnectionString!));
        }

        services.AddHttpContextAccessor();

        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<IWorkflowNotificationService, WorkflowNotificationService>();
        services.AddScoped<ILuAppointmentBatchWriter, LuAppointmentBatchWriter>();
        services.AddScoped<AuditInterceptor>();
        services.AddScoped<PatientEditLocks>();
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        if (config.GetValue("Outbox:Enabled", true))
            services.AddHostedService<OutboxDispatcherService>();

        services.Configure<CsvImportOptions>(config.GetSection(CsvImportOptions.Section));
        services.AddHostedService<CsvImportService>();

        services.AddDbContext<AppDbContext>((sp, options) =>
        {
            if (useSqlite)
            {
                var connection = new SqliteConnection(sqliteConnectionString);
                // EF translates case-insensitive patient and series searches to SQL lower().
                connection.CreateFunction<string?, string?>("lower", value => value?.ToLowerInvariant(),
                    isDeterministic: true);
                options.UseSqlite(connection, contextOwnsConnection: true);
            }
            else
            {
                options.UseSqlServer(config.GetConnectionString("DefaultConnection"),
                    sql => sql.EnableRetryOnFailure(3));
            }
            options.AddInterceptors(sp.GetRequiredService<AuditInterceptor>());
        });

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        return services;
    }
}
