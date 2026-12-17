using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Quesera.Core.DTOs;
using Quesera.Core.Interfaces;
using Quesera.Infrastructure.Repositories;

namespace Quesera.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthYSeguridadRepository _repo;
    private readonly IConfiguration _config;
    private readonly ITenantContext _tenant;

    public AuthController(AuthYSeguridadRepository repo, IConfiguration config, ITenantContext tenant)
    {
        _repo = repo;
        _config = config;
        _tenant = tenant;
    }

    [HttpGet("empresas")]
    [AllowAnonymous]
    public async Task<IActionResult> GetEmpresasPublicas()
    {
        var empresas = await _repo.GetEmpresasPublicasAsync();
        return Ok(empresas);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var (usuario, error) = await _repo.ValidarCredencialesAsync(req.Email, req.Password, req.EmpresaId);
        if (usuario == null)
            return Unauthorized(new { message = error ?? "Credenciales inválidas." });

        var token = GenerarJwt(usuario);
        var empresas = usuario.EsSuperAdmin
            ? await _repo.GetEmpresasPublicasAsync()
            : (await _repo.GetEmpresasPublicasAsync()).Where(e => e.Id == usuario.EmpresaId).ToList();

        return Ok(new LoginResponse(token, usuario, empresas));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        if (!_tenant.UsuarioId.HasValue) return Unauthorized();
        var sesion = await _repo.GetSesionByIdAsync(_tenant.UsuarioId.Value, _tenant.EmpresaId);
        if (sesion == null) return Unauthorized();
        var empresas = sesion.EsSuperAdmin
            ? await _repo.GetEmpresasPublicasAsync()
            : (await _repo.GetEmpresasPublicasAsync()).Where(e => e.Id == sesion.EmpresaId).ToList();
        return Ok(new { usuario = sesion, empresasDisponibles = empresas });
    }

    private string GenerarJwt(UsuarioSesionDto user)
    {
        var jwtKey = _config["Jwt:Key"] ?? Environment.GetEnvironmentVariable("JWT_KEY")
            ?? throw new InvalidOperationException("Jwt:Key no configurada.");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Name, user.Nombre),
            new("empresa_id", user.EmpresaId.ToString()),
            new("rol_codigo", user.RolCodigo),
            new("es_superadmin", user.EsSuperAdmin ? "true" : "false")
        };

        var hours = int.TryParse(_config["Jwt:ExpireHours"], out var h) ? h : 12;
        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"] ?? "QueseraAPI",
            audience: _config["Jwt:Audience"] ?? "QueseraWeb",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(hours),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
