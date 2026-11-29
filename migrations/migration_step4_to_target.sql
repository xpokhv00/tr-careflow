-- =========================================================
-- RT-CareFlow: Migration script
-- From: step-4 intermediate schema (Uzivatel unified,
--       ExternalID added, CtSimDatum added, NO audit columns,
--       NO Serie/Kurz Poznamka, NO OutboxZaznam/LuAktivita/ApiKlic)
-- To:   final target schema
-- Run inside a transaction on a SQL Server 2019/2022 instance.
-- =========================================================

BEGIN TRANSACTION;
GO

-- =========================================================
-- 1. Add audit columns to existing tables
--    VytvorenoKym NOT NULL with DEFAULT 'SYSTEM' so existing rows get a value
-- =========================================================

-- Uzivatel
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Uzivatel') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Uzivatel ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- Pacient
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Pacient') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Pacient ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- Lokalita
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Lokalita') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Lokalita ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- Technika
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Technika') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Technika ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- Urychlovac
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Urychlovac') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Urychlovac ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- Serie
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Serie') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Serie ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- Kurz
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Kurz') AND name = 'VytvorenoKym')
BEGIN
    ALTER TABLE dbo.Kurz ADD
        VytvorenoKym      NVARCHAR(100) NOT NULL DEFAULT ('SYSTEM'),
        VytvorenoDatumCas DATETIME2(0)  NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym        NVARCHAR(100) NULL,
        ZmenenoDatumCas   DATETIME2(0)  NULL;
END
GO

-- =========================================================
-- 2. Add Poznamka (Note) to Serie and Kurz if missing
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Serie') AND name = 'Poznamka')
    ALTER TABLE dbo.Serie ADD Poznamka NVARCHAR(MAX) NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Kurz') AND name = 'Poznamka')
    ALTER TABLE dbo.Kurz ADD Poznamka NVARCHAR(MAX) NULL;
GO

-- =========================================================
-- 3. Add Archivovano and Odstraneno to Serie if missing
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Serie') AND name = 'Archivovano')
    ALTER TABLE dbo.Serie ADD Archivovano BIT NOT NULL DEFAULT (0);
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Serie') AND name = 'Odstraneno')
    ALTER TABLE dbo.Serie ADD Odstraneno BIT NOT NULL DEFAULT (0);
GO

-- =========================================================
-- 4. Add CtSimDatum to Serie if missing (step-4 may already have it)
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Serie') AND name = 'CtSimDatum')
    ALTER TABLE dbo.Serie ADD CtSimDatum DATE NULL;
GO

