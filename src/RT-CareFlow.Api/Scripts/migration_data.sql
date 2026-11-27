-- =============================================================================
-- RT-CareFlow: One-time historical data migration from MS Access export
-- =============================================================================
-- Run ONCE against an empty RTCareFlow database (after schema.sql + seed.sql).
-- Idempotent: wrapped in IF NOT EXISTS check on sentinel patient PacientID=38382.
-- How to run:
--   docker exec -i rtcareflow-mssql /opt/mssql-tools/bin/sqlcmd \
--     -S 127.0.0.1 -U sa -P 'RTCareFlow_Pass1!' -d RTCareFlow \
--     -i /dev/stdin < src/RT-CareFlow.Api/Scripts/migration_data.sql
-- =============================================================================

IF EXISTS (SELECT 1 FROM dbo.Pacient WHERE PacientID = 38382)
BEGIN
    PRINT 'Migration already applied. Skipping.';
    RETURN;
END

PRINT 'Applying RT-CareFlow historical data migration...';
BEGIN TRANSACTION;
BEGIN TRY

-- =====================================================================
-- STEP 1: Clear seed placeholder codebook data (safe — no Serie/Kurz yet)
-- =====================================================================
DELETE FROM dbo.Urychlovac;
DELETE FROM dbo.Technika;
DELETE FROM dbo.Lokalita;

-- =====================================================================
-- STEP 2: Urychlovac (particle accelerators) — original IDs from old system
-- =====================================================================
SET IDENTITY_INSERT dbo.Urychlovac ON;
INSERT INTO dbo.Urychlovac (UrychlovacID, Nazev, Poznamka, Aktivni, VytvorenoKym, VytvorenoDatumCas) VALUES
    (3,  N'LU1',       N'TrueBeam',                                      1, 'SYSTEM', '2013-03-15'),
    (4,  N'LU2',       N'Varian Clinac 2100CD',                          0, 'SYSTEM', '2013-03-15'),
    (5,  N'LU3',       N'TrueBeam',                                      1, 'SYSTEM', '2013-03-15'),
    (6,  N'LU4',       N'TrueBeam',                                      1, 'SYSTEM', '2013-03-15'),
    (7,  N'LU7',       N'Elekta Synergy',                                0, 'SYSTEM', '2013-03-15'),
    (8,  N'LU6',       N'Elekta Synergy S',                              0, 'SYSTEM', '2013-03-15'),
    (9,  N'VariSource', N'Brachyterapeutický afterloadingový ozařovač',   0, 'SYSTEM', '2014-03-21'),
    (10, N'LU5',       N'TrueBeam',                                      1, 'SYSTEM', '2016-03-24'),
    (11, N'LU2',       N'TrueBeam',                                      1, 'SYSTEM', '2018-02-02'),
    (12, N'Flexitron', NULL,                                             1, 'SYSTEM', '2018-03-16');
SET IDENTITY_INSERT dbo.Urychlovac OFF;

-- =====================================================================
-- STEP 3: Technika — original IDs from old system
-- =====================================================================
SET IDENTITY_INSERT dbo.Technika ON;
INSERT INTO dbo.Technika (TechnikaID, Nazev, Poznamka, PocetDnuPlanovani, Aktivni, VyzadujeOvereni, VytvorenoKym, VytvorenoDatumCas) VALUES
    (1,  N'3DCRT', N'3-D conformal radiation therapy',       3, 1, 0, 'SYSTEM', '2013-03-15'),
    (2,  N'IMRT',  N'Intensity-modulated radiation therapy', 5, 1, 1, 'SYSTEM', '2013-03-15'),
    (3,  N'RA',    N'RapidArc',                              5, 1, 1, 'SYSTEM', '2013-03-15'),
    (6,  N'SBRT',  N'Stereotactic body radiation therapy',   5, 1, 1, 'SYSTEM', '2013-08-29'),
    (8,  N'SRT',   N'Stereotactic radiation therapy',        0, 1, 1, 'SYSTEM', '2013-08-30'),
    (9,  N'SRS',   N'Stereotactic radiosurgery',             0, 1, 1, 'SYSTEM', '2013-08-30'),
    (12, N'TBI',   N'Total body irradiation',                0, 1, 0, 'SYSTEM', '2014-03-13'),
    (13, N'BRT',   N'Brachyradiotherapy',                    0, 1, 0, 'SYSTEM', '2014-03-13'),
    (14, N'TSEI',  N'Total skin electron irradiation',       0, 1, 0, 'SYSTEM', '2014-03-13');
SET IDENTITY_INSERT dbo.Technika OFF;

-- =====================================================================
-- STEP 4: Lokalita — original IDs from old system (80–101)
-- =====================================================================
SET IDENTITY_INSERT dbo.Lokalita ON;
INSERT INTO dbo.Lokalita (LokalitaID, Nazev, Poznamka, Aktivni, VytvorenoKym, VytvorenoDatumCas) VALUES
    (80,  N'hlava - mozek',                NULL,                            1, 'SYSTEM', '2014-03-31'),
    (81,  N'hlava - WBRT+MTS',             NULL,                            1, 'SYSTEM', '2014-03-31'),
    (82,  N'hlava - jiné',                 NULL,                            1, 'SYSTEM', '2014-03-31'),
    (83,  N'head&neck',                    N'krk IMRT',                     1, 'SYSTEM', '2014-03-31'),
    (84,  N'krk - jiné',                   N'paliativní 3DCRT apod.',       1, 'SYSTEM', '2014-03-31'),
    (85,  N'mantel',                       N'Hodgkinův lymfom',             1, 'SYSTEM', '2014-03-31'),
    (86,  N'mamma',                        N'příp. hrudní stěna',           1, 'SYSTEM', '2014-03-31'),
    (87,  N'mamma+LU',                     N'příp. hrudní stěna+LU',        1, 'SYSTEM', '2014-03-31'),
    (88,  N'hrudník - plíce',              NULL,                            1, 'SYSTEM', '2014-03-31'),
    (89,  N'hrudník - mediastinum',        NULL,                            1, 'SYSTEM', '2014-03-31'),
    (90,  N'hrudník - jiné',               NULL,                            1, 'SYSTEM', '2014-03-31'),
    (91,  N'břicho - játra',               NULL,                            1, 'SYSTEM', '2014-03-31'),
    (92,  N'břicho - žaludek',             NULL,                            1, 'SYSTEM', '2014-03-31'),
    (93,  N'břicho - jiné',                NULL,                            1, 'SYSTEM', '2014-03-31'),
    (94,  N'retroperitoneum',              NULL,                            1, 'SYSTEM', '2014-03-31'),
    (95,  N'pánev - GYN',                  NULL,                            1, 'SYSTEM', '2014-03-31'),
    (96,  N'pánev - GYN+paraaortální LU',  NULL,                            1, 'SYSTEM', '2014-03-31'),
    (97,  N'pánev - prostata',             NULL,                            1, 'SYSTEM', '2014-03-31'),
    (98,  N'pánev - rektum',               NULL,                            1, 'SYSTEM', '2014-03-31'),
    (99,  N'pánev - jiné',                 NULL,                            1, 'SYSTEM', '2014-03-31'),
    (100, N'CSI',                          NULL,                            1, 'SYSTEM', '2014-03-31'),
    (101, N'jiné',                         NULL,                            1, 'SYSTEM', '2014-03-31');
SET IDENTITY_INSERT dbo.Lokalita OFF;

-- =====================================================================
-- STEP 5: Uzivatel — from old Fyzik (IDs +1000) and Lekar (IDs +2000)
--   Fyzik.FyzikID X → Uzivatel.UzivatelID = 1000+X, Role='Fyzik'
--   Lekar.LekarID X → Uzivatel.UzivatelID = 2000+X, Role='Lekar'
-- =====================================================================
SET IDENTITY_INSERT dbo.Uzivatel ON;

