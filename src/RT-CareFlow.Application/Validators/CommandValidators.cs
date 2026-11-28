using FluentValidation;
using RT_CareFlow.Application.Commands;

namespace RT_CareFlow.Application.Validators;

public class CreateSerieValidator : AbstractValidator<CreateSerieCommand>
{
    public CreateSerieValidator()
    {
        RuleFor(x => x.PacientId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
    }
}

public class UpdateSerieValidator : AbstractValidator<UpdateSerieCommand>
{
    public UpdateSerieValidator()
    {
        RuleFor(x => x.SerieId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
    }
}

public class CreateKurzValidator : AbstractValidator<CreateKurzCommand>
{
    public CreateKurzValidator()
    {
        RuleFor(x => x.SerieId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
        RuleFor(x => x.PocetFrakci).InclusiveBetween(1, 60).When(x => x.PocetFrakci.HasValue)
            .WithMessage("Počet frakcí musí být 1–60");
    }
}

public class UpdateKurzValidator : AbstractValidator<UpdateKurzCommand>
{
    public UpdateKurzValidator()
    {
        RuleFor(x => x.KurzId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(255);
        RuleFor(x => x.PocetFrakci).InclusiveBetween(1, 60).When(x => x.PocetFrakci.HasValue)
            .WithMessage("Počet frakcí musí být 1–60");
    }
}

public class CreatePacientValidator : AbstractValidator<CreatePacientCommand>
{
    public CreatePacientValidator()
    {
        RuleFor(x => x.RodneCislo).NotEmpty().Length(10).Matches(@"^\d{10}$").WithMessage("RodneCislo must be 10 digits");
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
    }
}
