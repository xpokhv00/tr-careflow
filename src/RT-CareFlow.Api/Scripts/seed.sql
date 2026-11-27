-- Seed data: codebooks
-- Applied by DatabaseInitialiser on startup (idempotent)

IF NOT EXISTS (SELECT 1 FROM dbo.Urychlovac WHERE Nazev = 'Elekta Versa HD')
BEGIN
    INSERT INTO dbo.Urychlovac (Nazev, Aktivni, VytvorenoKym) VALUES
        ('Elekta Versa HD', 1, 'SYSTEM'),
        ('Varian TrueBeam', 1, 'SYSTEM'),
        ('Varian Clinac iX', 1, 'SYSTEM'),
        ('Siemens Artiste', 1, 'SYSTEM');
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Technika WHERE Nazev = '3D-CRT')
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

IF NOT EXISTS (SELECT 1 FROM dbo.Lokalita WHERE Nazev = 'Prso')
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
