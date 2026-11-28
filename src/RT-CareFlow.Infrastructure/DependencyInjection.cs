using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Services;

namespace RT_CareFlow.Infrastructure;

public static class DependencyInjection
{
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

        services.AddDbContext<AppDbContext>((sp, options) =>
        {
            options.UseSqlServer(config.GetConnectionString("DefaultConnection"),
                sql => sql.EnableRetryOnFailure(3));
            options.AddInterceptors(sp.GetRequiredService<AuditInterceptor>());
        });

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        return services;
    }
}
