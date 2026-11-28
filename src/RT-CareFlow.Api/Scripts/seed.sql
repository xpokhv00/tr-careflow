-- Seed data: the ARIA identifiers of the treatment machines LU1-LU5 and demo users for local development.
-- Codebooks, staff, patients, series and courses come from the legacy migration (see LegacyData/).
-- Applied by DatabaseInitialiser on startup, after the legacy migration (idempotent).

-- The appointment feed names the machines by their ARIA identifier. A machine taken over from the old
-- system gets its identifier here; a machine that does not exist at all is created.
DECLARE @LuMachines TABLE (Nazev NVARCHAR(100), ExternalID NVARCHAR(50));
INSERT INTO @LuMachines (Nazev, ExternalID) VALUES
    (N'LU1', N'TrueBeam_LU1'),
    (N'LU2', N'TrueBeam_LU2'),
    (N'LU3', N'TrueBeam_LU3'),
    (N'LU4', N'TrueBeam_LU4'),
    (N'LU5', N'TrueBeam_LU5');

-- The old system has more machines of the same name (a retired one and its successor): the active one wins.
UPDATE machine
SET ExternalID = known.ExternalID, ZmenenoKym = N'SYSTEM', ZmenenoDatumCas = SYSDATETIME()
FROM @LuMachines known
CROSS APPLY (
    SELECT TOP (1) UrychlovacID
    FROM dbo.Urychlovac
    WHERE Nazev = known.Nazev
    ORDER BY Aktivni DESC, UrychlovacID
) candidate
JOIN dbo.Urychlovac machine ON machine.UrychlovacID = candidate.UrychlovacID
WHERE (machine.ExternalID IS NULL OR machine.ExternalID = N'')
  AND NOT EXISTS (SELECT 1 FROM dbo.Urychlovac WHERE ExternalID = known.ExternalID);

INSERT INTO dbo.Urychlovac (Nazev, ExternalID, Aktivni, VytvorenoKym)
SELECT known.Nazev, known.ExternalID, 1, N'SYSTEM'
FROM @LuMachines known
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.Urychlovac WHERE Nazev = known.Nazev OR ExternalID = known.ExternalID
);
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Uzivatel WHERE ExternalID = 'lekar1')
BEGIN
    INSERT INTO dbo.Uzivatel (Prijmeni, Jmeno, Role, ExternalID, Aktivni, Email, VytvorenoKym) VALUES
        ('Novák',    'Jan',   'Lekar',  'lekar1',  1, 'jan.novak@nemocnice.cz',    'SYSTEM'),
        ('Horáková', 'Eva',   'Lekar',  'lekar2',  1, 'eva.horakova@nemocnice.cz', 'SYSTEM'),
        ('Procházka','Tomáš', 'Fyzik',  'fyzik1',  1, 'tomas.prochazka@nemocnice.cz', 'SYSTEM'),
        ('Marková',  'Petra', 'Fyzik',  'fyzik2',  1, 'petra.markova@nemocnice.cz', 'SYSTEM');
END
GO
