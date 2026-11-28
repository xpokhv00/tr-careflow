using System.Globalization;
using System.Text;

namespace RT_CareFlow.Application.LegacyMigration.Reading.SqlScripts;

/// <summary>One <c>INSERT INTO … VALUES …</c> statement of a SQL script.</summary>
/// <param name="Table">Table name without schema and brackets.</param>
/// <param name="Columns">Column names in the order of the values.</param>
/// <param name="Rows">Inserted rows; a value is <c>null</c>, <see cref="long"/>, <see cref="decimal"/>,
/// <see cref="string"/> or <see cref="SqlComputedValue"/>.</param>
public sealed record SqlInsertStatement(
    string Table,
    IReadOnlyList<string> Columns,
    IReadOnlyList<IReadOnlyList<object?>> Rows);

/// <summary>
/// Extracts the data of <c>INSERT INTO table (columns) VALUES (…), (…)</c> statements from a T-SQL script.
/// The script is only read, never executed; every other statement is ignored.
/// </summary>
public static class SqlInsertParser
{
    /// <summary>Parses a script.</summary>
    /// <param name="script">The T-SQL text.</param>
    /// <returns>The INSERT statements in script order.</returns>
    /// <exception cref="LegacyDataException">Thrown when an INSERT statement cannot be understood.</exception>
    public static IReadOnlyList<SqlInsertStatement> Parse(string script)
    {
        ArgumentNullException.ThrowIfNull(script);

        var cursor = new TokenCursor(Tokenize(script));
        var statements = new List<SqlInsertStatement>();
        while (!cursor.IsAtEnd)
        {
            if (cursor.TryTakeKeyword("INSERT"))
            {
                statements.Add(ParseInsert(cursor));
            }
            else
            {
                cursor.Skip();
            }
        }

        return statements;
    }

    private static SqlInsertStatement ParseInsert(TokenCursor cursor)
    {
        cursor.TryTakeKeyword("INTO");
        string table = ParseObjectName(cursor);
        cursor.Expect(TokenKind.OpenParenthesis, "seznam sloupců v závorce (INSERT bez sloupců není podporován)");

        var columns = new List<string>();
        do
        {
            columns.Add(cursor.ExpectIdentifier("název sloupce"));
        }
        while (cursor.TryTake(TokenKind.Comma));
        cursor.Expect(TokenKind.CloseParenthesis, "')' za seznamem sloupců");

        if (!cursor.TryTakeKeyword("VALUES"))
        {
            throw cursor.Error("Podporován je pouze příkaz INSERT … VALUES");
        }

        var rows = new List<IReadOnlyList<object?>>();
        do
        {
            rows.Add(ParseRow(cursor, columns.Count));
        }
        while (cursor.TryTake(TokenKind.Comma));

        return new SqlInsertStatement(table, columns, rows);
    }

    private static string ParseObjectName(TokenCursor cursor)
    {
        string name = cursor.ExpectIdentifier("název tabulky");
        while (cursor.TryTake(TokenKind.Dot))
        {
            name = cursor.ExpectIdentifier("název tabulky");
        }

        return name;
    }

    private static List<object?> ParseRow(TokenCursor cursor, int columnCount)
    {
        int line = cursor.Line;
        cursor.Expect(TokenKind.OpenParenthesis, "'(' na začátku řádku hodnot");

        var values = new List<object?>();
        do
        {
            values.Add(ParseValue(cursor));
        }
        while (cursor.TryTake(TokenKind.Comma));
        cursor.Expect(TokenKind.CloseParenthesis, "')' na konci řádku hodnot");

        if (values.Count != columnCount)
        {
            throw new LegacyDataException(
                $"Řádek {line}: počet hodnot ({values.Count}) neodpovídá počtu sloupců ({columnCount}).");
        }

        return values;
    }

    private static object? ParseValue(TokenCursor cursor)
    {
        Token token = cursor.Take();
        switch (token.Kind)
        {
            case TokenKind.Text:
                return token.Value;
            case TokenKind.Number:
                return ParseNumber(token.Value);
            case TokenKind.Sign:
                Token number = cursor.Take();
                if (number.Kind != TokenKind.Number)
                {
                    throw cursor.Error("Za znaménkem je očekáváno číslo");
                }

                return ParseNumber(token.Value + number.Value);
            case TokenKind.Identifier when token.Value.Equals("NULL", StringComparison.OrdinalIgnoreCase):
                return null;
            case TokenKind.Identifier:
                SkipArguments(cursor);
                return new SqlComputedValue(token.Value.ToUpperInvariant());
            default:
                throw cursor.Error($"Neočekávaná hodnota '{token.Value}'");
        }
    }

    private static object ParseNumber(string text) =>
        long.TryParse(text, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out long whole)
            ? whole
            : decimal.Parse(text, NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture);

    private static void SkipArguments(TokenCursor cursor)
    {
        if (!cursor.TryTake(TokenKind.OpenParenthesis))
        {
            return;
        }

        int depth = 1;
        while (depth > 0)
        {
            Token token = cursor.Take();
            depth += token.Kind switch
            {
                TokenKind.OpenParenthesis => 1,
                TokenKind.CloseParenthesis => -1,
                _ => 0,
            };
        }
    }

