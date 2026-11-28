-- Seed data: codebooks
-- Applied by DatabaseInitialiser on startup (idempotent)

IF NOT EXISTS (SELECT 1 FROM dbo.Urychlovac)
BEGIN
    INSERT INTO dbo.Urychlovac (Nazev, Aktivni, VytvorenoKym) VALUES
        ('Elekta Versa HD', 1, 'SYSTEM'),
        ('Varian TrueBeam', 1, 'SYSTEM'),
        ('Varian Clinac iX', 1, 'SYSTEM'),
        ('Siemens Artiste', 1, 'SYSTEM');
END
GO

DECLARE @LuMachines TABLE (Nazev NVARCHAR(100), ExternalID NVARCHAR(50));
INSERT INTO @LuMachines (Nazev, ExternalID) VALUES
    (N'LU1', N'TrueBeam_LU1'),
    (N'LU2', N'TrueBeam_LU2'),
    (N'LU3', N'TrueBeam_LU3'),
    (N'LU4', N'TrueBeam_LU4'),
    (N'LU5', N'TrueBeam_LU5');

UPDATE machine
SET ExternalID = known.ExternalID, ZmenenoKym = N'SYSTEM', ZmenenoDatumCas = SYSDATETIME()
FROM @LuMachines known
CROSS APPLY (
    SELECT TOP (1) UrychlovacID
    FROM dbo.Urychlovac
    WHERE Nazev = known.Nazev
    ORDER BY UrychlovacID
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

IF NOT EXISTS (SELECT 1 FROM dbo.Technika)
BEGIN
    INSERT INTO dbo.Technika (Nazev, PocetDnuPlanovani, Aktivni, VyzadujeOvereni, VytvorenoKym) VALUES
        ('3D-CRT',   3, 1, 0, 'SYSTEM'),
        ('IMRT',     5, 1, 1, 'SYSTEM'),
        ('VMAT',     5, 1, 1, 'SYSTEM'),
        ('SBRT',     7, 1, 1, 'SYSTEM'),
        ('SRS',     10, 1, 1, 'SYSTEM'),
        ('Elektron', 2, 1, 0, 'SYSTEM');
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Lokalita)
BEGIN
    INSERT INTO dbo.Lokalita (Nazev, Aktivni, VytvorenoKym) VALUES
        ('Prso',                1, 'SYSTEM'),
        ('Plíce',               1, 'SYSTEM'),
        ('Prostata',            1, 'SYSTEM'),
        ('Hlava a krk',         1, 'SYSTEM'),
        ('Mozek',               1, 'SYSTEM'),
        ('Páteř',               1, 'SYSTEM'),
        ('Břicho a pánev',      1, 'SYSTEM'),
        ('Kůže',                1, 'SYSTEM'),
        ('Lymfatické uzliny',   1, 'SYSTEM');
END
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

-- Link active linacs LU1–LU5 to their machine IDs in ARIA (e.g. LU3 → TrueBeam_LU3),
-- used to match machine load from the ARIA appointment feed. Only fills empty values.
UPDATE dbo.Urychlovac
SET ExternalID = 'TrueBeam_' + Nazev
WHERE Aktivni = 1 AND ExternalID IS NULL AND Nazev IN ('LU1', 'LU2', 'LU3', 'LU4', 'LU5');
GO

-- One administrator so that user accounts can be managed. Only created when there is no active administrator.
IF NOT EXISTS (SELECT 1 FROM dbo.Uzivatel WHERE Role = 'Admin' AND Aktivni = 1)
   AND NOT EXISTS (SELECT 1 FROM dbo.Uzivatel WHERE ExternalID = 'admin')
BEGIN
    INSERT INTO dbo.Uzivatel (Prijmeni, Jmeno, Role, ExternalID, Aktivni, VytvorenoKym)
    VALUES (N'Administrátor', N'Systém', 'Admin', 'admin', 1, 'SYSTEM');
END
GO