-- =========================================================
-- 5. Create new tables (OutboxZaznam, LuAktivita, ApiKlic)
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'OutboxZaznam' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.OutboxZaznam
    (
        OutboxID            INT IDENTITY(1,1)   NOT NULL,
        Action              NVARCHAR(50)        NOT NULL,
        SerieID             INT                 NOT NULL,
        UzivatelID          INT                 NOT NULL,
        DatumCas            DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        Payload             NVARCHAR(MAX)       NOT NULL,
        DeliveryAttempts    INT                 NOT NULL DEFAULT (0),
        SentAt              DATETIME2(0)        NULL,
        Delivered           BIT                 NOT NULL DEFAULT (0),
        DeliveredAt         DATETIME2(0)        NULL,
        Error               NVARCHAR(MAX)       NULL,
        CONSTRAINT PK_OutboxZaznam PRIMARY KEY CLUSTERED (OutboxID),
        CONSTRAINT FK_Outbox_Serie      FOREIGN KEY (SerieID)    REFERENCES dbo.Serie     (SerieID),
        CONSTRAINT FK_Outbox_Uzivatel   FOREIGN KEY (UzivatelID) REFERENCES dbo.Uzivatel  (UzivatelID)
    );
    CREATE NONCLUSTERED INDEX IX_Outbox_Delivered ON dbo.OutboxZaznam (Delivered, DatumCas);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'LuAktivita' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.LuAktivita
    (
        LuAktivitaID            INT IDENTITY(1,1)   NOT NULL,
        AppointmentDateTime     DATETIME2(0)        NOT NULL,
        ActivityStartDateTime   DATETIME2(0)        NULL,
        ActivityEndDateTime     DATETIME2(0)        NULL,
        Nazev                   NVARCHAR(255)       NULL,
        DimPatientID            INT                 NOT NULL DEFAULT (0),
        PatientFirstName        NVARCHAR(100)       NULL,
        AppointmentStatus       NVARCHAR(50)        NULL,
        MachineId               NVARCHAR(50)        NULL,
        OncologistSer           INT                 NULL,
        VytvorenoDatumCas       DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_LuAktivita PRIMARY KEY CLUSTERED (LuAktivitaID)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ApiKlic' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.ApiKlic
    (
        ApiKlicID           INT IDENTITY(1,1)   NOT NULL,
        Name                NVARCHAR(100)       NOT NULL,
        KeyHash             NVARCHAR(64)        NOT NULL,
        Aktivni             BIT                 NOT NULL DEFAULT (1),
        CONSTRAINT PK_ApiKlic PRIMARY KEY CLUSTERED (ApiKlicID),
        CONSTRAINT UQ_ApiKlic_KeyHash UNIQUE (KeyHash)
    );
END
GO

-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ImportZaznam' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    -- Patients/series received from external systems (API or CSV).
    -- Inbox awaiting operator confirmation + processing log.
    CREATE TABLE dbo.ImportZaznam
    (
        ImportZaznamID      INT IDENTITY(1,1)   NOT NULL,
        Zdroj               NVARCHAR(100)       NOT NULL,
        DavkaID             NVARCHAR(200)       NOT NULL,
        RodneCislo          NVARCHAR(20)        NOT NULL,
        Prijmeni            NVARCHAR(100)       NOT NULL,
        Jmeno               NVARCHAR(100)       NOT NULL,
        CourseId            NVARCHAR(255)       NOT NULL,
        CtSimDatum          DATE                NULL,
        Stav                NVARCHAR(20)        NOT NULL DEFAULT ('Prijato'),
        Vysledek            NVARCHAR(MAX)       NULL,
        PrijatoDatumCas     DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZpracovanoDatumCas  DATETIME2(0)        NULL,
        ZpracovalKym        NVARCHAR(100)       NULL,
        PacientID           INT                 NULL,
        SerieID             INT                 NULL,
        Payload             NVARCHAR(MAX)       NOT NULL,
        CONSTRAINT PK_ImportZaznam PRIMARY KEY CLUSTERED (ImportZaznamID),
        CONSTRAINT CK_ImportZaznam_Stav CHECK (Stav IN ('Prijato', 'Zpracovano', 'Duplicita', 'Zamitnuto', 'Chyba'))
    );
    CREATE NONCLUSTERED INDEX IX_ImportZaznam_Stav ON dbo.ImportZaznam (Stav, PrijatoDatumCas);
    CREATE NONCLUSTERED INDEX IX_ImportZaznam_RcCourse ON dbo.ImportZaznam (RodneCislo, CourseId);
END
GO


IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ImportDavka' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    -- History of received batches (one CSV file or one API request).
    CREATE TABLE dbo.ImportDavka
    (
        ImportDavkaID           INT IDENTITY(1,1)   NOT NULL,
        Zdroj                   NVARCHAR(100)       NOT NULL,
        Typ                     NVARCHAR(10)        NOT NULL,
        DavkaID                 NVARCHAR(200)       NOT NULL,
        HashSouboru             NVARCHAR(64)        NULL,
        PrijatoDatumCas         DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        Stav                    NVARCHAR(20)        NOT NULL DEFAULT ('Prijato'),
        PocetZaznamu            INT                 NOT NULL DEFAULT (0),
        PocetNovych             INT                 NOT NULL DEFAULT (0),
        PocetAktualizovanych    INT                 NOT NULL DEFAULT (0),
        PocetIgnorovanych       INT                 NOT NULL DEFAULT (0),
        PocetChyb               INT                 NOT NULL DEFAULT (0),
        Chyba                   NVARCHAR(MAX)       NULL,
        SouborAkce              NVARCHAR(500)       NULL,
        CONSTRAINT PK_ImportDavka PRIMARY KEY CLUSTERED (ImportDavkaID),
        CONSTRAINT CK_ImportDavka_Typ CHECK (Typ IN ('API', 'CSV')),
        CONSTRAINT CK_ImportDavka_Stav CHECK (Stav IN ('Prijato', 'CastecneChyba', 'Chyba'))
    );
    CREATE NONCLUSTERED INDEX IX_ImportDavka_Prijato ON dbo.ImportDavka (PrijatoDatumCas);
    CREATE NONCLUSTERED INDEX IX_ImportDavka_Hash ON dbo.ImportDavka (HashSouboru);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImportZaznam') AND name = 'ImportDavkaID')
BEGIN
    ALTER TABLE dbo.ImportZaznam ADD ImportDavkaID INT NULL
        CONSTRAINT FK_ImportZaznam_Davka REFERENCES dbo.ImportDavka (ImportDavkaID);
END
GO


-- Prescribed number of fractions (treatment days) of a course; NULL = not decided yet.
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Kurz') AND name = 'PocetFrakci')
BEGIN
    ALTER TABLE dbo.Kurz ADD PocetFrakci INT NULL
        CONSTRAINT CK_Kurz_PocetFrakci CHECK (PocetFrakci BETWEEN 1 AND 60);
END
GO


-- Allow the Admin role (user administration). Re-creates the role check only when it does not know Admin yet.
IF EXISTS (SELECT 1 FROM sys.check_constraints
           WHERE name = 'CK_Uzivatel_Role' AND parent_object_id = OBJECT_ID('dbo.Uzivatel') AND definition NOT LIKE '%Admin%')
BEGIN
    ALTER TABLE dbo.Uzivatel DROP CONSTRAINT CK_Uzivatel_Role;
    ALTER TABLE dbo.Uzivatel ADD CONSTRAINT CK_Uzivatel_Role CHECK (Role IN ('Lekar', 'Fyzik', 'Admin'));
END
GO

-- 6. Add missing indexes if not present
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Serie_PacientID')
    CREATE NONCLUSTERED INDEX IX_Serie_PacientID ON dbo.Serie (PacientID);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Serie_PlanovaniUzivatelID')
    CREATE NONCLUSTERED INDEX IX_Serie_PlanovaniUzivatelID ON dbo.Serie (PlanovaniUzivatelID);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Kurz_SerieID')
    CREATE NONCLUSTERED INDEX IX_Kurz_SerieID ON dbo.Kurz (SerieID);
GO

COMMIT TRANSACTION;
GO
