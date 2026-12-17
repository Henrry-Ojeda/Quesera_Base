using Quesera.Core.DTOs;

namespace Quesera.Core.Services;

public record EvaluacionLecheResult(string EstadoCodigo, List<string> AlertasFueraDeRango);

public record CalculoLoteResult(
    decimal KgEstimados,
    decimal RendimientoReal,
    decimal MermaKg,
    decimal CostoTotalUSD,
    decimal CostoPorKgUSD
);

public static class RendimientoYCostosCalculator
{
    public static EvaluacionLecheResult EvaluarCalidadLeche(AnalisisLecheCreateDto dto, ParametroLecheDto? p)
    {
        var alertas = new List<string>();
        if (p == null)
            return new EvaluacionLecheResult("OPTIMA", alertas);

        CheckRange("Acidez", dto.Acidez, p.AcidezMin, p.AcidezMax, alertas);
        CheckRange("Grasa", dto.Grasa, p.GrasaMin, p.GrasaMax, alertas);
        CheckRange("Sólidos", dto.Solidos, p.SolidosMin, p.SolidosMax, alertas);
        CheckRange("Densidad", dto.Densidad, p.DensidadMin, p.DensidadMax, alertas);
        CheckRange("Lactosa", dto.Lactosa, p.LactosaMin, p.LactosaMax, alertas);
        CheckRange("Temperatura", dto.Temperatura, p.TemperaturaMin, p.TemperaturaMax, alertas);
        CheckRange("Punto Congelación", dto.PuntoCongelacion, p.PuntoCongelacionMin, p.PuntoCongelacionMax, alertas);
        CheckRange("Cloruro", dto.Cloruro, p.CloruroMin, p.CloruroMax, alertas);
        CheckRange("Proteína", dto.Proteina, p.ProteinaMin, p.ProteinaMax, alertas);
        CheckRange("Agua Adicionada", dto.AguaAdicionada, p.AguaAdicionadaMin, p.AguaAdicionadaMax, alertas);

        if (!string.IsNullOrWhiteSpace(dto.Alcohol) &&
            dto.Alcohol.Contains("Positivo", StringComparison.OrdinalIgnoreCase))
        {
            alertas.Add("Prueba de Alcohol positiva");
            return new EvaluacionLecheResult("ACIDA", alertas);
        }

        if (dto.Acidez.HasValue && p.AcidezMax.HasValue && dto.Acidez.Value > p.AcidezMax.Value + 2m)
        {
            return new EvaluacionLecheResult("ACIDA", alertas);
        }

        return new EvaluacionLecheResult(alertas.Count == 0 ? "OPTIMA" : "NO_OPTIMA", alertas);
    }

    private static void CheckRange(string nombre, decimal? valor, decimal? min, decimal? max, List<string> alertas)
    {
        if (!valor.HasValue) return;
        if (min.HasValue && valor.Value < min.Value)
            alertas.Add($"{nombre} ({valor.Value}) debajo del mínimo ({min.Value})");
        if (max.HasValue && valor.Value > max.Value)
            alertas.Add($"{nombre} ({valor.Value}) sobre el máximo ({max.Value})");
    }

    public static CalculoLoteResult CalcularLote(
        decimal litrosUsados,
        decimal litrosPorUnidadEsperado,
        decimal kgReales,
        decimal costoLecheUSD,
        decimal costoInsumosUSD,
        decimal costoManoObraUSD,
        decimal costoOtrosUSD)
    {
        var factor = litrosPorUnidadEsperado > 0 ? litrosPorUnidadEsperado : 8.5m;
        var kgEstimados = Math.Round(litrosUsados / factor, 2);
        var costoTotal = Math.Round(costoLecheUSD + costoInsumosUSD + costoManoObraUSD + costoOtrosUSD, 2);

        decimal rendimientoReal = 0;
        decimal mermaKg = 0;
        decimal costoPorKg = 0;

        if (kgReales > 0)
        {
            rendimientoReal = Math.Round(litrosUsados / kgReales, 3);
            mermaKg = Math.Round(kgEstimados - kgReales, 2);
            costoPorKg = Math.Round(costoTotal / kgReales, 4);
        }
        else if (kgEstimados > 0)
        {
            costoPorKg = Math.Round(costoTotal / kgEstimados, 4);
        }

        return new CalculoLoteResult(kgEstimados, rendimientoReal, mermaKg, costoTotal, costoPorKg);
    }
}
