using FluentValidation;
using RT_CareFlow.Application.Commands;

namespace RT_CareFlow.Application.Validators;

/// <summary>Limits shared by the codebook validators.</summary>
internal static class CodebookRules
{
    public const int NameMaxLength = 100;
    public const int MaxPlanningDays = 365;
    public const string NameLabel = "Název";
    public const string PlanningDaysLabel = "Počet dnů plánování";
}

/// <summary>Checks a new accelerator: it needs a name that fits the column.</summary>
public class CreateUrychlovacValidator : AbstractValidator<CreateUrychlovacCommand>
{
    /// <summary>Initializes a new instance of the <see cref="CreateUrychlovacValidator"/> class.</summary>
    public CreateUrychlovacValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(CodebookRules.NameMaxLength).WithName(CodebookRules.NameLabel);
    }
}

/// <summary>Checks a changed accelerator: it needs an identifier and a name that fits the column.</summary>
public class UpdateUrychlovacValidator : AbstractValidator<UpdateUrychlovacCommand>
{
    /// <summary>Initializes a new instance of the <see cref="UpdateUrychlovacValidator"/> class.</summary>
    public UpdateUrychlovacValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(CodebookRules.NameMaxLength).WithName(CodebookRules.NameLabel);
    }
}

/// <summary>Checks a new technique: a name that fits the column and a sensible number of planning days.</summary>
public class CreateTechnikaValidator : AbstractValidator<CreateTechnikaCommand>
{
    /// <summary>Initializes a new instance of the <see cref="CreateTechnikaValidator"/> class.</summary>
    public CreateTechnikaValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(CodebookRules.NameMaxLength).WithName(CodebookRules.NameLabel);
        RuleFor(x => x.PlanningDays).InclusiveBetween(0, CodebookRules.MaxPlanningDays).WithName(CodebookRules.PlanningDaysLabel);
    }
}

/// <summary>Checks a changed technique: an identifier, a name that fits the column and a sensible number of planning days.</summary>
public class UpdateTechnikaValidator : AbstractValidator<UpdateTechnikaCommand>
{
    /// <summary>Initializes a new instance of the <see cref="UpdateTechnikaValidator"/> class.</summary>
    public UpdateTechnikaValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(CodebookRules.NameMaxLength).WithName(CodebookRules.NameLabel);
        RuleFor(x => x.PlanningDays).InclusiveBetween(0, CodebookRules.MaxPlanningDays).WithName(CodebookRules.PlanningDaysLabel);
    }
}

/// <summary>Checks a new location: it needs a name that fits the column.</summary>
public class CreateLokalitaValidator : AbstractValidator<CreateLokalitaCommand>
{
    /// <summary>Initializes a new instance of the <see cref="CreateLokalitaValidator"/> class.</summary>
    public CreateLokalitaValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(CodebookRules.NameMaxLength).WithName(CodebookRules.NameLabel);
    }
}

/// <summary>Checks a changed location: it needs an identifier and a name that fits the column.</summary>
public class UpdateLokalitaValidator : AbstractValidator<UpdateLokalitaCommand>
{
    /// <summary>Initializes a new instance of the <see cref="UpdateLokalitaValidator"/> class.</summary>
    public UpdateLokalitaValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(CodebookRules.NameMaxLength).WithName(CodebookRules.NameLabel);
    }
}
