using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using RT_CareFlow.Api.Middleware;
using RT_CareFlow.Api.OpenApi;
using RT_CareFlow.Application;
using RT_CareFlow.Infrastructure;
using RT_CareFlow.Infrastructure.LegacyMigration;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

IConfigurationSection jwtSection = builder.Configuration.GetSection("Jwt");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSection["Issuer"],
            ValidAudience = jwtSection["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSection["Key"]!)),
        };
    });

builder.Services.AddAuthorization();

// Two Swagger documents: the internal API for the frontend (JWT) and the public API for external systems (API key).
builder.Services.AddApiDocumentation();

builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

WebApplication app = builder.Build();

// Export mode: write the OpenAPI documents and exit. Neither the database nor the server is started.
if (app.Configuration[OpenApiExport.Option] is { Length: > 0 } exportFolder)
{
    foreach (string path in await OpenApiExport.WriteAsync(app.Services, exportFolder))
    {
        Console.WriteLine($"OpenAPI document written to {path}");
    }

    return;
}

// The database is prepared, and the legacy data taken over, before the first request is served.
// The seed runs last: it gives the treatment machines taken over from the old system their ARIA identifiers
// and creates only the machines that are still missing, so seeding first would duplicate them.
using (IServiceScope scope = app.Services.CreateScope())
{
    IDatabaseInitialiser init = scope.ServiceProvider.GetRequiredService<IDatabaseInitialiser>();
    await init.InitialiseSchemaAsync();
    await scope.ServiceProvider.GetRequiredService<ILegacyStartupMigration>().RunAsync();
    await init.SeedAsync();
}

app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseCors();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/internal/swagger.json", "Internal API v1");
        c.SwaggerEndpoint("/swagger/public/swagger.json", "Public API v1");
    });
}

app.UseMiddleware<ApiKeyMiddleware>();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
