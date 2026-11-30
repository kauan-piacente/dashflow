"""Análise estatística: calcula indicadores descritivos, agrupamentos, séries temporais e correlação.

Retorna um dicionário em camelCase pronto para ser serializado em JSON (valores NaN ou infinitos viram None).
"""
from __future__ import annotations

import math
from datetime import datetime, timezone

import pandas as pd
from scipy import stats as sp

from insights import gerar_insights
from limpeza import ResultadoTransformacao


def num(x, casas: int | None = 2):
    """Converte um valor numérico para float arredondado, trocando NaN ou infinito por None."""
    if x is None:
        return None
    try:
        f = float(x)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(f):
        return None
    return round(f, casas) if casas is not None else f


def _pct(parte, todo) -> float:
    """Calcula o percentual de uma parte em relação ao total com uma casa decimal."""
    return round(100 * parte / todo, 1) if todo else 0.0


def _pcts_fechados(valores: list[float], total: float) -> list[float]:
    """Distribui percentuais com 1 casa decimal garantindo soma exata de 100,0% (método do maior resto)."""
    if not valores or not total:
        return [0.0 for _ in valores]
    brutos = [(1000.0 * float(v)) / float(total) for v in valores]
    inteiros = [int(math.floor(b)) for b in brutos]
    faltam = 1000 - sum(inteiros)
    if faltam > 0:
        ordem = sorted(range(len(brutos)), key=lambda i: brutos[i] - inteiros[i], reverse=True)
        for idx in ordem[:faltam]:
            inteiros[idx] += 1
    elif faltam < 0:
        ordem = sorted(range(len(brutos)), key=lambda i: brutos[i] - inteiros[i])
        for idx in ordem[:-faltam]:
            if inteiros[idx] > 0:
                inteiros[idx] -= 1
    return [round(x / 10.0, 1) for x in inteiros]


def moda(serie: pd.Series):
    """Retorna o valor mais frequente da série (ou None caso esteja vazia)."""
    m = serie.dropna().mode()
    return None if m.empty else m.iloc[0]


def _resumo_serie(serie: pd.Series) -> dict:
    """Calcula as principais medidas estatísticas descritivas de uma série numérica."""
    n = int(serie.size)
    return {
        "clientes": n,
        "total": num(serie.sum()),
        "media": num(serie.mean()),
        "mediana": num(serie.median()),
        "desvioPadrao": num(serie.std(ddof=1)) if n > 1 else None,
        "minimo": num(serie.min()),
        "q1": num(serie.quantile(0.25)),
        "q3": num(serie.quantile(0.75)),
        "maximo": num(serie.max()),
    }


def _agrupar(df: pd.DataFrame, coluna: str, nome: str) -> list[dict]:
    """Agrupa os clientes por uma categoria (segmento, nível, consultor ou cidade) e calcula suas métricas."""
    saida = []
    sub = df.dropna(subset=[coluna])
    if sub.empty:
        return saida

    grupos = list(sub.groupby(coluna, sort=False))
    total_clientes = len(sub) if coluna == "cidade" else len(df)
    total_fat = float(sub["faturamento_anual"].sum() if coluna == "cidade" else df["faturamento_anual"].sum())

    qtds_clientes = [len(g) for _, g in grupos]
    somas_fat = [float(g["faturamento_anual"].sum()) for _, g in grupos]
    pcts_clientes = _pcts_fechados(qtds_clientes, total_clientes)
    pcts_fat = _pcts_fechados(somas_fat, total_fat)

    for (chave, g), pct_cli, pct_fat in zip(grupos, pcts_clientes, pcts_fat):
        r = _resumo_serie(g["faturamento_anual"])
        item = {
            nome: str(chave),
            "clientes": r["clientes"],
            "percentual": pct_cli,
            "percentualFaturamento": pct_fat,
            "faturamentoTotal": r["total"],
            "total": r["total"],
            "media": r["media"],
            "mediana": r["mediana"],
            "desvioPadrao": r["desvioPadrao"],
            "minimo": r["minimo"],
            "maximo": r["maximo"],
        }
        if coluna == "segmento" and "nivel_cliente" in g.columns:
            contagem_niveis = g["nivel_cliente"].value_counts()
            item["nivelA"] = int(contagem_niveis.get("A", 0))
            item["nivelB"] = int(contagem_niveis.get("B", 0))
            item["nivelC"] = int(contagem_niveis.get("C", 0))
        saida.append(item)
    return sorted(saida, key=lambda x: (-x["clientes"], x[nome]))


def _por_mes(df: pd.DataFrame) -> list[dict]:
    """Calcula o volume de contratações e o faturamento mês a mês, preenchendo meses sem movimento com zero."""
    if df.empty:
        return []
    por_mes = df.groupby("mes").agg(clientes=("codigo_cliente", "count"), faturamento=("faturamento_anual", "sum"))
    meses = pd.period_range(df["data_contratacao"].min(), df["data_contratacao"].max(), freq="M").strftime("%Y-%m")
    por_mes = por_mes.reindex(meses, fill_value=0)
    acumulado = por_mes["clientes"].cumsum()
    return [
        {"mes": m, "clientes": int(r.clientes), "faturamento": num(r.faturamento), "acumulado": int(acumulado[m])}
        for m, r in por_mes.iterrows()
    ]


