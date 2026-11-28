using FluentValidation;
using RT_CareFlow.Application.Commands;

namespace RT_CareFlow.Application.Validators;

/// <summary>Requires a patient and a name of at most 255 characters for a new series.</summary>
public class CreateSerieValidator : AbstractValidator<CreateSerieCommand>
{
    /// <summary>Initializes a new instance of the <see cref="CreateSerieValidator"/> class.</summary>
    public CreateSerieValidator()
    {
        RuleFor(x => x.PacientId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
    }
}

/// <summary>Requires the identifier and a name of at most 255 characters for a changed series.</summary>
public class UpdateSerieValidator : AbstractValidator<UpdateSerieCommand>
{
    /// <summary>Initializes a new instance of the <see cref="UpdateSerieValidator"/> class.</summary>
    public UpdateSerieValidator()
    {
        RuleFor(x => x.SerieId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
    }
}

/// <summary>Requires a series and a name of at most 255 characters for a new course.</summary>
public class CreateKurzValidator : AbstractValidator<CreateKurzCommand>
{
    /// <summary>Initializes a new instance of the <see cref="CreateKurzValidator"/> class.</summary>
    public CreateKurzValidator()
    {
        RuleFor(x => x.SerieId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
    }
}

/// <summary>Requires the identifier and a name of at most 255 characters for a changed course.</summary>
public class UpdateKurzValidator : AbstractValidator<UpdateKurzCommand>
{
    /// <summary>Initializes a new instance of the <see cref="UpdateKurzValidator"/> class.</summary>
    public UpdateKurzValidator()
    {
        RuleFor(x => x.KurzId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
    }
}

/// <summary>
/// Requires a birth number of exactly 10 digits and a surname and first name of at most 100 characters
/// for a new patient.
/// </summary>
public class CreatePacientValidator : AbstractValidator<CreatePacientCommand>
{
    /// <summary>Initializes a new instance of the <see cref="CreatePacientValidator"/> class.</summary>
    public CreatePacientValidator()
    {
        RuleFor(x => x.RodneCislo).NotEmpty().Length(10).Matches(@"^[0-9]{10}$").WithMessage("Rodné číslo musí mít 10 číslic.").WithName("Rodné číslo");
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100).WithName("Příjmení");
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100).WithName("Jméno");
    }
}

/// <summary>Checks a changed patient: an identifier and both names, each fitting its column.</summary>
public class UpdatePacientValidator : AbstractValidator<UpdatePacientCommand>
{
    /// <summary>Initializes a new instance of the <see cref="UpdatePacientValidator"/> class.</summary>
    public UpdatePacientValidator()
    {
        RuleFor(x => x.PacientId).GreaterThan(0);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100).WithName("Příjmení");
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100).WithName("Jméno");
    }
}
