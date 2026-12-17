namespace Quesera.Core.Interfaces;

public interface ITenantContext
{
    int EmpresaId { get; }
    int? UsuarioId { get; }
    bool EsSuperAdmin { get; }
    string RolCodigo { get; }
    IReadOnlyCollection<string> Permisos { get; }
    void SetTenant(int empresaId, int? usuarioId, bool esSuperAdmin, string rolCodigo, IEnumerable<string> permisos);
}