def _por_servico(df: pd.DataFrame) -> list[dict]:
    """Calcula a adesão e o faturamento médio dos clientes para cada serviço oferecido."""
    longo = df[["codigo_cliente", "servicos", "faturamento_anual"]].explode("servicos").dropna(subset=["servicos"])
    total = len(df)
    saida = [
        {
            "servico": str(nome),
            "contratos": int(g["codigo_cliente"].nunique()),
            "percentual": _pct(g["codigo_cliente"].nunique(), total),
            "faturamentoMedio": num(g["faturamento_anual"].mean()),
        }
        for nome, g in longo.groupby("servicos")
    ]
    return sorted(saida, key=lambda x: (-x["contratos"], x["servico"]))


def _correlacao(df: pd.DataFrame) -> dict:
    """Mede a correlação (Pearson e Spearman) entre a quantidade de serviços contratados e o faturamento anual."""
    x, y = df["qtd_servicos"].astype(float), df["faturamento_anual"].astype(float)
    base = {"pearson": None, "p": None, "n": int(len(df)), "spearman": None, "spearmanP": None, "interpretacao": None}
    if len(df) < 3 or x.nunique() < 2 or y.nunique() < 2:
        return base
    r, p = sp.pearsonr(x, y)
    rho, p_rho = sp.spearmanr(x, y)
    if p >= 0.05 or abs(r) < 0.1:
        interpretacao = "Sem correlação estatisticamente significativa entre a quantidade de serviços e o faturamento."
    else:
        forca = "forte" if abs(r) >= 0.7 else "moderada" if abs(r) >= 0.4 else "fraca"
        interpretacao = f"Correlação {forca} {'positiva' if r > 0 else 'negativa'} entre a quantidade de serviços e o faturamento."
    base.update({
        "pearson": num(r, 3),
        "p": num(p, 6),
        "spearman": num(rho, 3),
        "spearmanP": num(p_rho, 6),
        "interpretacao": interpretacao,
    })
    return base


def calcular(res: ResultadoTransformacao, linhas_recebidas: int) -> dict:
    """Consolida todas as análises estatísticas, indicadores de qualidade e frases de insights do lote."""
    df = res.tratado
    if df.empty:
        raise ValueError("Não há clientes válidos para calcular estatísticas.")
    fat = df["faturamento_anual"]
    r = _resumo_serie(fat)

    por_segmento = _agrupar(df, "segmento", "segmento")
    por_nivel = _agrupar(df.sort_values("nivel_cliente"), "nivel_cliente", "nivel")
    por_nivel.sort(key=lambda x: x["nivel"])
    por_consultor = _agrupar(df, "consultor", "consultor")
    por_cidade = _agrupar(df, "cidade", "cidade")
    por_servico = _por_servico(df)
    por_mes = _por_mes(df)
    correlacao = _correlacao(df)

    resumo = {
        "totalClientes": r["clientes"],
        "faturamentoTotal": r["total"],
        "media": r["media"],
        "mediana": r["mediana"],
        "desvioPadrao": r["desvioPadrao"],
        "minimo": r["minimo"],
        "maximo": r["maximo"],
        "q1": r["q1"],
        "q3": r["q3"],
        "segmentoMaisFrequente": moda(df["segmento"]),
        "nivelMaisFrequente": moda(df["nivel_cliente"]),
        "servicoMaisContratado": moda(df["servicos"].explode()),
        "totalContratos": int(df["qtd_servicos"].sum()),
        "totalSegmentos": int(df["segmento"].nunique()),
        "mediaServicosPorCliente": num(df["qtd_servicos"].mean()),
        "coeficienteVariacao": num(fat.std(ddof=1) / fat.mean(), 3) if len(fat) > 1 and fat.mean() else None,
        "consultores": int(df["consultor"].nunique()),
        "cidadesAtendidas": int(df["cidade"].dropna().nunique()),
    }
    top = df.sort_values("faturamento_anual", ascending=False).head(5)
    recebidas_total = max(int(linhas_recebidas), len(df) + len(res.rejeitadas))

    return {
        "geradoEm": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "resumo": resumo,
        "porSegmento": por_segmento,
        "porNivel": por_nivel,
        "porConsultor": por_consultor,
        "porCidade": por_cidade,
        "porServico": por_servico,
        "porMes": por_mes,
        "correlacao": correlacao,
        "topClientes": [
            {
                "codigo": x.codigo_cliente,
                "nome": x.nome_cliente,
                "segmento": x.segmento,
                "nivel": x.nivel_cliente,
                "faturamento": num(x.faturamento_anual),
                "cidade": x.cidade if isinstance(x.cidade, str) else None,
                "uf": x.uf if isinstance(x.uf, str) else None,
            }
            for x in top.itertuples()
        ],
        "qualidade": {
            "linhasRecebidas": recebidas_total,
            "linhasValidas": int(len(df)),
            "linhasInvalidas": max(0, int(recebidas_total - len(df))),
            "correcoesSegmento": res.padronizacoes["segmento"],
            "correcoesConsultor": res.padronizacoes["consultor"],
            "correcoesNivel": res.padronizacoes["nivel_cliente"],
            "segmentosOriginais": res.segmentos_originais,
            "avisos": res.avisos,
            "rejeitadasEtl": [
                {"linha": int(r.linha), "codigo": r.codigo_cliente, "nome": r.nome_cliente, "motivo": r.motivo}
                for r in res.rejeitadas.itertuples()
            ],
        },
        "insights": gerar_insights(resumo, por_segmento, por_nivel, por_consultor, por_servico, por_mes, correlacao),
    }
