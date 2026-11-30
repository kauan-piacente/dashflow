# Dashflow — Analytics & ETL (`analytics-python`)

> Microserviço estatístico em **Python + FastAPI** responsável pela limpeza defensiva dos dados, padronização de categorias, geração de métricas descritivas/insights e gravação transacional dos lotes no PostgreSQL.

Documentação geral do projeto: [README.md](../README.md)

---

## Stack Tecnológico

| Biblioteca | Papel no Projeto |
| :--- | :--- |
| **FastAPI** (`>=0.115`) | Framework web para exposição dos endpoints HTTP do ETL |
| **Uvicorn** (`>=0.30`) | Servidor ASGI de execução (`uvicorn api:app`) |
| **Pydantic** | Validação automática do contrato JSON recebido (`Pedido`) |
| **pandas** (`>=2.2`) | Manipulação tabular (`DataFrame`), agrupamentos, explode de serviços e séries mensais |
| **NumPy** (`>=1.26`) | Base numérica e vetorial utilizada por pandas e SciPy |
| **SciPy** (`>=1.13`) | Cálculo estatístico de correlação (`pearsonr` e `spearmanr`) em `scipy.stats` |
| **SQLAlchemy** (`>=2.0`) | Pool de conexões, transações e execução SQL parametrizada |
| **psycopg (`psycopg[binary]`)** (`>=3.2`) | Driver nativo PostgreSQL v3 (`postgresql+psycopg`) |
| **python-dotenv** (`>=1.0`) | Carregamento de variáveis do arquivo `.env` (`config.py`) |
| **openpyxl** (`>=3.1`) | Leitura direta de arquivos `.xlsx` ao executar via linha de comando (`main.py`) |

---

## URLs e Endpoints

| Ambiente | Base URL | Health Check | Swagger UI | ReDoc |
| :--- | :--- | :--- | :--- | :--- |
| **Produção (Render)** | `https://<url-do-dashflow-analytics>.onrender.com` | `GET /saude` | `/docs` | `/redoc` |
| **Local (Uvicorn)** | `http://localhost:8000` | `http://localhost:8000/saude` | `http://localhost:8000/docs` | `http://localhost:8000/redoc` |

### Rotas Expostas (`api.py`)

| Método | Rota | Autenticação (`X-ETL-Key`) | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/saude` | Pública | Health check rápido; retorna `{"status": "ok"}`. |
| `POST` | `/etl` | Obrigatória se `ETL_API_KEY` definida | Recebe lote validado pelo Java, executa o pipeline completo, grava no PostgreSQL e devolve `loteId` + `estatisticas`. |
| `GET` | `/lotes` | Obrigatória se `ETL_API_KEY` definida | Lista os 20 lotes mais recentes em `upload_lote`. |
| `GET` | `/lotes/ultimo` | Obrigatória se `ETL_API_KEY` definida | Retorna metadados e estatísticas do último lote `PROCESSADO`. |
| `GET` | `/lotes/{lote_id}` | Obrigatória se `ETL_API_KEY` definida | Retorna metadados e estatísticas de um lote específico. |
| `DELETE` | `/lotes/{lote_id}` | Obrigatória se `ETL_API_KEY` definida | Exclui um lote e registros associados via cascata. |
| `POST` | `/testar` | Aberta (sem gravação) | Executa `limpeza.tratar` e `analise.calcular` em memória para testes sem persistência. |

---

## Pipeline e Ciclo de Vida do Lote

```mermaid
flowchart TD
    API["api.py (POST /etl: valida X-ETL-Key e modelo Pedido)"] --> MAIN["main.py (processar_lote: orquestra o fluxo)"]
    MAIN --> LOTE_INI["banco.py (criar_lote -> upload_lote com status PROCESSANDO)"]
    LOTE_INI --> LIMP["limpeza.py (tratar -> padroniza dados e separa tratado / rejeitadas)"]
    LIMP --> ANA["analise.py (calcular -> resumo, agrupamentos, série mensal e correlação)"]
    ANA --> INS["insights.py (gerar_insights -> frases em linguagem de negócio)"]
    INS --> ANA
    ANA --> SAVE["banco.py (gravar_resultado -> transação única no PostgreSQL)"]
    SAVE --> DB[("Neon / PostgreSQL: consultor, segmento, servico, cliente, contrato, estatistica_lote, upload_lote=PROCESSADO")]
    MAIN -.->|"Exceção no pipeline"| ERR["banco.py (marcar_erro -> upload_lote status=ERRO)"]
