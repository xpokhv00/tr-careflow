-- RT-CareFlow target schema (idempotent — skips already-existing objects)
-- Applied by DatabaseInitialiser on first startup

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Uzivatel' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Uzivatel
    (
        UzivatelID          INT IDENTITY(1,1)   NOT NULL,
        ExternalID          NVARCHAR(50)        NULL,
        Prijmeni            NVARCHAR(100)       NOT NULL,
        Jmeno               NVARCHAR(100)       NOT NULL,
        Role                VARCHAR(10)         NOT NULL,
        Aktivni             BIT                 NOT NULL DEFAULT (1),
        Email               NVARCHAR(200)       NULL,
        VytvorenoKym        NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas   DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym          NVARCHAR(100)       NULL,
        ZmenenoDatumCas     DATETIME2(0)        NULL,
        CONSTRAINT PK_Uzivatel  PRIMARY KEY CLUSTERED (UzivatelID),
        CONSTRAINT CK_Uzivatel_Role CHECK (Role IN ('Lekar', 'Fyzik'))
    );
END
GO

-- Add Email column to existing Uzivatel tables (idempotent)
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Uzivatel') AND name = 'Email')
    ALTER TABLE dbo.Uzivatel ADD Email NVARCHAR(200) NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Pacient' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Pacient
    (
        PacientID           INT IDENTITY(1,1)   NOT NULL,
        RodneCislo          CHAR(10)            NOT NULL,
        Prijmeni            NVARCHAR(100)       NOT NULL,
        Jmeno               NVARCHAR(100)       NOT NULL,
        VytvorenoKym        NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas   DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym          NVARCHAR(100)       NULL,
        ZmenenoDatumCas     DATETIME2(0)        NULL,
        CONSTRAINT PK_Pacient            PRIMARY KEY CLUSTERED (PacientID),
        CONSTRAINT UQ_Pacient_RodneCislo UNIQUE (RodneCislo)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Lokalita' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Lokalita
    (
        LokalitaID          INT IDENTITY(1,1)   NOT NULL,
        ExternalID          NVARCHAR(50)        NULL,
        Nazev               NVARCHAR(100)       NOT NULL,
        Poznamka            NVARCHAR(MAX)       NULL,
        Aktivni             BIT                 NOT NULL DEFAULT (1),
        VytvorenoKym        NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas   DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym          NVARCHAR(100)       NULL,
        ZmenenoDatumCas     DATETIME2(0)        NULL,
        CONSTRAINT PK_Lokalita PRIMARY KEY CLUSTERED (LokalitaID)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Technika' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Technika
    (
        TechnikaID          INT IDENTITY(1,1)   NOT NULL,
        ExternalID          NVARCHAR(50)        NULL,
        Nazev               NVARCHAR(100)       NOT NULL,
        Poznamka            NVARCHAR(MAX)       NULL,
        PocetDnuPlanovani   INT                 NULL,
        Aktivni             BIT                 NOT NULL DEFAULT (1),
        VyzadujeOvereni     BIT                 NOT NULL DEFAULT (0),
        VytvorenoKym        NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas   DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym          NVARCHAR(100)       NULL,
        ZmenenoDatumCas     DATETIME2(0)        NULL,
        CONSTRAINT PK_Technika PRIMARY KEY CLUSTERED (TechnikaID)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Urychlovac' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Urychlovac
    (
        UrychlovacID        INT IDENTITY(1,1)   NOT NULL,
        ExternalID          NVARCHAR(50)        NULL,
        Nazev               NVARCHAR(100)       NOT NULL,
        Poznamka            NVARCHAR(MAX)       NULL,
        Aktivni             BIT                 NOT NULL DEFAULT (1),
        VytvorenoKym        NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas   DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym          NVARCHAR(100)       NULL,
        ZmenenoDatumCas     DATETIME2(0)        NULL,
        CONSTRAINT PK_Urychlovac PRIMARY KEY CLUSTERED (UrychlovacID)
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Serie' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Serie
    (
        SerieID                 INT IDENTITY(1,1)   NOT NULL,
        PacientID               INT                 NOT NULL,
        Nazev                   NVARCHAR(255)       NOT NULL,
        CtSimDatum              DATE                NULL,
        StazeniUzivatelID       INT                 NULL,
        StazenoDatumCas         DATETIME2(0)        NULL,
        KonturaceUzivatelID     INT                 NULL,
        KonturaceDatumCas       DATETIME2(0)        NULL,
        ZahajeniDatum           DATE                NULL,
        ZakresleniDatum         DATE                NULL,
        PlanovaniUzivatelID     INT                 NULL,
        PlanovaniDatumCas       DATETIME2(0)        NULL,
        Archivovano             BIT                 NOT NULL DEFAULT (0),
        Odstraneno              BIT                 NOT NULL DEFAULT (0),
        Poznamka                NVARCHAR(MAX)       NULL,
        VytvorenoKym            NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas       DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym              NVARCHAR(100)       NULL,
        ZmenenoDatumCas         DATETIME2(0)        NULL,
        CONSTRAINT PK_Serie  PRIMARY KEY CLUSTERED (SerieID),
        CONSTRAINT FK_Serie_Pacient             FOREIGN KEY (PacientID)             REFERENCES dbo.Pacient  (PacientID),
        CONSTRAINT FK_Serie_StazeniUzivatel     FOREIGN KEY (StazeniUzivatelID)     REFERENCES dbo.Uzivatel (UzivatelID),
        CONSTRAINT FK_Serie_KonturaceUzivatel   FOREIGN KEY (KonturaceUzivatelID)   REFERENCES dbo.Uzivatel (UzivatelID),
        CONSTRAINT FK_Serie_PlanovaniUzivatel   FOREIGN KEY (PlanovaniUzivatelID)   REFERENCES dbo.Uzivatel (UzivatelID)
    );
    CREATE NONCLUSTERED INDEX IX_Serie_PacientID            ON dbo.Serie (PacientID);
    CREATE NONCLUSTERED INDEX IX_Serie_StazeniUzivatelID    ON dbo.Serie (StazeniUzivatelID);
    CREATE NONCLUSTERED INDEX IX_Serie_KonturaceUzivatelID  ON dbo.Serie (KonturaceUzivatelID);
    CREATE NONCLUSTERED INDEX IX_Serie_PlanovaniUzivatelID  ON dbo.Serie (PlanovaniUzivatelID);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Kurz' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.Kurz
    (
        KurzID              INT IDENTITY(1,1)   NOT NULL,
        SerieID             INT                 NOT NULL,
        Nazev               NVARCHAR(255)       NOT NULL,
        LokalitaID          INT                 NULL,
        TechnikaID          INT                 NULL,
        UrychlovacID        INT                 NULL,
        Naplanovano         BIT                 NOT NULL DEFAULT (0),
        Overeno             BIT                 NOT NULL DEFAULT (0),
        Aktivni             BIT                 NOT NULL DEFAULT (1),
        Poznamka            NVARCHAR(MAX)       NULL,
        VytvorenoKym        NVARCHAR(100)       NOT NULL,
        VytvorenoDatumCas   DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        ZmenenoKym          NVARCHAR(100)       NULL,
        ZmenenoDatumCas     DATETIME2(0)        NULL,
        CONSTRAINT PK_Kurz      PRIMARY KEY CLUSTERED (KurzID),
        CONSTRAINT FK_Kurz_Serie        FOREIGN KEY (SerieID)       REFERENCES dbo.Serie     (SerieID),
        CONSTRAINT FK_Kurz_Lokalita     FOREIGN KEY (LokalitaID)    REFERENCES dbo.Lokalita  (LokalitaID),
        CONSTRAINT FK_Kurz_Technika     FOREIGN KEY (TechnikaID)    REFERENCES dbo.Technika  (TechnikaID),
        CONSTRAINT FK_Kurz_Urychlovac   FOREIGN KEY (UrychlovacID)  REFERENCES dbo.Urychlovac(UrychlovacID)
    );
    CREATE NONCLUSTERED INDEX IX_Kurz_SerieID ON dbo.Kurz (SerieID);
END
GO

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
        AppointmentDateTime     DATETIME2(7)        NOT NULL,
        ActivityStartDateTime   DATETIME2(0)        NULL,
        ActivityEndDateTime     DATETIME2(0)        NULL,
        Nazev                   NVARCHAR(255)       NULL,
        DimPatientID            INT                 NOT NULL DEFAULT (0),
        PatientFirstName        NVARCHAR(100)       NULL,
        AppointmentStatus       NVARCHAR(50)        NULL,
        MachineId               NVARCHAR(50)        NULL,
        OncologistSer           INT                 NULL,
        IsAriaFeedAppointment   BIT                 NOT NULL CONSTRAINT DF_LuAktivita_IsAriaFeedAppointment DEFAULT (0),
        VytvorenoDatumCas       DATETIME2(0)        NOT NULL DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_LuAktivita PRIMARY KEY CLUSTERED (LuAktivitaID)
    );
END
GO

IF EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID(N'dbo.LuAktivita') AND name = N'AppointmentDateTime' AND scale < 7
)
    ALTER TABLE dbo.LuAktivita ALTER COLUMN AppointmentDateTime DATETIME2(7) NOT NULL;
GO

IF COL_LENGTH(N'dbo.LuAktivita', N'IsAriaFeedAppointment') IS NULL
    ALTER TABLE dbo.LuAktivita ADD IsAriaFeedAppointment BIT NOT NULL
        CONSTRAINT DF_LuAktivita_IsAriaFeedAppointment DEFAULT (0);
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.LuAktivita') AND name = N'UX_LuAktivita_AriaAppointment'
)
    CREATE UNIQUE NONCLUSTERED INDEX UX_LuAktivita_AriaAppointment
        ON dbo.LuAktivita (AppointmentDateTime, Nazev, DimPatientID, MachineId)
        WHERE IsAriaFeedAppointment = 1;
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

IF OBJECT_ID(N'dbo.PatientEditLease', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PatientEditLease (
        PatientId int NOT NULL CONSTRAINT PK_PatientEditLease PRIMARY KEY,
        Token uniqueidentifier NOT NULL,
        UserId nvarchar(128) NOT NULL,
        Holder nvarchar(256) NOT NULL,
        ExpiresAt datetime2 NOT NULL,
        CONSTRAINT FK_PatientEditLease_Pacient FOREIGN KEY (PatientId)
            REFERENCES dbo.Pacient(PacientID) ON DELETE CASCADE
    );
END

GO
IF COL_LENGTH(N'dbo.Serie', N'ZahajeniUzivatelID') IS NULL
    ALTER TABLE dbo.Serie ADD ZahajeniUzivatelID INT NULL
        CONSTRAINT FK_Serie_ZahajeniUzivatel REFERENCES dbo.Uzivatel(UzivatelID);

IF COL_LENGTH(N'dbo.Serie', N'ZahajeniDatumCas') IS NULL
    ALTER TABLE dbo.Serie ADD ZahajeniDatumCas DATETIME2 NULL;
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
