using Microsoft.AspNetCore.Authentication.JwtBearer;
using RT_CareFlow.Api.Middleware;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using RT_CareFlow.Application;
using RT_CareFlow.Infrastructure;
using RT_CareFlow.Infrastructure.Fhir;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// --fhir flag: activate FHIR/SQLite mode with sensible defaults.
// Individual settings can still be overridden via environment variables (e.g. Fhir__BaseUrl, ConnectionStrings__Sqlite).
if (args.Contains("--fhir"))
{
    builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
    {
        ["Database:Provider"] = builder.Configuration["Database:Provider"] ?? "Sqlite",
        ["ConnectionStrings:Sqlite"] = builder.Configuration.GetConnectionString("Sqlite")
            ?? "Data Source=.local/rtcareflow-fhir.db",
        ["Fhir:Enabled"] = builder.Configuration["Fhir:Enabled"] ?? "true",
        ["Outbox:Enabled"] = builder.Configuration["Outbox:Enabled"] ?? "false",
    });
}

// Application + Infrastructure
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

// Controllers
builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
        o.JsonSerializerOptions.DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
    });

// JWT Authentication
var jwtSection = builder.Configuration.GetSection("Jwt");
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
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSection["Key"]!))
        };
    });

builder.Services.AddAuthorization();

// Swagger — two docs
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("internal", new OpenApiInfo { Title = "RT-CareFlow Internal API", Version = "v1" });
    c.SwaggerDoc("public", new OpenApiInfo { Title = "RT-CareFlow Public API", Version = "v1" });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization", Type = SecuritySchemeType.Http,
        Scheme = "Bearer", BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "JWT Bearer token for internal API"
    });
    c.AddSecurityDefinition("ApiKey", new OpenApiSecurityScheme
    {
        Name = "X-Api-Key", Type = SecuritySchemeType.ApiKey,
        In = ParameterLocation.Header,
        Description = "API key for public API"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
            Array.Empty<string>()
        }
    });
    c.DocInclusionPredicate((docName, api) =>
    {
        if (api.GroupName is null) return docName == "internal";
        return api.GroupName == docName;
    });
});

// CORS
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

var app = builder.Build();

// DB initialisation on startup
using (var scope = app.Services.CreateScope())
{
    var init = scope.ServiceProvider.GetRequiredService<IDatabaseInitialiser>();
    await init.InitialiseAsync();
}

var clinicalSync = app.Services.GetService<ClinicalSync>();
if (clinicalSync is not null)
    await clinicalSync.InitializeAsync();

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
if (clinicalSync is not null)
{
    app.Use(async (context, next) =>
    {
        var path = context.Request.Path;
        var appEndpoint = path.StartsWithSegments("/api/v1") && !path.StartsWithSegments("/api/v1/auth") &&
            !path.StartsWithSegments("/api/v1/codebooks");
        if (appEndpoint || path.StartsWithSegments("/public/v1"))
            await clinicalSync.RunRequestAsync(() => next(context), context.RequestAborted);
        else
            await next(context);
    });
}
app.MapControllers();

app.Run();