```

1. **Abertura do lote:** `banco.criar_lote` cria o registro em `upload_lote` com status `PROCESSANDO` antes do cálculo para garantir rastreabilidade mesmo em caso de falha.
2. **Processamento isolado em memória:** `limpeza.tratar`, `analise.calcular` e `insights.gerar_insights` transformam os dados e produzem o payload JSON.
3. **Gravação atômica:** `banco.gravar_resultado` abre uma única transação (`with engine.begin()`), faz *upsert* dos cadastros auxiliares (`consultor`, `segmento`, `servico`), insere `cliente` e `contrato`, grava o JSON consolidado em `estatistica_lote` e atualiza `upload_lote` para `PROCESSADO`. Se qualquer etapa falhar, `banco.marcar_erro` marca o lote como `ERRO`.

---

## Limpeza e Padronização (`limpeza.py`)

### Regras Aplicadas
* **Cabeçalhos (`_normalizar_coluna` + `ALIASES_COLUNAS`):** converte `camelCase` em `snake_case`, remove acentos e aceita sinônimos (ex.: `nomeEmpresa` → `nome_cliente`, `faturamento` → `faturamento_anual`, `estado` → `uf`).
* **Espaços e caracteres (`limpar_texto`):** remove espaços extras nas extremidades e colapsa múltiplos espaços internos em um único espaço; textos vazios viram `None`.
* **Capitalização com preposições (`titulo`):** aplica *Title Case* em consultores, cidades e nomes em caixa uniforme (> 3 caracteres), mantendo conectivos em minúsculo quando não iniciam a frase (`de`, `da`, `do`, `das`, `dos`, `e`).
* **Códigos, Níveis e UF:** `codigo_cliente`, `nivel_cliente` e `uf` são padronizados em maiúsculo (`uf` inválida ou diferente de 2 letras vira `None`).
* **Sinônimos de Segmento (`SEGMENTOS`):** remove acentos/pontuação e mapeia abreviações para os 6 segmentos oficiais:
  * `ind`, `industria`, `industrial` → `Indústria`
  * `com`, `comercio`, `comercial` → `Comércio`
  * `serv`, `servico`, `servicos` → `Serviços`
  * `saude` → `Saúde`
  * `edu`, `educacao` → `Educação`
  * `tec`, `ti`, `tecnologia` → `Tecnologia`
* **Serviços Contratados (`padronizar_servicos`):** divide listas separadas por `,` ou `;`, elimina duplicatas preservando a ordem e padroniza os nomes oficiais (`Internet Dedicada`, `Link Empresarial`, `Firewall`, `Backup`, `MPLS`, `Cloud`).
* **Datas (`parse_data`):** aceita formato ISO (`aaaa-mm-dd`) e brasileiro (`dd/mm/aaaa`), convertendo para `date`.
* **Valores Monetários (`parse_numero`):** remove `R$`, espaços normais e `\u00a0` (*nbsp*), distinguindo separador decimal/milhar brasileiro (`1.250.000,50`) e americano (`1,250,000.50`) para `float`.

### Exemplos Antes → Depois

| Campo | Entrada Bruta (Antes) | Saída Tratada (Depois) | Regra Aplicada |
| :--- | :--- | :--- | :--- |
| `codigo_cliente` | `" cli-042 "` | `"CLI-042"` | Trim + `.upper()` |
| `consultor` | `"  joão   DA  silva  "` | `"João da Silva"` | `limpar_texto` + `titulo` (preposição `da` minúscula) |
| `cidade` / `uf` | `"rio   DE janeiro"` / `"rj"` | `"Rio de Janeiro"` / `"RJ"` | `titulo` (preposição `de`) + `uf.upper()` |
| `segmento` | `"ti"` / `"IND"` / `"comercial"` | `"Tecnologia"` / `"Indústria"` / `"Comércio"` | Dicionário `SEGMENTOS` via `_simples()` |
| `servicos_contratados` | `"cloud; backup, CLOUD ; internet dedicada"` | `["Cloud", "Backup", "Internet Dedicada"]` | Split `[;,]`, mapeamento `SERVICOS` e deduplicação |
| `faturamento_anual` | `"R$ 1.250.000,50"` ou `"1,250,000.50"` | `1250000.5` | `parse_numero()` |
| `data_contratacao` | `"14/03/2025"` ou `"2025-03-14"` | `2025-03-14` | `parse_data()` |

### Regras de Descarte (Validação Defensiva)
Uma linha é separada para `rejeitadas` (com registro exato da linha e dos motivos) e não entra nas estatísticas nem no banco se violar qualquer regra:
1. Qualquer uma das **8 colunas obrigatórias** (`codigo_cliente`, `nome_cliente`, `consultor`, `segmento`, `nivel_cliente`, `faturamento_anual`, `servicos_contratados`, `data_contratacao`) estiver vazia ou inválida após conversão.
2. `segmento` não for reconhecido no mapa `SEGMENTOS`.
3. `nivel_cliente` estiver fora do conjunto `{"A", "B", "C"}`.
4. `faturamento_anual <= 0`.
5. `codigo_cliente` aparecer duplicado no lote (a primeira ocorrência permanece e as subsequentes são recusadas).

---

## Análise Estatística e Insights (`analise.py` e `insights.py`)

### Métricas Descritivas (`resumo` e agrupamentos)

| Métrica | Campo no JSON | Definição no Código (`analise.py`) |
| :--- | :--- | :--- |
| **Média** | `media` | Média aritmética de `faturamento_anual` (`serie.mean()`). |
| **Mediana** | `mediana` | Valor central (percentil 50%, `serie.median()`), menos sensível a *outliers*. |
| **Desvio Padrão** | `desvioPadrao` | Desvio padrão amostral (`serie.std(ddof=1)`) calculado quando `n > 1`. |
| **Amplitude** | `minimo` e `maximo` | Limites inferior (`serie.min()`) e superior (`serie.max()`), definindo a amplitude (`maximo - minimo`). |
| **Coeficiente de Variação** | `coeficienteVariacao` | Razão `desvio padrão / média` (3 casas decimais); mede dispersão relativa entre carteiras. |
| **Quartis** | `q1`, `mediana`, `q3` | Cortes de 25% (`quantile(0.25)`), 50% (`median`) e 75% (`quantile(0.75)`). |
| **Moda** | `segmentoMaisFrequente`, `nivelMaisFrequente`, `servicoMaisContratado` | Valor mais frequente em cada dimensão (`serie.dropna().mode()`). |

### Agrupamentos, Série Temporal e Insights
* **Dimensões agrupadas:** `porSegmento` (com contagem dos níveis A/B/C), `porNivel` (Distribuição por Nível de Cliente A/B/C), `porConsultor`, `porCidade`, `porServico` (contratos únicos, percentual de adesão e faturamento médio) e `topClientes` (top 5 por faturamento).
* **Série mensal (`porMes`):** agrupa contratações e receita por mês (`YYYY-MM`), preenche meses sem movimento com zero via `pd.period_range` e calcula o total `acumulado` de clientes.
* **Correlação → Linguagem de Negócio:** `analise._correlacao` calcula Pearson e Spearman entre `qtd_servicos` e `faturamento_anual` usando `scipy.stats`, e `insights.gerar_insights` converte esse sinal em recomendações acionáveis (por exemplo, oportunidade de *cross-sell* quando há relação positiva relevante), sem expor jargão estatístico técnico ao usuário final.

---

## Execução Local (API e Terminal)

```bash
cd analytics-python
copy .env.example .env
# Configure DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DB_SSLMODE e ETL_DEV=1 (local)

python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt

# 1. Testar conexão e aplicar database/schema.sql no banco
python testar_conexao.py

# 2. Subir a API FastAPI na porta 8000
uvicorn api:app --reload --port 8000
```

### Execução Direta do Pipeline via CLI (`main.py`)
```bash
# Processa amostras/clientes.json (ou outro .json / .csv / .xlsx) e imprime resumo no terminal
python main.py

# Executa e grava o lote completo no PostgreSQL configurado no .env
python main.py --gravar
```
