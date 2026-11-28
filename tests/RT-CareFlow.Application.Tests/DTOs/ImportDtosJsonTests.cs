using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Tests.DTOs;

/// <summary>
/// Pins the JSON of the import DTOs. Their closed sets of values are enums in the code, but clients and the
/// database know them as the strings below, so a renamed enum member is a breaking change.
/// </summary>
[TestFixture]
public class ImportDtosJsonTests
{
    /// <summary>
    /// The serializer settings of the API: camelCase, enums as strings, nulls left out.
    /// Indented only to keep the expected documents below readable.
    /// </summary>
    private static readonly JsonSerializerOptions s_apiJson = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        WriteIndented = true,
    };

    private static readonly DateTime s_received = new(2026, 11, 27, 7, 45, 0, DateTimeKind.Utc);

    [Test]
    public void ImportStav_Names_AreTheValuesOfTheContractAndTheDatabase()
    {
        Enum.GetNames<ImportStav>().Should().Equal("Prijato", "Zpracovano", "Duplicita", "Zamitnuto", "Chyba");
    }

    [Test]
    public void ImportDavkaStav_Names_AreTheValuesOfTheContractAndTheDatabase()
    {
        Enum.GetNames<ImportDavkaStav>().Should().Equal("Prijato", "CastecneChyba", "Chyba");
    }

    [Test]
    public void ImportDavkaTyp_Names_AreTheValuesOfTheContractAndTheDatabase()
    {
        Enum.GetNames<ImportDavkaTyp>().Should().Equal("API", "CSV");
    }

    [Test]
    public void ImportPrijemVysledek_Names_AreTheValuesOfTheContract()
    {
        Enum.GetNames<ImportPrijemVysledek>().Should().Equal("Prijato", "Aktualizovano", "Ignorovano", "Chyba");
    }

    [Test]
    public void ImportZpracovaniStav_Names_AreTheStatesOfAnImportRowAndNotFound()
    {
        Enum.GetNames<ImportZpracovaniStav>().Should().Equal([.. Enum.GetNames<ImportStav>(), "NotFound"]);
    }

    [Test]
    public void PlanStatisticsTyp_Names_AreTheAcceptedQueryValues()
    {
        Enum.GetNames<PlanStatisticsTyp>().Should().Equal("Fyzici", "Lekari");
    }

    [Test]
    public void ImportZaznamDto_ProcessedRow_IsWrittenWithTheStateAsString()
    {
        var row = new ImportZaznamDto(
            12, "ARIA", "request-42", 7, "9001011234", "Novák", "Jan", "C2.1", new DateOnly(2026, 11, 30),
            ImportStav.Zpracovano, "Založen nový pacient a série C2 (kurz C2.1).", s_received, s_received.AddHours(1), "operator",
            512, 38382, PacientExistuje: true, SerieExistuje: false, KurzExistuje: false);

        string json = Serialize(row);

        json.Should().Be(Document(
            """
            {
              "importZaznamID": 12,
              "zdroj": "ARIA",
              "davkaID": "request-42",
              "importDavkaID": 7,
              "rodneCislo": "9001011234",
              "lastName": "Novák",
              "firstName": "Jan",
              "courseId": "C2.1",
              "ctSimDatum": "2026-11-30",
              "stav": "Zpracovano",
              "vysledek": "Založen nový pacient a série C2 (kurz C2.1).",
              "prijatoDatumCas": "2026-11-27T07:45:00Z",
              "zpracovanoDatumCas": "2026-11-27T08:45:00Z",
              "zpracovalKym": "operator",
              "pacientID": 512,
              "serieID": 38382,
              "pacientExistuje": true,
              "serieExistuje": false,
              "kurzExistuje": false
            }
            """));
    }

    [Test]
    public void ImportZaznamDto_WaitingRow_IsWrittenWithoutTheMembersThatHaveNoValue()
    {
        var row = new ImportZaznamDto(
            12, "ARIA", "request-42", null, "9001011234", "Novák", "Jan", "C2.1", null,
            ImportStav.Prijato, null, s_received, null, null, null, null, PacientExistuje: false, SerieExistuje: false, KurzExistuje: false);

        string json = Serialize(row);

        json.Should().Be(Document(
            """
            {
              "importZaznamID": 12,
              "zdroj": "ARIA",
              "davkaID": "request-42",
              "rodneCislo": "9001011234",
              "lastName": "Novák",
              "firstName": "Jan",
              "courseId": "C2.1",
              "stav": "Prijato",
              "prijatoDatumCas": "2026-11-27T07:45:00Z",
              "pacientExistuje": false,
              "serieExistuje": false,
              "kurzExistuje": false
            }
            """));
    }

    [Test]
    public void ImportDavkaDto_PartlyFailedCsvBatch_IsWrittenWithTheChannelAndTheOutcomeAsStrings()
    {
        var batch = new ImportDavkaDto(
            7, "CSV", ImportDavkaTyp.CSV, "pacienti-2026-11-28.csv", s_received, ImportDavkaStav.CastecneChyba,
            PocetZaznamu: 3, PocetNovych: 1, PocetAktualizovanych: 1, PocetIgnorovanych: 0, PocetChyb: 1,
            "1 z 3 záznamů obsahuje chybu", "Ponechán ve vstupní složce kvůli chybám", PocetCekajicich: 2);

        string json = Serialize(batch);

        json.Should().Be(Document(
            """
            {
              "importDavkaID": 7,
              "zdroj": "CSV",
              "typ": "CSV",
              "davkaID": "pacienti-2026-11-28.csv",
              "prijatoDatumCas": "2026-11-27T07:45:00Z",
              "stav": "CastecneChyba",
              "pocetZaznamu": 3,
              "pocetNovych": 1,
              "pocetAktualizovanych": 1,
              "pocetIgnorovanych": 0,
              "pocetChyb": 1,
              "chyba": "1 z 3 záznamů obsahuje chybu",
              "souborAkce": "Ponechán ve vstupní složce kvůli chybám",
              "pocetCekajicich": 2
            }
            """));
    }

    [Test]
    public void ImportDavkaDto_ReceivedApiBatch_IsWrittenWithTheChannelAndTheOutcomeAsStrings()
    {
        var batch = new ImportDavkaDto(
            8, "ARIA", ImportDavkaTyp.API, "request-42", s_received, ImportDavkaStav.Prijato,
            PocetZaznamu: 1, PocetNovych: 1, PocetAktualizovanych: 0, PocetIgnorovanych: 0, PocetChyb: 0,
            Chyba: null, SouborAkce: null, PocetCekajicich: 1);

        string json = Serialize(batch);

        json.Should().Be(Document(
            """
            {
              "importDavkaID": 8,
              "zdroj": "ARIA",
              "typ": "API",
              "davkaID": "request-42",
              "prijatoDatumCas": "2026-11-27T07:45:00Z",
              "stav": "Prijato",
              "pocetZaznamu": 1,
              "pocetNovych": 1,
              "pocetAktualizovanych": 0,
              "pocetIgnorovanych": 0,
              "pocetChyb": 0,
              "pocetCekajicich": 1
            }
            """));
    }

    [Test]
    public void ImportPrijemDto_ReceiptWithEveryOutcome_IsWrittenWithTheOutcomesAsStrings()
    {
        var receipt = new ImportPrijemDto(
            7, "ARIA", "request-42", Prijato: 1, Aktualizovano: 1, Ignorovano: 1, Chybne: 1,
            [
                new ImportPrijemVysledekDto(12, "9001011234", "C2.1", ImportPrijemVysledek.Prijato, "Čeká na potvrzení obsluhou"),
                new ImportPrijemVysledekDto(13, "8552035678", "C1.1", ImportPrijemVysledek.Aktualizovano, null),
                new ImportPrijemVysledekDto(14, "7203154321", "C4.1", ImportPrijemVysledek.Ignorovano, null),
                new ImportPrijemVysledekDto(null, null, null, ImportPrijemVysledek.Chyba, "courseId je povinné"),
            ]);

        string json = Serialize(receipt);

        json.Should().Be(Document(
            """
            {
              "importDavkaID": 7,
              "zdroj": "ARIA",
              "davkaID": "request-42",
              "prijato": 1,
              "aktualizovano": 1,
              "ignorovano": 1,
              "chybne": 1,
              "polozky": [
                {
                  "importZaznamID": 12,
                  "rodneCislo": "9001011234",
                  "courseId": "C2.1",
                  "vysledek": "Prijato",
                  "zprava": "Čeká na potvrzení obsluhou"
                },
                {
                  "importZaznamID": 13,
                  "rodneCislo": "8552035678",
                  "courseId": "C1.1",
                  "vysledek": "Aktualizovano"
                },
                {
                  "importZaznamID": 14,
                  "rodneCislo": "7203154321",
                  "courseId": "C4.1",
                  "vysledek": "Ignorovano"
                },
                {
                  "vysledek": "Chyba",
                  "zprava": "courseId je povinné"
                }
              ]
            }
            """));
    }

    [Test]
    public void ImportZpracovaniVysledekDto_ProcessedRow_IsWrittenWithTheStateAsString()
    {
        var outcome = new ImportZpracovaniVysledekDto(12, ImportZpracovaniStav.Zpracovano, "Založen nový pacient a série C2 (kurz C2.1).", 512, 38382);

        string json = Serialize(outcome);

        json.Should().Be(Document(
            """
            {
              "importZaznamID": 12,
              "stav": "Zpracovano",
              "vysledek": "Založen nový pacient a série C2 (kurz C2.1).",
              "pacientID": 512,
              "serieID": 38382
            }
            """));
    }

    [Test]
    public void ImportZpracovaniVysledekDto_RowThatDoesNotExist_IsWrittenAsNotFound()
    {
        var outcome = new ImportZpracovaniVysledekDto(9999, ImportZpracovaniStav.NotFound, "Záznam neexistuje", null, null);

        string json = Serialize(outcome);

        json.Should().Be(Document(
            """
            {
              "importZaznamID": 9999,
              "stav": "NotFound",
              "vysledek": "Záznam neexistuje"
            }
            """));
    }

    private static string Serialize<T>(T value) => Document(JsonSerializer.Serialize(value, s_apiJson));

    /// <summary>Makes a JSON document independent of the line endings of the machine and of this file.</summary>
    private static string Document(string json) => json.ReplaceLineEndings("\n");
}
