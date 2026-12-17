using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Quesera.Core.Interfaces;
using Quesera.Infrastructure.Repositories;

namespace Quesera.API.Security;

public class TenantResolutionMiddleware
{
    private readonly RequestDelegate _next;

    public TenantResolutionMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context, ITenantContext tenantContext, AuthYSeguridadRepository authRepo)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var userIdStr = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var empresaIdStr = context.User.FindFirstValue("empresa_id");
            var esSuperAdmin = string.Equals(context.User.FindFirstValue("es_superadmin"), "true", StringComparison.OrdinalIgnoreCase);

            if (int.TryParse(userIdStr, out var userId) && int.TryParse(empresaIdStr, out var tokenEmpresaId))
            {
                int? empresaOverride = null;
                if (esSuperAdmin && context.Request.Headers.TryGetValue("X-Tenant-Id", out var hdr) && int.TryParse(hdr.FirstOrDefault(), out var hdrEmpId))
                {
                    empresaOverride = hdrEmpId;
                }

                var sesion = await authRepo.GetSesionByIdAsync(userId, empresaOverride ?? tokenEmpresaId);
                if (sesion != null)
                {
                    tenantContext.SetTenant(sesion.EmpresaId, sesion.Id, sesion.EsSuperAdmin, sesion.RolCodigo, sesion.Permisos);
                }
            }
        }

        await _next(context);
    }
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public class RequirePermissionAttribute : Attribute, IAuthorizationFilter
{
    private readonly string _codigoPermiso;

    public RequirePermissionAttribute(string codigoPermiso) => _codigoPermiso = codigoPermiso;

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var tenant = context.HttpContext.RequestServices.GetRequiredService<ITenantContext>();
        if (!tenant.UsuarioId.HasValue)
        {
            context.Result = new UnauthorizedObjectResult(new { message = "Sesión no válida o expirada." });
            return;
        }

        if (tenant.EsSuperAdmin || string.Equals(tenant.RolCodigo, "SUPERADMIN", StringComparison.OrdinalIgnoreCase))
            return;

        if (!tenant.Permisos.Contains(_codigoPermiso))
        {
            context.Result = new ObjectResult(new { message = $"Permiso requerido: {_codigoPermiso}" }) { StatusCode = 403 };
        }
    }
}
