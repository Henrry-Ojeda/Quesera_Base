using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Quesera.Core.Interfaces;

namespace Quesera.Infrastructure.Data;

public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}

public class SqlConnectionFactory : IDbConnectionFactory
{
    private readonly string _connectionString;

    public SqlConnectionFactory(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DB_PRO_QUESERA_BASE")
            ?? Environment.GetEnvironmentVariable("DB_PRO_QUESERA_BASE")
            ?? throw new InvalidOperationException("No se encontró la cadena de conexión DB_PRO_QUESERA_BASE.");
    }

    public IDbConnection CreateConnection() => new SqlConnection(_connectionString);
}

public class TenantContext : ITenantContext
{
    public int EmpresaId { get; private set; }
    public int? UsuarioId { get; private set; }
    public bool EsSuperAdmin { get; private set; }
    public string RolCodigo { get; private set; } = string.Empty;
    public IReadOnlyCollection<string> Permisos { get; private set; } = Array.Empty<string>();

    public void SetTenant(int empresaId, int? usuarioId, bool esSuperAdmin, string rolCodigo, IEnumerable<string> permisos)
    {
        EmpresaId = empresaId;
        UsuarioId = usuarioId;
        EsSuperAdmin = esSuperAdmin;
        RolCodigo = rolCodigo;
        Permisos = permisos.ToHashSet(StringComparer.OrdinalIgnoreCase);
    }
}