    private static List<Token> Tokenize(string script)
    {
        var tokens = new List<Token>();
        int line = 1;
        int position = 0;
        while (position < script.Length)
        {
            char current = script[position];
            char next = position + 1 < script.Length ? script[position + 1] : '\0';

            if (current == '\n')
            {
                line++;
                position++;
            }
            else if (char.IsWhiteSpace(current) || current == '﻿')
            {
                position++;
            }
            else if (current == '-' && next == '-')
            {
                position = IndexOrEnd(script, '\n', position);
            }
            else if (current == '/' && next == '*')
            {
                int end = script.IndexOf("*/", position + 2, StringComparison.Ordinal);
                int stop = end < 0 ? script.Length : end + 2;
                line += script.AsSpan(position, stop - position).Count('\n');
                position = stop;
            }
            else if (current == '\'' || (current is 'N' or 'n' && next == '\''))
            {
                int start = current == '\'' ? position + 1 : position + 2;
                tokens.Add(new Token(TokenKind.Text, ReadQuoted(script, start, '\'', line, out position), line));
                line += script.AsSpan(start, position - start).Count('\n');
            }
            else if (current == '[')
            {
                tokens.Add(new Token(TokenKind.Identifier, ReadQuoted(script, position + 1, ']', line, out position), line));
            }
            else if (current == '"')
            {
                tokens.Add(new Token(TokenKind.Identifier, ReadQuoted(script, position + 1, '"', line, out position), line));
            }
            else if (char.IsAsciiDigit(current))
            {
                int start = position;
                while (position < script.Length && (char.IsAsciiDigit(script[position]) || script[position] == '.'))
                {
                    position++;
                }

                tokens.Add(new Token(TokenKind.Number, script[start..position], line));
            }
            else if (char.IsLetter(current) || current is '_' or '#' or '@')
            {
                int start = position;
                while (position < script.Length && (char.IsLetterOrDigit(script[position]) || script[position] is '_' or '#' or '@' or '$'))
                {
                    position++;
                }

                tokens.Add(new Token(TokenKind.Identifier, script[start..position], line));
            }
            else
            {
                tokens.Add(new Token(ClassifySymbol(current), current.ToString(), line));
                position++;
            }
        }

        return tokens;
    }

    private static TokenKind ClassifySymbol(char symbol) => symbol switch
    {
        '(' => TokenKind.OpenParenthesis,
        ')' => TokenKind.CloseParenthesis,
        ',' => TokenKind.Comma,
        '.' => TokenKind.Dot,
        '-' or '+' => TokenKind.Sign,
        _ => TokenKind.Other,
    };

    private static int IndexOrEnd(string script, char value, int start)
    {
        int index = script.IndexOf(value, start);
        return index < 0 ? script.Length : index;
    }

    /// <summary>
    /// Reads a quoted literal or identifier; the closing quote is escaped by doubling it (<c>''</c>, <c>]]</c>).
    /// </summary>
    private static string ReadQuoted(string script, int start, char closing, int line, out int end)
    {
        var builder = new StringBuilder();
        int position = start;
        while (position < script.Length)
        {
            char current = script[position];
            if (current != closing)
            {
                builder.Append(current);
                position++;
            }
            else if (position + 1 < script.Length && script[position + 1] == closing)
            {
                builder.Append(closing);
                position += 2;
            }
            else
            {
                end = position + 1;
                return builder.ToString();
            }
        }

        throw new LegacyDataException($"Řádek {line}: neukončený text nebo název (chybí {closing}).");
    }

    private enum TokenKind
    {
        Identifier,
        Text,
        Number,
        OpenParenthesis,
        CloseParenthesis,
        Comma,
        Dot,
        Sign,
        Other,
    }

    private readonly record struct Token(TokenKind Kind, string Value, int Line);

    private sealed class TokenCursor(List<Token> tokens)
    {
        private int _index;

        public bool IsAtEnd => _index >= tokens.Count;

        public int Line => IsAtEnd ? (tokens.Count == 0 ? 1 : tokens[^1].Line) : tokens[_index].Line;

        public void Skip() => _index++;

        public Token Take()
        {
            if (IsAtEnd)
            {
                throw Error("Neočekávaný konec skriptu");
            }

            return tokens[_index++];
        }

        public bool TryTake(TokenKind kind)
        {
            if (IsAtEnd || tokens[_index].Kind != kind)
            {
                return false;
            }

            _index++;
            return true;
        }

        public bool TryTakeKeyword(string keyword)
        {
            if (IsAtEnd
                || tokens[_index].Kind != TokenKind.Identifier
                || !tokens[_index].Value.Equals(keyword, StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            _index++;
            return true;
        }

        public void Expect(TokenKind kind, string expected)
        {
            if (!TryTake(kind))
            {
                throw Error($"Očekáváno: {expected}");
            }
        }

        public string ExpectIdentifier(string expected)
        {
            if (IsAtEnd || tokens[_index].Kind != TokenKind.Identifier)
            {
                throw Error($"Očekáváno: {expected}");
            }

            return tokens[_index++].Value;
        }

        public LegacyDataException Error(string message) => new($"Řádek {Line}: {message}.");
    }
}
