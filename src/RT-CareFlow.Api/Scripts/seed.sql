-- Seed data: demo users for local development.
-- Codebooks, staff, patients, series and courses come from the legacy migration (see LegacyData/).
-- Applied by DatabaseInitialiser on startup (idempotent).

IF NOT EXISTS (SELECT 1 FROM dbo.Uzivatel WHERE ExternalID = 'lekar1')
BEGIN
    INSERT INTO dbo.Uzivatel (Prijmeni, Jmeno, Role, ExternalID, Aktivni, Email, VytvorenoKym) VALUES
        ('Novák',    'Jan',   'Lekar',  'lekar1',  1, 'jan.novak@nemocnice.cz',    'SYSTEM'),
        ('Horáková', 'Eva',   'Lekar',  'lekar2',  1, 'eva.horakova@nemocnice.cz', 'SYSTEM'),
        ('Procházka','Tomáš', 'Fyzik',  'fyzik1',  1, 'tomas.prochazka@nemocnice.cz', 'SYSTEM'),
        ('Marková',  'Petra', 'Fyzik',  'fyzik2',  1, 'petra.markova@nemocnice.cz', 'SYSTEM');
END
GO
