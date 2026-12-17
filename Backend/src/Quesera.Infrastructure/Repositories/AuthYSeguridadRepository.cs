using Dapper;
using Quesera.Core.DTOs;
using Quesera.Infrastructure.Data;

namespace Quesera.Infrastructure.Repositories;

public class AuthYSeguridadRepository
{
    private readonly IDbConnectionFactory _db;

    public AuthYSeguridadRepository(IDbConnectionFactory db) => _db = db;

    public async Task<List<EmpresaDto>> GetEmpresasPublicasAsync()
    {
        using var conn = _db.CreateConnection();
        var list = await conn.QueryAsync<EmpresaDto>(
            "SELECT Id, Codigo, Nombre, Rif, Direccion, Telefono, ColorPrimario, LogoUrl, Activo FROM dbo.TB_EMPRESAS WHERE Activo = 1 ORDER BY Id");
        return list.ToList();
    }

    public async Task<List<EmpresaDto>> GetAllEmpresasAsync()
    {
        using var conn = _db.CreateConnection();
        var list = await conn.QueryAsync<EmpresaDto>(
            "SELECT Id, Codigo, Nombre, Rif, Direccion, Telefono, ColorPrimario, LogoUrl, Activo FROM dbo.TB_EMPRESAS ORDER BY Id");
        return list.ToList();
    }