INSERT INTO dbo.Uzivatel (UzivatelID, Prijmeni, Jmeno, Role, Aktivni, VytvorenoKym, VytvorenoDatumCas) VALUES
    (1001, N'D-anonym', N'David',     'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1002, N'K-anonym', N'Pavel',     'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1003, N'H-anonym', N'Beata',     'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1004, N'B-anonym', N'Radka',     'Fyzik', 0, 'SYSTEM', '2013-03-15'),
    (1005, N'G-anonym', N'Jan',       'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1006, N'M-anonym', N'Lucie',     'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1007, N'O-anonym', N'Anna',      'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1008, N'P-anonym', N'Kateřina',  'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1009, N'P-anonym', N'Tomáš',     'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1010, N'Š-anonym', N'Ondřej',    'Fyzik', 0, 'SYSTEM', '2013-03-15'),
    (1012, N'T-anonym', N'Hana',      'Fyzik', 0, 'SYSTEM', '2013-03-15'),
    (1013, N'V-anonym', N'Miroslav',  'Fyzik', 1, 'SYSTEM', '2013-03-15'),
    (1015, N'Š-anonym', N'Jiří',      'Fyzik', 0, 'SYSTEM', '2014-03-03'),
    (1016, N'S-anonym', N'Jaroslava', 'Fyzik', 1, 'SYSTEM', '2014-12-02'),
    (1017, N'S-anonym', N'Jarka',     'Fyzik', 0, 'SYSTEM', '2014-12-03'),
    (1018, N'D-anonym', N'Petr',      'Fyzik', 1, 'SYSTEM', '2015-02-06'),
    (1019, N'P-anonym', N'Martin',    'Fyzik', 0, 'SYSTEM', '2015-07-20'),
    (1020, N'D-anonym', N'Jana',      'Fyzik', 0, 'SYSTEM', '2015-12-07'),
    (1021, N'Š-anonym', N'Hana',      'Fyzik', 1, 'SYSTEM', '2016-11-21'),
    (1022, N'O-anonym', N'Lucie',     'Fyzik', 0, 'SYSTEM', '2017-01-30'),
    (1023, N'B-anonym', N'Vít',       'Fyzik', 0, 'SYSTEM', '2017-02-07'),
    (1024, N'J-anonym', N'Veronika',  'Fyzik', 0, 'SYSTEM', '2020-06-30'),
    (1025, N'Zrušeno',  N'',          'Fyzik', 1, 'SYSTEM', '2020-11-06'),
    (1026, N'J-anonym', N'Jaroslava', 'Fyzik', 0, 'SYSTEM', '2021-08-16'),
    (1027, N'B-anonym', N'Michal',    'Fyzik', 0, 'SYSTEM', '2023-10-23'),
    (1028, N'K-anonym', N'Šárka',     'Fyzik', 0, 'SYSTEM', '2025-09-09'),
    (1029, N'G-anonym', N'Pavla',     'Fyzik', 1, 'SYSTEM', '2026-04-01'),
    (1030, N'B-anonym', N'Lucie',     'Fyzik', 0, 'SYSTEM', '2026-07-03'),
    (1031, N'A-anonym', N'Markéta',   'Fyzik', 1, 'SYSTEM', '2026-09-11');

INSERT INTO dbo.Uzivatel (UzivatelID, Prijmeni, Jmeno, Role, Aktivni, VytvorenoKym, VytvorenoDatumCas) VALUES
    (2001, N'B-anonym',  N'Lukáš',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2002, N'F-anonym',  N'Jana',      'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2003, N'K-anonym',  N'Jiří',      'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2004, N'K-anonym',  N'Libor',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2005, N'K-anonym',  N'Tomáš',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2006, N'S-anonym',  N'Marek',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2007, N'N-anonym',  N'Tomáš',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2008, N'N-anonym',  N'Pavla',     'Lekar', 0, 'SYSTEM', '2013-03-15'),
    (2009, N'H-anonym',  N'Petra',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2010, N'K-anonym',  N'Pavel',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2011, N'S-anonym',  N'Štěpánka',  'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2012, N'P-anonym',  N'Petr',      'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2013, N'Č-anonym',  N'Renata',    'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2014, N'B-anonym',  N'Petr',      'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2015, N'P-anonym',  N'Denis',     'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2016, N'K-anonym',  N'Aleš',      'Lekar', 1, 'SYSTEM', '2013-03-15'),
    (2017, N'D-anonym',  N'Hana',      'Lekar', 1, 'SYSTEM', '2013-09-06'),
    (2018, N'M-anonym',  N'Hana',      'Lekar', 0, 'SYSTEM', '2013-09-06'),
    (2019, N'M-anonym',  N'Jana',      'Lekar', 1, 'SYSTEM', '2013-09-06'),
    (2020, N'D-anonym',  N'Radana',    'Lekar', 1, 'SYSTEM', '2013-09-06'),
    (2021, N'Č-anonym',  N'Irena',     'Lekar', 1, 'SYSTEM', '2013-09-17'),
    (2027, N'S-anonym',  N'Michaela',  'Lekar', 0, 'SYSTEM', '2014-03-21'),
    (2028, N'H-anonym',  N'Ludmila',   'Lekar', 1, 'SYSTEM', '2014-03-21'),
    (2029, N'Š-anonym',  N'Pavel',     'Lekar', 1, 'SYSTEM', '2014-07-30'),
    (2030, N'R-anonym',  N'Olga',      'Lekar', 0, 'SYSTEM', '2014-07-30'),
    (2031, N'Č-anonym',  N'Petr',      'Lekar', 1, 'SYSTEM', '2014-09-19'),
    (2032, N'R-anonym',  N'Vladimír',  'Lekar', 1, 'SYSTEM', '2014-10-03'),
    (2033, N'D-anonym',  N'Eva',       'Lekar', 1, 'SYSTEM', '2015-01-22'),
    (2034, N'G-anonym',  N'Jana',      'Lekar', 1, 'SYSTEM', '2015-03-18'),
    (2035, N'H-anonym',  N'Lucie',     'Lekar', 1, 'SYSTEM', '2015-11-18'),
    (2036, N'S-anonym',  N'Blažena',   'Lekar', 1, 'SYSTEM', '2016-03-01'),
    (2037, N'S-anonym',  N'Miroslava', 'Lekar', 1, 'SYSTEM', '2016-11-09'),
    (2038, N'Č-anonym',  N'Diana',     'Lekar', 1, 'SYSTEM', '2019-03-27'),
    (2039, N'P-anonym',  N'Pavlína',   'Lekar', 1, 'SYSTEM', '2022-03-03'),
    (2040, N'K-anonym',  N'Vlasta',    'Lekar', 1, 'SYSTEM', '2023-05-30'),
    (2041, N'N-anonym',  N'Helena',    'Lekar', 1, 'SYSTEM', '2023-06-14'),
    (2042, N'F-anonym',  N'Igor',      'Lekar', 1, 'SYSTEM', '2023-10-10'),
    (2043, N'M-anonym',  N'Mária',     'Lekar', 1, 'SYSTEM', '2024-11-21'),
    (2044, N'F-anonym',  N'Dominik',   'Lekar', 1, 'SYSTEM', '2025-01-06'),
    (2045, N'V-anonym',  N'Jakub',     'Lekar', 1, 'SYSTEM', '2025-01-06'),
    (2046, N'P-anonym',  N'Minh Duc',  'Lekar', 1, 'SYSTEM', '2025-07-07');

SET IDENTITY_INSERT dbo.Uzivatel OFF;

-- =====================================================================
-- STEP 6: Pacient — VytvorenoKym='SYSTEM' added (was missing in export)
-- =====================================================================
SET IDENTITY_INSERT dbo.Pacient ON;
INSERT INTO dbo.Pacient (PacientID, RodneCislo, Prijmeni, Jmeno, VytvorenoKym, VytvorenoDatumCas) VALUES
    (38382, '1301112203', N'Kowalski',    N'Zdeněk',    'SYSTEM', SYSDATETIME()),
    (38383, '3709193447', N'Khalil',      N'Zdeněk',    'SYSTEM', SYSDATETIME()),
    (38384, '7507191094', N'Phan',        N'Jana',      'SYSTEM', SYSDATETIME()),
    (38385, '7304092973', N'White',       N'Ivo',       'SYSTEM', SYSDATETIME()),
    (38386, '9708152204', N'Demir',       N'Bohumil',   'SYSTEM', SYSDATETIME()),
    (38387, '2703018459', N'Molnár',      N'Ludmila',   'SYSTEM', SYSDATETIME()),
    (38388, '1311113942', N'Kravchenko',  N'Drahomíra', 'SYSTEM', SYSDATETIME()),
    (38389, '6702277077', N'Popov',       N'Jiřina',    'SYSTEM', SYSDATETIME()),
    (38390, '7102113913', N'Wagner',      N'Helena',    'SYSTEM', SYSDATETIME()),
    (38391, '5605187323', N'Wiśniewski',  N'Hanna',     'SYSTEM', SYSDATETIME()),
    (38392, '4201268330', N'Batbayar',    N'Vanesa',    'SYSTEM', SYSDATETIME()),
    (38393, '1407175327', N'Çelik',       N'Ladislava', 'SYSTEM', SYSDATETIME()),
    (38394, '8411194567', N'Nagy',        N'Josef',     'SYSTEM', SYSDATETIME()),
    (38395, '6709050551', N'Wardak',      N'Jaroslava', 'SYSTEM', SYSDATETIME()),
    (38396, '3108115457', N'Stan',        N'Eva',       'SYSTEM', SYSDATETIME()),
    (38397, '9107268048', N'Zieliński',   N'Jaromír',   'SYSTEM', SYSDATETIME()),
    (38398, '2510151509', N'Šimko',       N'Martin',    'SYSTEM', SYSDATETIME()),
    (38399, '1712276107', N'Tran',        N'Hana',      'SYSTEM', SYSDATETIME()),
    (38400, '0703070666', N'Çelik',       N'Kateřina',  'SYSTEM', SYSDATETIME()),
    (38401, '3012210371', N'Sokolov',     N'Dagmar',    'SYSTEM', SYSDATETIME()),
    (38402, '6004194703', N'Çelik',       N'Daniela',   'SYSTEM', SYSDATETIME()),
    (38403, '3302034168', N'Bui',         N'Vanessa',   'SYSTEM', SYSDATETIME()),
    (38404, '6705273043', N'Dumitru',     N'Drahomíra', 'SYSTEM', SYSDATETIME()),
    (38405, '6404240455', N'Horváth',     N'Marek',     'SYSTEM', SYSDATETIME()),
    (38406, '9909268002', N'Shevchenko',  N'Petr',      'SYSTEM', SYSDATETIME()),
    (38407, '8906121258', N'Melnyk',      N'Eva',       'SYSTEM', SYSDATETIME()),
    (38408, '6501078236', N'Wójcik',      N'Jan',       'SYSTEM', SYSDATETIME()),
    (38409, '0308140476', N'Stan',        N'Libuše',    'SYSTEM', SYSDATETIME()),
    (38410, '7307082680', N'Stan',        N'Zuzana',    'SYSTEM', SYSDATETIME()),
    (38412, '5204099787', N'Khalil',      N'Svatava',   'SYSTEM', SYSDATETIME()),
    (38413, '0207268209', N'Sadiqi',      N'Eva',       'SYSTEM', SYSDATETIME()),
    (38414, '6808244230', N'Al-Ahmad',    N'Taťána',    'SYSTEM', SYSDATETIME()),
    (38415, '6609031565', N'Vu',          N'Soňa',      'SYSTEM', SYSDATETIME()),
    (38416, '3710175803', N'Sokolov',     N'Svitlana',  'SYSTEM', SYSDATETIME()),
    (38417, '6311108017', N'Munkhbat',    N'Lenka',     'SYSTEM', SYSDATETIME()),
    (38418, '4201081165', N'Bui',         N'Jaroslav',  'SYSTEM', SYSDATETIME()),
    (38419, '6411131717', N'Yılmaz',      N'Libor',     'SYSTEM', SYSDATETIME()),
    (38420, '1707149186', N'Ganbaatar',   N'Jitka',     'SYSTEM', SYSDATETIME()),
    (38421, '4101065986', N'Sahar',       N'Zdeněk',    'SYSTEM', SYSDATETIME()),
    (38422, '3001259369', N'Sahar',       N'Ellen',     'SYSTEM', SYSDATETIME()),
    (38423, '7708200118', N'Hassan',      N'Petr',      'SYSTEM', SYSDATETIME()),
    (38425, '6002050358', N'Bondarenko',  N'Alena',     'SYSTEM', SYSDATETIME()),
    (38426, '2006048670', N'Mitchell',    N'Libuše',    'SYSTEM', SYSDATETIME()),
    (38427, '0203164792', N'Kaya',        N'Tomáš',     'SYSTEM', SYSDATETIME()),
    (38428, '6206201514', N'Tuvshin',     N'Ludmila',   'SYSTEM', SYSDATETIME()),
    (38429, '1203272633', N'Kaya',        N'Hana',      'SYSTEM', SYSDATETIME()),
    (38430, '1509179435', N'Kravchenko',  N'František', 'SYSTEM', SYSDATETIME()),
    (38431, '9507260696', N'Popescu',     N'Ludmila',   'SYSTEM', SYSDATETIME()),
    (38432, '7609228727', N'Pham',        N'Marie',     'SYSTEM', SYSDATETIME()),
    (38433, '4902038037', N'Tran',        N'Jarmila',   'SYSTEM', SYSDATETIME()),
    (38434, '7510037115', N'Novikov',     N'Martina',   'SYSTEM', SYSDATETIME()),
    (38435, '8611156316', N'Bondarenko',  N'Jitka',     'SYSTEM', SYSDATETIME()),
    (38436, '7309118452', N'Yıldız',      N'Jaroslava', 'SYSTEM', SYSDATETIME()),
    (38437, '2706083410', N'Hotak',       N'Alena',     'SYSTEM', SYSDATETIME()),
    (38438, '6812232340', N'Noorzai',     N'Alena',     'SYSTEM', SYSDATETIME()),
    (38439, '9301024561', N'Vu',          N'Ludmila',   'SYSTEM', SYSDATETIME()),
    (38440, '7611212886', N'Ibrahim',     N'Jiřina',    'SYSTEM', SYSDATETIME()),
    (38441, '6803018252', N'Nasser',      N'Vladimír',  'SYSTEM', SYSDATETIME()),
    (38442, '2207259915', N'Noorzai',     N'Ladislav',  'SYSTEM', SYSDATETIME()),
    (38443, '4503076901', N'Stan',        N'Stepan',    'SYSTEM', SYSDATETIME()),
    (38444, '0008252999', N'Naranbaatar', N'Zdeněk',    'SYSTEM', SYSDATETIME()),
    (38445, '7602107079', N'Haddad',      N'Jana',      'SYSTEM', SYSDATETIME()),
    (38446, '2904276508', N'Kovalenko',   N'Jana',      'SYSTEM', SYSDATETIME()),
    (38447, '8912142418', N'Kozlov',      N'Lenka',     'SYSTEM', SYSDATETIME()),
    (38448, '0305135947', N'Mitchell',    N'Marie',     'SYSTEM', SYSDATETIME()),
    (38449, '8106034285', N'Baláž',       N'Ivana',     'SYSTEM', SYSDATETIME()),
    (38450, '9809075620', N'Stan',        N'Josef',     'SYSTEM', SYSDATETIME()),
    (38451, '7808014454', N'Gheorghe',    N'Petr',      'SYSTEM', SYSDATETIME()),
    (38453, '7408267827', N'Stoica',      N'Hanna',     'SYSTEM', SYSDATETIME()),
    (38454, '1708138826', N'Nagy',        N'Vlastimil', 'SYSTEM', SYSDATETIME()),
    (38455, '7507065681', N'Zaher',       N'Miroslava', 'SYSTEM', SYSDATETIME()),
    (38456, '0401286408', N'Wilson',      N'Jaroslava', 'SYSTEM', SYSDATETIME()),
    (38457, '5408192209', N'Šimko',       N'Pavla',     'SYSTEM', SYSDATETIME()),
    (38458, '0111204905', N'Tuvshin',     N'Dana',      'SYSTEM', SYSDATETIME()),
    (38459, '3711274768', N'Müller',      N'Jiří',      'SYSTEM', SYSDATETIME()),
    (38460, '9205182247', N'Çelik',       N'Bohdana',   'SYSTEM', SYSDATETIME()),
    (38461, '5007045669', N'Haddad',      N'Miroslav',  'SYSTEM', SYSDATETIME()),
    (38462, '1304284137', N'Sokolov',     N'Ivana',     'SYSTEM', SYSDATETIME()),
    (38463, '6601117269', N'Melnyk',      N'Libuše',    'SYSTEM', SYSDATETIME()),
    (38464, '1802054963', N'Ivanov',      N'Zdeňka',    'SYSTEM', SYSDATETIME()),
    (38465, '6611205319', N'Wilson',      N'Helena',    'SYSTEM', SYSDATETIME()),
    (38466, '8702187254', N'Smirnov',     N'Vlastimil', 'SYSTEM', SYSDATETIME()),
    (38467, '5211117042', N'Ganbaatar',   N'Jaroslav',  'SYSTEM', SYSDATETIME()),
    (38468, '5109135847', N'Hassan',      N'Jiří',      'SYSTEM', SYSDATETIME()),
    (38469, '8403286412', N'Erdene',      N'Eduard',    'SYSTEM', SYSDATETIME()),
    (38471, '3708072018', N'Dąbrowski',   N'Martina',   'SYSTEM', SYSDATETIME()),
    (38472, '4804075813', N'Naranbaatar', N'Petra',     'SYSTEM', SYSDATETIME()),
    (38473, '1808177466', N'Çelik',       N'Petr',      'SYSTEM', SYSDATETIME()),
    (38474, '0008028010', N'Tuvshin',     N'Pavla',     'SYSTEM', SYSDATETIME()),
    (38475, '0107059301', N'Kuznetsov',   N'Dominik',   'SYSTEM', SYSDATETIME()),
    (38476, '1206208362', N'Demir',       N'Oliver',    'SYSTEM', SYSDATETIME()),
    (38477, '2906278575', N'Batbayar',    N'František', 'SYSTEM', SYSDATETIME()),
    (38478, '8204218317', N'Wilson',      N'Vlasta',    'SYSTEM', SYSDATETIME()),
    (38479, '8704237898', N'Smith',       N'Věra',      'SYSTEM', SYSDATETIME()),
    (38480, '7901088512', N'Stan',        N'Jaroslav',  'SYSTEM', SYSDATETIME()),
    (38481, '1501241530', N'Robinson',    N'Jiří',      'SYSTEM', SYSDATETIME()),
    (38482, '5802113648', N'White',       N'Marie',     'SYSTEM', SYSDATETIME()),
    (38483, '6707067748', N'Balogová',    N'Marie',     'SYSTEM', SYSDATETIME()),
    (38484, '4701122586', N'Hoffmann',    N'Eduard',    'SYSTEM', SYSDATETIME()),
    (38485, '9808035365', N'Özdemir',     N'Hanna',     'SYSTEM', SYSDATETIME()),
    (38486, '6507214618', N'Zieliński',   N'Lenka',     'SYSTEM', SYSDATETIME()),
    (38487, '8606125482', N'Phan',        N'Věra',      'SYSTEM', SYSDATETIME()),
    (38488, '3811257870', N'Becker',      N'Bedřich',   'SYSTEM', SYSDATETIME()),
    (38489, '2309252494', N'Mitchell',    N'Marie',     'SYSTEM', SYSDATETIME()),
    (38490, '4309192224', N'Smirnov',     N'Josef',     'SYSTEM', SYSDATETIME()),
    (38491, '9203222386', N'Khalil',      N'Libuše',    'SYSTEM', SYSDATETIME()),
    (38492, '4807207527', N'Enkhbat',     N'Květoslava','SYSTEM', SYSDATETIME()),
    (38493, '5212040316', N'Yıldırım',    N'Zdeněk',    'SYSTEM', SYSDATETIME()),
    (38494, '8204158299', N'Şahin',       N'Yuliia',    'SYSTEM', SYSDATETIME()),
    (38495, '1712154507', N'Ibrahim',     N'Alice',     'SYSTEM', SYSDATETIME()),
    (38496, '6003282105', N'Kravchenko',  N'Zdeňka',    'SYSTEM', SYSDATETIME()),
    (38497, '6706091330', N'Becker',      N'Aleš',      'SYSTEM', SYSDATETIME()),
    (38498, '7703150391', N'Wiśniewski',  N'Zdeněk',    'SYSTEM', SYSDATETIME()),
    (38499, '9106278158', N'Müller',      N'Pavla',     'SYSTEM', SYSDATETIME()),
    (38500, '9311040434', N'Kuznetsov',   N'Jana',      'SYSTEM', SYSDATETIME()),
    (38501, '8106230207', N'Thompson',    N'Roman',     'SYSTEM', SYSDATETIME());
SET IDENTITY_INSERT dbo.Pacient OFF;

-- =====================================================================
-- STEP 7: Serie — staging table handles column renames + ID offsets
--   FyzikStazeniID  (old Fyzik ID) → StazeniUzivatelID   = old + 1000
--   LekarKonturaceID (old Lekar ID) → KonturaceUzivatelID = old + 2000
--   FyzikPlanovaniID (old Fyzik ID) → PlanovaniUzivatelID = old + 1000
-- =====================================================================
CREATE TABLE #SerieMig (
    SerieID INT, PacientID INT, Nazev NVARCHAR(255),
    FyzStazeniID INT, StazenoDatumCas DATETIME2,
    LekKonturaceID INT, KonturaceDatumCas DATETIME2,
    ZahajeniDatum DATE, ZakresleniDatum DATE,
    FyzPlanovaniID INT, PlanovaniDatumCas DATETIME2,
    Archivovano BIT, Odstraneno BIT, Poznamka NVARCHAR(MAX),
    VytvorenoDatumCas DATETIME2
);

INSERT INTO #SerieMig VALUES
    (38382, 38382, N'C1', 30, SYSDATETIME(), 7,  SYSDATETIME(), '2026-09-14', NULL,         25,   SYSDATETIME(), 1, 0, N'zrušeno',                                     '2026-08-31 14:00:25'),
    (38383, 38383, N'C1', 30, SYSDATETIME(), 28, SYSDATETIME(), '2026-09-22', NULL,         NULL, SYSDATETIME(), 0, 0, N'? Řeší Dr. Hynková, upřesní zahájení',         '2026-08-31 14:01:27'),
    (38384, 38384, N'C1', 30, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-08', '2026-09-02', 21,   SYSDATETIME(), 1, 0, NULL,                                            '2026-08-31 14:02:42'),
    (38385, 38385, N'C1', 30, SYSDATETIME(), 4,  SYSDATETIME(), '2026-09-01', '2026-09-01', 8,    SYSDATETIME(), 1, 0, N'nové CT',                                      '2026-08-31 14:03:30'),
    (38386, 38386, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-08-31 15:02:07'),
    (38387, 38387, N'C1', 7,  SYSDATETIME(), 36, SYSDATETIME(), '2026-09-01', '2026-09-01', 7,    SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 10:11:22'),
    (38388, 38388, N'C1', 30, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-02', '2026-09-01', 3,    SYSDATETIME(), 1, 0, N'x',                                            '2026-09-01 11:43:38'),
    (38389, 38389, N'C1', 7,  SYSDATETIME(), 11, SYSDATETIME(), '2026-09-02', '2026-09-02', 7,    SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 12:15:27'),
    (38390, 38390, N'C1', 7,  SYSDATETIME(), 11, SYSDATETIME(), '2026-09-02', '2026-09-02', 7,    SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 12:16:41'),
    (38391, 38391, N'C1', 7,  SYSDATETIME(), 15, SYSDATETIME(), '2026-09-04', '2026-09-04', 7,    SYSDATETIME(), 1, 0, N'MR',                                           '2026-09-01 12:23:14'),
    (38392, 38392, N'C1', 30, SYSDATETIME(), 19, SYSDATETIME(), '2026-09-07', '2026-09-01', 21,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:01:05'),
    (38393, 38393, N'C1', 30, SYSDATETIME(), 7,  SYSDATETIME(), '2026-09-07', '2026-09-02', 18,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:48:20'),
    (38394, 38394, N'C2', 30, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-14', '2026-09-02', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:49:24'),
    (38395, 38395, N'C1', 30, SYSDATETIME(), 39, SYSDATETIME(), '2026-09-08', '2026-09-03', 18,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:50:18'),
    (38396, 38396, N'C1', 30, SYSDATETIME(), 3,  SYSDATETIME(), '2026-09-08', '2026-09-04', 21,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:51:25'),
    (38397, 38397, N'C1', 30, SYSDATETIME(), 10, SYSDATETIME(), '2026-09-14', '2026-09-07', 8,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-01 14:52:27'),
    (38398, 38398, N'C1', 30, SYSDATETIME(), 37, SYSDATETIME(), '2026-09-14', '2026-09-04', 18,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:53:20'),
    (38399, 38399, N'C2', 30, SYSDATETIME(), 1,  SYSDATETIME(), '2026-09-10', '2026-09-07', 18,   SYSDATETIME(), 1, 0, N'X',                                            '2026-09-01 14:54:52'),
    (38400, 38400, N'C1', 30, SYSDATETIME(), 6,  SYSDATETIME(), '2026-09-08', '2026-09-02', 13,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-01 14:56:02'),
    (38401, 38401, N'C1', 30, SYSDATETIME(), 17, SYSDATETIME(), '2026-09-14', '2026-09-08', 3,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-01 14:56:59'),
    (38402, 38402, N'C1', 30, SYSDATETIME(), 32, SYSDATETIME(), '2026-09-09', '2026-09-04', 18,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-01 14:58:26'),
    (38403, 38403, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, N'nové CT (1.9.)',                               '2026-09-01 14:59:17'),
    (38404, 38404, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, N'nové CT (1.9.)',                               '2026-09-01 15:01:04'),
    (38405, 38405, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, N'LU3, nove CT',                                 '2026-09-01 15:01:49'),
    (38406, 38406, N'C1', 30, SYSDATETIME(), 4,  SYSDATETIME(), '2026-09-07', '2026-09-02', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-02 12:33:49'),
    (38407, 38407, N'C2', 30, SYSDATETIME(), 44, SYSDATETIME(), '2026-09-09', '2026-09-02', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-02 12:37:55'),
    (38408, 38408, N'C1', 30, SYSDATETIME(), 37, SYSDATETIME(), '2026-09-15', NULL,         25,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-02 14:57:43'),
    (38409, 38409, N'C1', 30, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-14', '2026-09-04', 18,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-02 14:58:28'),
    (38410, 38410, N'C1', 30, SYSDATETIME(), 11, SYSDATETIME(), '2026-09-14', '2026-09-09', 16,   SYSDATETIME(), 0, 0, N'X',                                            '2026-09-02 14:59:26'),
    (38412, 38412, N'C1', 30, SYSDATETIME(), 37, SYSDATETIME(), '2026-09-14', '2026-09-09', 2,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:01:13'),
    (38413, 38413, N'C1', 30, SYSDATETIME(), 3,  SYSDATETIME(), '2026-09-14', '2026-09-07', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:02:45'),
    (38414, 38414, N'C1', 30, SYSDATETIME(), 9,  SYSDATETIME(), '2026-09-16', '2026-09-09', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:05:08'),
    (38415, 38415, N'C2', 30, SYSDATETIME(), 32, SYSDATETIME(), '2026-09-14', '2026-09-10', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:07:00'),
    (38416, 38416, N'C1', 30, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-16', '2026-09-08', 7,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:08:58'),
    (38417, 38417, N'C1', 30, SYSDATETIME(), 39, SYSDATETIME(), '2026-09-14', '2026-09-08', 3,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:10:05'),
    (38418, 38418, N'C1', 30, SYSDATETIME(), 10, SYSDATETIME(), '2026-09-17', '2026-09-07', 2,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:10:57'),
    (38419, 38419, N'C1', 30, SYSDATETIME(), 6,  SYSDATETIME(), '2026-09-09', '2026-09-04', 18,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-02 15:11:41'),
    (38420, 38420, N'C2', 30, SYSDATETIME(), 35, SYSDATETIME(), '2026-09-14', '2026-09-07', 5,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:12:31'),
    (38421, 38421, N'C1', 30, SYSDATETIME(), 12, SYSDATETIME(), '2026-09-14', '2026-09-10', 29,   SYSDATETIME(), 0, 0, N'X',                                            '2026-09-02 15:13:34'),
    (38422, 38422, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:14:56'),
    (38423, 38423, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-02 15:15:09'),
    (38425, 38425, N'C1', 7,  SYSDATETIME(), 36, SYSDATETIME(), '2026-09-03', '2026-09-03', 7,    SYSDATETIME(), 1, 0, NULL,                                            '2026-09-03 10:17:13'),
    (38426, 38426, N'C1', 30, SYSDATETIME(), 44, SYSDATETIME(), '2026-09-03', '2026-09-01', 21,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-03 10:22:13'),
    (38427, 38427, N'C1', 28, SYSDATETIME(), 33, SYSDATETIME(), '2026-09-14', '2026-09-09', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 12:48:31'),
    (38428, 38428, N'C1', 28, SYSDATETIME(), 2,  SYSDATETIME(), '2026-09-15', '2026-09-03', 3,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 12:49:25'),
    (38429, 38429, N'C1', 28, SYSDATETIME(), 6,  SYSDATETIME(), '2026-09-14', '2026-09-04', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 12:50:08'),
    (38430, 38430, N'C1', 28, SYSDATETIME(), 10, SYSDATETIME(), '2026-09-16', '2026-09-07', 2,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 12:50:52'),
    (38431, 38431, N'C1', 28, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-15', '2026-09-09', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 12:52:31'),
    (38432, 38432, N'C1', 28, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-16', NULL,         NULL, SYSDATETIME(), 0, 0, N'X',                                            '2026-09-03 12:53:33'),
    (38433, 38433, N'C1', 28, SYSDATETIME(), 21, SYSDATETIME(), '2026-09-09', '2026-09-09', 2,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 12:54:21'),
    (38434, 38434, N'C1', 28, SYSDATETIME(), 19, SYSDATETIME(), '2026-09-15', '2026-09-04', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-03 15:12:20'),
    (38435, 38435, N'C1', 28, SYSDATETIME(), 1,  SYSDATETIME(), '2026-09-15', '2026-09-09', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 15:13:02'),
    (38436, 38436, N'C1', 28, SYSDATETIME(), 32, SYSDATETIME(), '2026-09-17', '2026-09-10', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-03 15:13:38'),
    (38437, 38437, N'C2', 28, SYSDATETIME(), 12, SYSDATETIME(), '2026-09-14', '2026-09-10', 21,   SYSDATETIME(), 0, 0, N'X',                                            '2026-09-03 15:14:37'),
    (38438, 38438, N'C1', 7,  SYSDATETIME(), 36, SYSDATETIME(), '2026-09-08', '2026-09-08', 7,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 10:24:42'),
    (38439, 38439, N'C1', 7,  SYSDATETIME(), 36, SYSDATETIME(), '2026-09-08', '2026-09-08', 7,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 10:26:22'),
    (38440, 38440, N'C1', 28, SYSDATETIME(), 41, SYSDATETIME(), '2026-09-17', '2026-09-09', 16,   SYSDATETIME(), 0, 0, N'bez op',                                       '2026-09-04 11:54:59'),
    (38441, 38441, N'C1', 28, SYSDATETIME(), 33, SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 11:56:44'),
    (38442, 38442, N'C1', 28, SYSDATETIME(), 3,  SYSDATETIME(), '2026-09-16', '2026-09-07', 3,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 11:57:46'),
    (38443, 38443, N'C2', 28, SYSDATETIME(), 6,  SYSDATETIME(), '2026-09-11', '2026-09-04', 16,   SYSDATETIME(), 1, 0, N'SBRT na 11.9.',                                '2026-09-04 11:58:33'),
    (38444, 38444, N'C1', 28, SYSDATETIME(), 13, SYSDATETIME(), '2026-09-16', '2026-09-07', 2,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 11:59:39'),
    (38445, 38445, N'C2', 28, SYSDATETIME(), 1,  SYSDATETIME(), '2026-09-14', '2026-09-09', 5,    SYSDATETIME(), 0, 0, N'X',                                            '2026-09-04 12:00:40'),
    (38446, 38446, N'C1', 29, SYSDATETIME(), 7,  SYSDATETIME(), '2026-09-16', '2026-09-10', 18,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 13:17:05'),
    (38447, 38447, N'C1', 29, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 13:18:18'),
    (38448, 38448, N'C1', 29, SYSDATETIME(), 12, SYSDATETIME(), '2026-09-16', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 13:19:43'),
    (38449, 38449, N'C1', 29, SYSDATETIME(), 19, SYSDATETIME(), '2026-09-16', '2026-09-09', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 13:20:54'),
    (38450, 38450, N'C1', 29, SYSDATETIME(), 10, SYSDATETIME(), '2026-09-15', '2026-09-07', 2,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 13:22:13'),
    (38451, 38451, N'C1', 29, SYSDATETIME(), 17, SYSDATETIME(), '2026-09-17', '2026-09-08', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-04 13:23:42'),
    (38453, 38453, N'C1', 6,  SYSDATETIME(), 11, SYSDATETIME(), '2026-09-07', '2026-09-07', 6,    SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 11:07:13'),
    (38454, 38454, N'C1', 30, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-15', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:03:03'),
    (38455, 38455, N'C1', 30, SYSDATETIME(), 33, SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:04:53'),
    (38456, 38456, N'C1', 30, SYSDATETIME(), 1,  SYSDATETIME(), '2026-09-14', '2026-09-07', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-07 15:06:03'),
    (38457, 38457, N'C1', 30, SYSDATETIME(), 13, SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:06:49'),
    (38458, 38458, N'C1', 30, SYSDATETIME(), 42, SYSDATETIME(), '2026-09-15', NULL,         NULL, SYSDATETIME(), 0, 0, N'zatím nezahájí, čeká se na výsledky biopsie',  '2026-09-07 15:08:05'),
    (38459, 38459, N'C1', 30, SYSDATETIME(), 3,  SYSDATETIME(), '2026-09-17', '2026-09-08', 29,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:09:04'),
    (38460, 38460, N'C4', 30, SYSDATETIME(), 9,  SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:10:16'),
    (38461, 38461, N'C1', 30, SYSDATETIME(), 35, SYSDATETIME(), '2026-09-17', '2026-09-09', 29,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:11:19'),
    (38462, 38462, N'C1', 30, SYSDATETIME(), 28, SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:12:19'),
    (38463, 38463, N'C1', 30, SYSDATETIME(), 36, SYSDATETIME(), '2026-09-16', '2026-09-08', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-07 15:13:01'),
    (38464, 38464, N'C1', 30, SYSDATETIME(), 39, SYSDATETIME(), '2026-09-23', NULL,         NULL, SYSDATETIME(), 0, 0, N'posunuta na 23.9 na přání dr.Pelešové',         '2026-09-07 15:14:18'),
    (38465, 38465, N'C3', 30, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-14', '2026-09-08', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-07 15:15:04'),
    (38466, 38466, N'C1', 30, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-08', '2026-09-07', 21,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-08 09:02:45'),
    (38467, 38467, N'C1', 30, SYSDATETIME(), 39, SYSDATETIME(), '2026-09-14', '2026-09-08', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-08 12:55:38'),
    (38468, 38468, N'C1', 30, SYSDATETIME(), 43, SYSDATETIME(), '2026-09-15', '2026-09-09', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 12:56:12'),
    (38469, 38469, N'C2', 30, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-14', '2026-09-08', 16,   SYSDATETIME(), 1, 0, NULL,                                            '2026-09-08 14:00:17'),
    (38471, 38471, N'C1', 30, SYSDATETIME(), 28, SYSDATETIME(), '2026-09-10', '2026-09-09', 3,    SYSDATETIME(), 0, 0, N'nové CT',                                      '2026-09-08 14:58:28'),
    (38472, 38472, N'C1', 30, SYSDATETIME(), 19, SYSDATETIME(), '2026-09-09', '2026-09-08', 7,    SYSDATETIME(), 0, 0, N'akutní plán',                                  '2026-09-08 15:00:33'),
    (38473, 38473, N'C1', 30, SYSDATETIME(), 7,  SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:02:00'),
    (38474, 38474, N'C1', 30, SYSDATETIME(), 1,  SYSDATETIME(), '2026-09-17', '2026-09-09', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:03:11'),
    (38475, 38475, N'C2', 30, SYSDATETIME(), 33, SYSDATETIME(), '2026-09-16', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:04:30'),
    (38476, 38476, N'C1', 30, SYSDATETIME(), 6,  SYSDATETIME(), '2026-09-17', '2026-09-10', NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:06:13'),
    (38477, 38477, N'C1', 30, SYSDATETIME(), 32, SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:07:01'),
    (38478, 38478, N'C1', 30, SYSDATETIME(), 17, SYSDATETIME(), '2026-09-21', '2026-09-10', 29,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:08:09'),
    (38479, 38479, N'C1', 30, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-21', '2026-09-10', 21,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:09:39'),
    (38480, 38480, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:10:38'),
    (38481, 38481, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 1, NULL,                                            '2026-09-08 15:11:03'),
    (38482, 38482, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:11:37'),
    (38483, 38483, N'C1', 30, SYSDATETIME(), 3,  SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:12:29'),
    (38484, 38484, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-08 15:13:02'),
    (38485, 38485, N'C1', 8,  SYSDATETIME(), 11, SYSDATETIME(), '2026-09-09', '2026-09-09', 8,    SYSDATETIME(), 1, 0, NULL,                                            '2026-09-09 08:56:04'),
    (38486, 38486, N'C1', 30, SYSDATETIME(), 35, SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:07:27'),
    (38487, 38487, N'C1', 30, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-21', '2026-09-10', 16,   SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:08:43'),
    (38488, 38488, N'C1', 30, SYSDATETIME(), 32, SYSDATETIME(), '2026-09-16', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:10:01'),
    (38489, 38489, N'C1', 30, SYSDATETIME(), 15, SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:10:46'),
    (38490, 38490, N'C1', 30, SYSDATETIME(), 9,  SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:11:47'),
    (38491, 38491, N'C1', 30, SYSDATETIME(), 37, SYSDATETIME(), '2026-09-21', '2026-09-10', NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:12:42'),
    (38492, 38492, N'C1', 30, SYSDATETIME(), 42, SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:13:33'),
    (38493, 38493, N'C1', 30, SYSDATETIME(), 28, SYSDATETIME(), '2026-09-15', NULL,         NULL, SYSDATETIME(), 0, 0, N'Hálová',                                       '2026-09-09 13:14:31'),
    (38494, 38494, N'C1', 30, SYSDATETIME(), 10, SYSDATETIME(), '2026-09-22', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:15:29'),
    (38495, 38495, N'C1', 30, SYSDATETIME(), 15, SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:16:24'),
    (38496, 38496, N'C1', 30, SYSDATETIME(), 6,  SYSDATETIME(), '2026-09-17', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:17:17'),
    (38497, 38497, N'C1', 30, SYSDATETIME(), NULL,SYSDATETIME(),NULL,         NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-09 13:18:03'),
    (38498, 38498, N'C1', 29, SYSDATETIME(), 32, SYSDATETIME(), '2026-09-21', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-10 11:21:00'),
    (38499, 38499, N'C1', 29, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-16', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-10 12:29:41'),
    (38500, 38500, N'C1', 29, SYSDATETIME(), 16, SYSDATETIME(), '2026-09-14', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-10 12:31:13'),
    (38501, 38501, N'C1', 29, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-23', NULL,         NULL, SYSDATETIME(), 0, 0, NULL,                                            '2026-09-10 12:35:13');

SET IDENTITY_INSERT dbo.Serie ON;
INSERT INTO dbo.Serie (
    SerieID, PacientID, Nazev,
    StazeniUzivatelID,   StazenoDatumCas,
    KonturaceUzivatelID, KonturaceDatumCas,
    ZahajeniDatum, ZakresleniDatum,
    PlanovaniUzivatelID, PlanovaniDatumCas,
    Archivovano, Odstraneno, Poznamka,
    VytvorenoKym, VytvorenoDatumCas
)
SELECT
    SerieID, PacientID, Nazev,
    CASE WHEN FyzStazeniID  IS NULL THEN NULL ELSE FyzStazeniID  + 1000 END, StazenoDatumCas,
    CASE WHEN LekKonturaceID IS NULL THEN NULL ELSE LekKonturaceID + 2000 END, KonturaceDatumCas,
    ZahajeniDatum, ZakresleniDatum,
    CASE WHEN FyzPlanovaniID IS NULL THEN NULL ELSE FyzPlanovaniID + 1000 END, PlanovaniDatumCas,
    Archivovano, Odstraneno, Poznamka,
    'SYSTEM', VytvorenoDatumCas
FROM #SerieMig;
SET IDENTITY_INSERT dbo.Serie OFF;

DROP TABLE #SerieMig;

-- =====================================================================
-- STEP 8: Kurz — VytvorenoKym='SYSTEM' added; Aktivni defaults to 1
-- =====================================================================
SET IDENTITY_INSERT dbo.Kurz ON;
INSERT INTO dbo.Kurz (KurzID, SerieID, Nazev, LokalitaID, TechnikaID, UrychlovacID, Naplanovano, Overeno, VytvorenoKym, VytvorenoDatumCas) VALUES
    (46917, 38383, N'C1.1',  90, NULL, 5,  0, 0, 'SYSTEM', '2026-08-31 14:01:53'),
    (46918, 38384, N'C1.1',  88, 3,    10, 1, 1, 'SYSTEM', '2026-08-31 14:03:07'),
    (46919, 38385, N'C1.1',  99, 3,    5,  1, 1, 'SYSTEM', '2026-08-31 14:03:40'),
    (46943, 38388, N'C1.1',  93, 3,    5,  1, 1, 'SYSTEM', '2026-09-02 09:29:43'),
    (46974, 38392, N'C1.1',  88, 3,    5,  1, 1, 'SYSTEM', '2026-09-04 10:51:25'),
    (46930, 38393, N'C1.1',  86, 2,    10, 1, 1, 'SYSTEM', '2026-09-01 14:48:59'),
    (46931, 38394, N'C2.1',  83, 3,    11, 1, 1, 'SYSTEM', '2026-09-01 14:49:49'),
    (46932, 38395, N'C1.1',  86, 2,    10, 1, 1, 'SYSTEM', '2026-09-01 14:50:48'),
    (46933, 38396, N'C1.1',  87, 1,    11, 1, 0, 'SYSTEM', '2026-09-01 14:51:55'),
    (47002, 38396, N'C1.2',  86, 1,    11, 1, 0, 'SYSTEM', '2026-09-08 09:01:42'),
    (46934, 38397, N'C1.1',  90, NULL, 11, 0, 0, 'SYSTEM', '2026-09-01 14:52:51'),
    (46935, 38398, N'C1.1',  80, 3,    3,  1, 1, 'SYSTEM', '2026-09-01 14:53:50'),
    (46936, 38399, N'C2.1',  91, 6,    3,  1, 1, 'SYSTEM', '2026-09-01 14:55:13'),
    (46937, 38400, N'C1.1',  88, NULL, 3,  0, 0, 'SYSTEM', '2026-09-01 14:56:41'),
    (46938, 38401, N'C1.1',  95, 3,    10, 0, 0, 'SYSTEM', '2026-09-01 14:57:30'),
    (46939, 38402, N'C1.1',  86, 2,    10, 1, 1, 'SYSTEM', '2026-09-01 14:58:56'),
    (47004, 38406, N'C1.1',  88, 6,    3,  1, 1, 'SYSTEM', '2026-09-08 09:15:53'),
    (46944, 38407, N'C2.1',  88, 6,    3,  1, 1, 'SYSTEM', '2026-09-02 12:39:08'),
    (46945, 38408, N'C1.1',  97, NULL, 6,  0, 0, 'SYSTEM', '2026-09-02 14:58:06'),
    (46946, 38409, N'C1.1', 101, 3,    5,  1, 1, 'SYSTEM', '2026-09-02 14:58:57'),
    (47046, 38409, N'C1.1', 101, 3,    5,  1, 1, 'SYSTEM', '2026-09-10 10:29:48'),
    (46947, 38410, N'C1.1',  95, NULL, 11, 0, 0, 'SYSTEM', '2026-09-02 14:59:58'),
    (46949, 38412, N'C1.1',  87, NULL, 3,  0, 0, 'SYSTEM', '2026-09-02 15:01:57'),
    (46950, 38413, N'C1.1',  86, NULL, 10, 0, 0, 'SYSTEM', '2026-09-02 15:03:15'),
    (46951, 38414, N'C1.1',  95, NULL, 5,  0, 0, 'SYSTEM', '2026-09-02 15:05:55'),
    (46952, 38415, N'C2.1',  83, NULL, 5,  0, 0, 'SYSTEM', '2026-09-02 15:07:26'),
    (46953, 38416, N'C1.1',  86, NULL, 6,  0, 0, 'SYSTEM', '2026-09-02 15:09:41'),
    (46954, 38417, N'C1.1',  95, NULL, 10, 0, 0, 'SYSTEM', '2026-09-02 15:10:29'),
    (46955, 38418, N'C1.1',  97, NULL, 6,  0, 0, 'SYSTEM', '2026-09-02 15:11:19'),
    (46956, 38419, N'C1.1',  83, 3,    11, 1, 1, 'SYSTEM', '2026-09-02 15:12:06'),
    (46957, 38420, N'C2.1',  80, NULL, 3,  0, 0, 'SYSTEM', '2026-09-02 15:12:56'),
    (46958, 38421, N'C1.1',  97, NULL, 6,  0, 0, 'SYSTEM', '2026-09-02 15:13:52'),
    (46961, 38426, N'C1.1',  95, 3,    11, 1, 1, 'SYSTEM', '2026-09-03 10:22:58'),
    (46962, 38427, N'C1.1',  99, NULL, 10, 0, 0, 'SYSTEM', '2026-09-03 12:48:57'),
    (46963, 38428, N'C1.1',  86, 2,    10, 0, 0, 'SYSTEM', '2026-09-03 12:49:44'),
    (46964, 38429, N'C1.1',  91, NULL, 3,  0, 0, 'SYSTEM', '2026-09-03 12:50:27'),
    (46965, 38430, N'C1.1',  97, NULL, 3,  0, 0, 'SYSTEM', '2026-09-03 12:51:10'),
    (46966, 38431, N'C1.1',  95, NULL, 5,  0, 0, 'SYSTEM', '2026-09-03 12:53:01'),
    (46967, 38432, N'C1.1',  83, NULL, 5,  0, 0, 'SYSTEM', '2026-09-03 12:53:52'),
    (46968, 38434, N'C1.1',  87, 2,    11, 1, 1, 'SYSTEM', '2026-09-03 15:12:39'),
    (47037, 38434, N'C1.2',  86, 1,    11, 1, 0, 'SYSTEM', '2026-09-09 13:54:19'),
    (46969, 38435, N'C1.1',  86, NULL, 5,  0, 0, 'SYSTEM', '2026-09-03 15:13:20'),
    (46970, 38436, N'C1.1',  98, NULL, 5,  0, 0, 'SYSTEM', '2026-09-03 15:14:02'),
    (46971, 38437, N'C2.1',  80, NULL, 10, 0, 0, 'SYSTEM', '2026-09-03 15:14:56'),
    (46978, 38441, N'C1.1',  91, NULL, 3,  0, 0, 'SYSTEM', '2026-09-04 11:57:15'),
    (46979, 38442, N'C1.1', NULL, 3,   3,  0, 0, 'SYSTEM', '2026-09-04 11:58:04'),
    (46980, 38443, N'C2.1',  88, 6,    3,  1, 1, 'SYSTEM', '2026-09-04 11:58:57'),
    (47038, 38443, N'C2.1',  88, 6,    3,  1, 1, 'SYSTEM', '2026-09-09 13:54:37'),
    (46981, 38444, N'C1.1',  97, NULL, 10, 0, 0, 'SYSTEM', '2026-09-04 12:00:15'),
    (46982, 38445, N'C2.1',  83, NULL, 10, 0, 0, 'SYSTEM', '2026-09-04 12:01:15'),
    (46983, 38446, N'C1.1',  86, NULL, 3,  0, 0, 'SYSTEM', '2026-09-04 13:17:44'),
    (46984, 38447, N'C1.1',  95, NULL, 10, 0, 0, 'SYSTEM', '2026-09-04 13:19:12'),
    (46985, 38448, N'C1.1',  80, NULL, 3,  0, 0, 'SYSTEM', '2026-09-04 13:20:31'),
    (46986, 38449, N'C1.1',  86, NULL, 11, 0, 0, 'SYSTEM', '2026-09-04 13:21:39'),
    (46987, 38450, N'C1.1',  97, NULL, 11, 0, 0, 'SYSTEM', '2026-09-04 13:22:53'),
    (46988, 38451, N'C1.1',  97, NULL, 3,  0, 0, 'SYSTEM', '2026-09-04 13:24:20'),
    (46991, 38454, N'C1.1',  97, NULL, 3,  0, 0, 'SYSTEM', '2026-09-07 15:03:29'),
    (46992, 38455, N'C1.1',  87, NULL, 5,  0, 0, 'SYSTEM', '2026-09-07 15:05:28'),
    (46993, 38456, N'C1.1',  88, 6,    3,  1, 1, 'SYSTEM', '2026-09-07 15:06:32'),
    (47039, 38456, N'C1.1',  88, 6,    3,  1, 1, 'SYSTEM', '2026-09-09 13:55:07'),
    (46994, 38457, N'C1.1',  87, NULL, 5,  0, 0, 'SYSTEM', '2026-09-07 15:07:42'),
    (46995, 38458, N'C1.1',  86, NULL, 3,  0, 0, 'SYSTEM', '2026-09-07 15:08:29'),
    (46996, 38459, N'C1.1',  97, NULL, 6,  0, 0, 'SYSTEM', '2026-09-07 15:09:44'),
    (46997, 38460, N'C4.1', 101, NULL, 6,  0, 0, 'SYSTEM', '2026-09-07 15:10:42'),
    (46998, 38461, N'C1.1',  97, NULL, 6,  0, 0, 'SYSTEM', '2026-09-07 15:11:45'),
    (46999, 38462, N'C1.1',  80, NULL, 10, 0, 0, 'SYSTEM', '2026-09-07 15:12:46'),
    (47000, 38463, N'C1.1',  86, 2,    10, 0, 0, 'SYSTEM', '2026-09-07 15:13:53'),
    (47001, 38464, N'C1.1',  86, NULL, 10, 0, 0, 'SYSTEM', '2026-09-07 15:14:46'),
    (47042, 38465, N'C3.1', 101, 3,    11, 1, 1, 'SYSTEM', '2026-09-09 16:38:19'),
    (47040, 38467, N'C1.1', 101, 3,    11, 1, 1, 'SYSTEM', '2026-09-09 13:55:31'),
    (47041, 38469, N'C2.1',  84, 3,    6,  1, 1, 'SYSTEM', '2026-09-09 16:37:57'),
    (47009, 38471, N'C1.1',  86, 1,    11, 0, 0, 'SYSTEM', '2026-09-08 15:00:08'),
    (47010, 38472, N'C1.1',  80, NULL, 6,  0, 0, 'SYSTEM', '2026-09-08 15:00:52'),
    (47011, 38473, N'C1.1',  83, NULL, 11, 0, 0, 'SYSTEM', '2026-09-08 15:02:30'),
    (47012, 38474, N'C1.1',  87, NULL, 10, 0, 0, 'SYSTEM', '2026-09-08 15:04:09'),
    (47013, 38475, N'C2.1',  90, NULL, 3,  0, 0, 'SYSTEM', '2026-09-08 15:04:56'),
    (47014, 38476, N'C1.1',  83, NULL, 5,  0, 0, 'SYSTEM', '2026-09-08 15:06:38'),
    (47015, 38477, N'C1.1',  97, NULL, 6,  0, 0, 'SYSTEM', '2026-09-08 15:07:52'),
    (47016, 38478, N'C1.1',  86, NULL, 10, 0, 0, 'SYSTEM', '2026-09-08 15:09:15'),
    (47017, 38479, N'C1.1',  87, NULL, 5,  0, 0, 'SYSTEM', '2026-09-08 15:10:05'),
    (47025, 38486, N'C1.1',  80, NULL, 3,  0, 0, 'SYSTEM', '2026-09-09 13:08:06'),
    (47026, 38487, N'C1.1',  80, NULL, 10, 0, 0, 'SYSTEM', '2026-09-09 13:08:56'),
    (47027, 38488, N'C1.1',  98, NULL, 5,  0, 0, 'SYSTEM', '2026-09-09 13:10:30'),
    (47028, 38489, N'C1.1',  95, NULL, 11, 0, 0, 'SYSTEM', '2026-09-09 13:11:20'),
    (47029, 38490, N'C1.1',  99, NULL, 11, 0, 0, 'SYSTEM', '2026-09-09 13:12:18'),
    (47030, 38491, N'C1.1',  86, NULL, 6,  0, 0, 'SYSTEM', '2026-09-09 13:13:08'),
    (47031, 38492, N'C1.1',  91, NULL, 3,  0, 0, 'SYSTEM', '2026-09-09 13:14:03'),
    (47032, 38493, N'C1.1',  80, NULL, 10, 0, 0, 'SYSTEM', '2026-09-09 13:15:02'),
    (47033, 38494, N'C1.1',  86, NULL, 6,  0, 0, 'SYSTEM', '2026-09-09 13:16:02'),
    (47034, 38495, N'C1.1',  95, NULL, 6,  0, 0, 'SYSTEM', '2026-09-09 13:16:48'),
    (47035, 38496, N'C1.1',  93, NULL, 3,  0, 0, 'SYSTEM', '2026-09-09 13:17:49'),
    (47047, 38498, N'C1.1',  99, NULL, 5,  0, 0, 'SYSTEM', '2026-09-10 11:26:02'),
    (47048, 38498, N'C1.1',  90, NULL, 5,  0, 0, 'SYSTEM', '2026-09-10 11:26:32'),
    (47049, 38499, N'C1.1', 101, NULL, 3,  0, 0, 'SYSTEM', '2026-09-10 12:30:33'),
    (47050, 38500, N'C2.1',  90, NULL, 10, 0, 0, 'SYSTEM', '2026-09-10 12:32:41'),
    (47051, 38501, N'C1.1', 100, NULL, 5,  0, 0, 'SYSTEM', '2026-09-10 12:36:27');
SET IDENTITY_INSERT dbo.Kurz OFF;

COMMIT TRANSACTION;
PRINT 'Migration completed: 116 patients, 116 series, 96 courses, 29 physicists, 42 doctors.';

END TRY
BEGIN CATCH
    ROLLBACK TRANSACTION;
    PRINT 'Migration FAILED: ' + ERROR_MESSAGE();
    THROW;
END CATCH;
