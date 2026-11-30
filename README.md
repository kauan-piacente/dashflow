# Dashflow

> Plataforma completa de tratamento, validação e inteligência comercial a partir de planilhas Excel (`.xlsx`, `.xls`) e CSV (`.csv`).

## Sobre o Projeto

O **Dashflow** transforma planilhas operacionais de clientes em indicadores executivos, distribuição por nível de cliente (A/B/C), série histórica mensal e recomendações de negócio. O sistema é organizado em **três camadas desacopladas** conectadas a um banco **PostgreSQL (Neon)** compartilhado:

| Pasta | Responsabilidade | Documentação |
| :--- | :--- | :--- |
| [`frontend-vue/`](./frontend-vue/) | Interface web (SPA Vue 3): autenticação, leitura e pré-validação de planilhas no navegador, geração de PDF, dashboards, insights, histórico e gestão de contas. | [frontend-vue/README.md](./frontend-vue/README.md) |
| [`backend-java/`](./backend-java/) | API REST (Spring Boot): autenticação stateless com JWT, controle de acesso (RBAC), revalidação *server-side* dos dados e orquestração segura para o serviço de ETL. | [backend-java/README.md](./backend-java/README.md) |
| [`analytics-python/`](./analytics-python/) | Microserviço estatístico (FastAPI): limpeza defensiva, padronização de categorias/datas/moedas, cálculos descritivos, geração de insights e gravação transacional dos dados analíticos. | [analytics-python/README.md](./analytics-python/README.md) |
| [`database/`](./database/) | Schema SQL compartilhado (`database/schema.sql`) com as tabelas de usuários, lotes, cadastros auxiliares, clientes, contratos e estatísticas consolidadas. | [database/schema.sql](./database/schema.sql) |

---

## Arquitetura e Comunicação com o Banco

```mermaid
flowchart LR
    U["Usuário (Navegador)"] -->|HTTPS| FE["frontend-vue (Netlify / Vite :5173)"]
    FE -->|"HTTP JSON + JWT Bearer (/api/*)"| BE["backend-java (Render / Spring Boot :8080)"]
    BE -->|"POST /etl + X-ETL-Key"| PY["analytics-python (Render / FastAPI :8000)"]

    BE -->|"JPA / Hibernate (grava usuarios e token_recuperacao_senha)"| DB[("Neon / PostgreSQL")]
    BE -->|"JdbcTemplate (consulta e exclui upload_lote / estatistica_lote)"| DB
    PY -->|"SQLAlchemy + psycopg (grava lotes, clientes, contratos e estatistica_lote)"| DB
```

### Divisão de Responsabilidades no Banco (Neon / PostgreSQL)
* **`backend-java`** grava exclusivamente dados de acesso e segurança (`usuarios` e `token_recuperacao_senha`) e realiza apenas leitura e exclusão em cascata de lotes (`upload_lote`, `estatistica_lote`).
* **`analytics-python`** é o único serviço que grava as tabelas analíticas do negócio (`upload_lote`, `consultor`, `segmento`, `servico`, `cliente`, `contrato`, `estatistica_lote`).
* **`frontend-vue`** nunca se conecta diretamente ao banco de dados nem ao serviço Python; toda comunicação passa pelo back-end Java.

---

## URLs de Produção

| Serviço | Plataforma | URL | Verificação / Documentação |
| :--- | :--- | :--- | :--- |
| **Front-end (Vue 3)** | Netlify | `https://dashflow-tygq.netlify.app` | Aplicação web (SPA) |
| **Back-end (Spring Boot)** | Render (Docker) | `https://<dashflow-backend>.onrender.com` | Health check: `/api/public` |
| **Analytics ETL (FastAPI)** | Render (Python) | `https://<dashflow-analytics>.onrender.com` | Health check: `/saude` • Swagger: `/docs` • ReDoc: `/redoc` |
| **Banco de Dados** | Neon | PostgreSQL gerenciado (`neondb`, `sslmode=require`) | Schema em `database/schema.sql` |

> **Observação sobre plano gratuito (Render):** serviços web podem hibernar após inatividade e levar alguns segundos para responder na primeira requisição (*cold start*).

---

## Ordem para Rodar Localmente

### Pré-requisitos
* **PostgreSQL** local ou conta na **Neon**
* **Python 3.11+**
* **Java JDK 21**
* **Node.js 20+** (em produção no Netlify utiliza Node 22)

---

### 1. Banco de Dados (Neon / PostgreSQL) + Serviço Python (`:8000`)

Inicie pelo banco e pelo serviço Python para garantir que o schema completo (`database/schema.sql`) esteja aplicado e a rota `/etl` pronta para receber envios do Java.

```bash
cd analytics-python
copy .env.example .env
# Preencha DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DB_SSLMODE e ETL_DEV=1 (local)

python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt

# Testa a conexão e cria/atualiza as tabelas de database/schema.sql
python testar_conexao.py

# Sobe a API FastAPI na porta 8000
uvicorn api:app --reload --port 8000
```

* Health check local: `http://localhost:8000/saude`
* Swagger UI local: `http://localhost:8000/docs`

---

### 2. Back-end Java Spring Boot (`:8080`)

Com o banco e o Python no ar, use o perfil `dev` (`SPRING_PROFILES_ACTIVE=dev`) ou configure as sobrescritas locais em `backend-java/src/main/resources/application-local.properties` (arquivo ignorado pelo Git) ou via variáveis de ambiente (`DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `ETL_URL`, `ETL_KEY`, `CORS_ORIGINS`):

```bash
cd backend-java
set SPRING_PROFILES_ACTIVE=dev
.\mvnw.cmd spring-boot:run
```

* Na inicialização, `EtlSchemaInitializer` garante `upload_lote`/`estatistica_lote` e `AdminInicial` cria o usuário administrador inicial (`APP_ADMIN` / `app.admin.*`) caso ainda não exista no banco.
* Verificação local: `http://localhost:8080/api/public`

---

### 3. Front-end Vue 3 (`:5173`)

Por fim, suba a interface web. Em desenvolvimento, o servidor Vite faz proxy automático das chamadas `/api` para `http://localhost:8080`:

```bash
cd frontend-vue
npm install
npm run dev
```

* Acesse `http://localhost:5173` no navegador.
* Para apontar para um back-end remoto em testes locais, crie `frontend-vue/.env.local` a partir de `.env.example` definindo `VITE_API_URL`.