    public async Task<int> CrearEmpresaAsync(EmpresaCreateDto dto)
    {
        using var conn = _db.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();
        var empId = await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_EMPRESAS (Codigo, Nombre, Rif, Direccion, Telefono, ColorPrimario, Activo)
            OUTPUT INSERTED.Id
            VALUES (@Codigo, @Nombre, @Rif, @Direccion, @Telefono, @ColorPrimario, @Activo)", dto, tx);

        // Crear rol ADMIN base para la nueva empresa con todos los permisos
        var rolId = await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_ROLES (EmpresaId, Codigo, Nombre, Descripcion)
            OUTPUT INSERTED.Id
            VALUES (@EmpId, 'ADMIN', 'Administrador Planta', 'Gestión completa de la quesera')", new { EmpId = empId }, tx);

        await conn.ExecuteAsync(@"
            INSERT INTO dbo.TB_ROL_PERMISOS (RolId, PermisoId)
            SELECT @RolId, Id FROM dbo.TB_PERMISOS", new { RolId = rolId }, tx);

        // Parámetros de leche estándar para la nueva empresa
        await conn.ExecuteAsync(@"
            INSERT INTO dbo.TB_PARAMETROS_LECHE (
                EmpresaId, Nombre, EsPrincipal, AcidezMin, AcidezMax, GrasaMin, GrasaMax,
                SolidosMin, SolidosMax, DensidadMin, DensidadMax, TemperaturaMin, TemperaturaMax, KiloMin, KiloMax
            ) VALUES (@EmpId, 'Estándar Planta', 1, 14, 18, 3.2, 4.8, 8.2, 9.5, 1.028, 1.033, 4, 10, 7.5, 9.5)",
            new { EmpId = empId }, tx);

        tx.Commit();
        return empId;
    }

    public async Task<(UsuarioSesionDto? Usuario, string? Error)> ValidarCredencialesAsync(string email, string password, int? empresaSolicitadaId)
    {
        using var conn = _db.CreateConnection();
        var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT u.Id, u.EmpresaId, u.RolId, u.Nombre, u.Email, u.PasswordHash, u.EsSuperAdmin, u.Activo,
                   r.Codigo AS RolCodigo, r.Nombre AS RolNombre,
                   e.Nombre AS EmpresaNombre, e.Codigo AS EmpresaCodigo, e.ColorPrimario
            FROM dbo.TB_USUARIOS u
            INNER JOIN dbo.TB_ROLES r ON r.Id = u.RolId
            INNER JOIN dbo.TB_EMPRESAS e ON e.Id = u.EmpresaId
            WHERE LOWER(u.Email) = LOWER(@Email)", new { Email = email.Trim() });

        if (row == null) return (null, "Credenciales inválidas.");
        if (!(bool)row.Activo) return (null, "Usuario inactivo.");

        string storedHash = row.PasswordHash;
        bool validPassword = false;

        if (storedHash.StartsWith("SEED_PENDING_BCRYPT:", StringComparison.Ordinal))
        {
            var expected = storedHash.Substring("SEED_PENDING_BCRYPT:".Length);
            if (password == expected)
            {
                validPassword = true;
                var newHash = BCrypt.Net.BCrypt.HashPassword(password);
                await conn.ExecuteAsync("UPDATE dbo.TB_USUARIOS SET PasswordHash = @Hash WHERE Id = @Id",
                    new { Hash = newHash, Id = (int)row.Id });
            }
        }
        else
        {
            validPassword = BCrypt.Net.BCrypt.Verify(password, storedHash);
        }

        if (!validPassword) return (null, "Credenciales inválidas.");

        int empresaId = (int)row.EmpresaId;
        string empresaNombre = (string)row.EmpresaNombre;
        string empresaCodigo = (string)row.EmpresaCodigo;
        string colorPrimario = (string)row.ColorPrimario;
        bool esSuperAdmin = (bool)row.EsSuperAdmin;

        if (empresaSolicitadaId.HasValue && empresaSolicitadaId.Value != empresaId)
        {
            if (!esSuperAdmin)
                return (null, "El usuario no pertenece a la empresa seleccionada.");

            var targetEmp = await conn.QueryFirstOrDefaultAsync<EmpresaDto>(
                "SELECT Id, Codigo, Nombre, Rif, Direccion, Telefono, ColorPrimario, LogoUrl, Activo FROM dbo.TB_EMPRESAS WHERE Id = @Id AND Activo = 1",
                new { Id = empresaSolicitadaId.Value });
            if (targetEmp != null)
            {
                empresaId = targetEmp.Id;
                empresaNombre = targetEmp.Nombre;
                empresaCodigo = targetEmp.Codigo;
                colorPrimario = targetEmp.ColorPrimario;
            }
        }

        await conn.ExecuteAsync("UPDATE dbo.TB_USUARIOS SET UltimoAcceso = SYSDATETIME() WHERE Id = @Id", new { Id = (int)row.Id });

        var permisos = (await conn.QueryAsync<string>(@"
            SELECT p.Codigo
            FROM dbo.TB_ROL_PERMISOS rp
            INNER JOIN dbo.TB_PERMISOS p ON p.Id = rp.PermisoId
            WHERE rp.RolId = @RolId", new { RolId = (int)row.RolId })).ToList();

        var sesion = new UsuarioSesionDto(
            (int)row.Id, empresaId, empresaNombre, empresaCodigo, colorPrimario,
            (int)row.RolId, (string)row.RolCodigo, (string)row.RolNombre,
            (string)row.Nombre, (string)row.Email, esSuperAdmin, permisos);

        return (sesion, null);
    }

    public async Task<UsuarioSesionDto?> GetSesionByIdAsync(int usuarioId, int? empresaOverrideId)
    {
        using var conn = _db.CreateConnection();
        var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT u.Id, u.EmpresaId, u.RolId, u.Nombre, u.Email, u.EsSuperAdmin, u.Activo,
                   r.Codigo AS RolCodigo, r.Nombre AS RolNombre,
                   e.Nombre AS EmpresaNombre, e.Codigo AS EmpresaCodigo, e.ColorPrimario
            FROM dbo.TB_USUARIOS u
            INNER JOIN dbo.TB_ROLES r ON r.Id = u.RolId
            INNER JOIN dbo.TB_EMPRESAS e ON e.Id = u.EmpresaId
            WHERE u.Id = @Id AND u.Activo = 1", new { Id = usuarioId });

        if (row == null) return null;

        int empresaId = (int)row.EmpresaId;
        string empresaNombre = (string)row.EmpresaNombre;
        string empresaCodigo = (string)row.EmpresaCodigo;
        string colorPrimario = (string)row.ColorPrimario;
        bool esSuperAdmin = (bool)row.EsSuperAdmin;

        if (esSuperAdmin && empresaOverrideId.HasValue && empresaOverrideId.Value != empresaId)
        {
            var targetEmp = await conn.QueryFirstOrDefaultAsync<EmpresaDto>(
                "SELECT Id, Codigo, Nombre, Rif, Direccion, Telefono, ColorPrimario, LogoUrl, Activo FROM dbo.TB_EMPRESAS WHERE Id = @Id AND Activo = 1",
                new { Id = empresaOverrideId.Value });
            if (targetEmp != null)
            {
                empresaId = targetEmp.Id;
                empresaNombre = targetEmp.Nombre;
                empresaCodigo = targetEmp.Codigo;
                colorPrimario = targetEmp.ColorPrimario;
            }
        }

        var permisos = (await conn.QueryAsync<string>(@"
            SELECT p.Codigo
            FROM dbo.TB_ROL_PERMISOS rp
            INNER JOIN dbo.TB_PERMISOS p ON p.Id = rp.PermisoId
            WHERE rp.RolId = @RolId", new { RolId = (int)row.RolId })).ToList();

        return new UsuarioSesionDto(
            (int)row.Id, empresaId, empresaNombre, empresaCodigo, colorPrimario,
            (int)row.RolId, (string)row.RolCodigo, (string)row.RolNombre,
            (string)row.Nombre, (string)row.Email, esSuperAdmin, permisos);
    }

    public async Task<List<UsuarioListDto>> GetUsuariosAsync(int empresaId, bool esSuperAdmin)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            SELECT u.Id, u.EmpresaId, e.Nombre AS EmpresaNombre, u.RolId, r.Codigo AS RolCodigo, r.Nombre AS RolNombre,
                   u.Nombre, u.Email, u.EsSuperAdmin, u.Activo, u.UltimoAcceso
            FROM dbo.TB_USUARIOS u
            INNER JOIN dbo.TB_EMPRESAS e ON e.Id = u.EmpresaId
            INNER JOIN dbo.TB_ROLES r ON r.Id = u.RolId
            WHERE (@EsSuper = 1 OR u.EmpresaId = @EmpresaId)
            ORDER BY u.Id DESC";
        return (await conn.QueryAsync<UsuarioListDto>(sql, new { EmpresaId = empresaId, EsSuper = esSuperAdmin ? 1 : 0 })).ToList();
    }

    public async Task<int> CrearUsuarioAsync(UsuarioCreateDto dto)
    {
        using var conn = _db.CreateConnection();
        var hash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
        return await conn.ExecuteScalarAsync<int>(@"
            INSERT INTO dbo.TB_USUARIOS (EmpresaId, RolId, Nombre, Email, PasswordHash, EsSuperAdmin, Activo)
            OUTPUT INSERTED.Id
            VALUES (@EmpresaId, @RolId, @Nombre, @Email, @Hash, @EsSuperAdmin, @Activo)",
            new { dto.EmpresaId, dto.RolId, dto.Nombre, dto.Email, Hash = hash, dto.EsSuperAdmin, dto.Activo });
    }

    public async Task ActualizarUsuarioAsync(int id, UsuarioUpdateDto dto)
    {
        using var conn = _db.CreateConnection();
        if (!string.IsNullOrWhiteSpace(dto.Password))
        {
            var hash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_USUARIOS SET RolId = @RolId, Nombre = @Nombre, PasswordHash = @Hash, Activo = @Activo
                WHERE Id = @Id", new { Id = id, dto.RolId, dto.Nombre, Hash = hash, dto.Activo });
        }
        else
        {
            await conn.ExecuteAsync(@"
                UPDATE dbo.TB_USUARIOS SET RolId = @RolId, Nombre = @Nombre, Activo = @Activo
                WHERE Id = @Id", new { Id = id, dto.RolId, dto.Nombre, dto.Activo });
        }
    }

    public async Task<(List<RolDto> Roles, List<PermisoDto> Permisos)> GetMatrizPermisosAsync(int empresaId)
    {
        using var conn = _db.CreateConnection();
        var rolesRaw = (await conn.QueryAsync<dynamic>(
            "SELECT Id, EmpresaId, Codigo, Nombre, Descripcion, Activo FROM dbo.TB_ROLES WHERE EmpresaId = @EmpresaId ORDER BY Id",
            new { EmpresaId = empresaId })).ToList();
        var permisos = (await conn.QueryAsync<PermisoDto>(
            "SELECT Id, Modulo, Accion, Codigo, Descripcion FROM dbo.TB_PERMISOS ORDER BY Modulo, Id")).ToList();
        var asignaciones = (await conn.QueryAsync<(int RolId, int PermisoId)>(@"
            SELECT rp.RolId, rp.PermisoId
            FROM dbo.TB_ROL_PERMISOS rp
            INNER JOIN dbo.TB_ROLES r ON r.Id = rp.RolId
            WHERE r.EmpresaId = @EmpresaId", new { EmpresaId = empresaId })).ToList();

        var roles = rolesRaw.Select(r => new RolDto(
            (int)r.Id, (int)r.EmpresaId, (string)r.Codigo, (string)r.Nombre, (string?)r.Descripcion, (bool)r.Activo,
            asignaciones.Where(a => a.RolId == (int)r.Id).Select(a => a.PermisoId).ToList()
        )).ToList();

        return (roles, permisos);
    }

    public async Task TogglePermisoAsync(int empresaId, TogglePermisoDto dto)
    {
        using var conn = _db.CreateConnection();
        var rolValido = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) FROM dbo.TB_ROLES WHERE Id = @RolId AND EmpresaId = @EmpresaId",
            new { dto.RolId, EmpresaId = empresaId });
        if (rolValido == 0) throw new InvalidOperationException("Rol no pertenece a la empresa actual.");

        if (dto.Asignar)
        {
            await conn.ExecuteAsync(@"
                IF NOT EXISTS (SELECT 1 FROM dbo.TB_ROL_PERMISOS WHERE RolId = @RolId AND PermisoId = @PermisoId)
                INSERT INTO dbo.TB_ROL_PERMISOS (RolId, PermisoId) VALUES (@RolId, @PermisoId)", dto);
        }
        else
        {
            await conn.ExecuteAsync("DELETE FROM dbo.TB_ROL_PERMISOS WHERE RolId = @RolId AND PermisoId = @PermisoId", dto);
        }
    }
}
