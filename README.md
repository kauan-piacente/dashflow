# Dashflow

> Transformando Planilhas Excel e CSV em inteligência de negócios.

## 🚀 Sobre o Dashflow
O **Dashflow** é um sistema completo focado no tratamento, organização e análise de dados comerciais. Ele integra três camadas de forma sincronizada sobre um banco PostgreSQL compartilhado:

```
Frontend (Vue 3 + Pinia, :5173)
   │  Proxy /api -> HTTP + JWT (Bearer)
   ▼
Backend (Java Spring Boot, :8080)
   │  Revalidação + HTTP POST /etl (X-ETL-Key opcional)
   ▼
Analytics (Python FastAPI + Pandas/SciPy, :8000)
   │  Limpeza, padronização, estatística e insights
   ▼
Banco de Dados (PostgreSQL)
   └─ usuarios, upload_lote, cliente, consultor, segmento, servico, contrato, estatistica_lote
```

---

## ✨ Funcionalidades Integradas
*   **Autenticação e Perfil (Vue ↔ Spring Boot):** Cadastro, login com JWT, recuperação de senha, atualização de perfil e alteração de senha.
*   **Upload e Pipeline ETL (Vue → Spring Boot → Python → PostgreSQL):** Leitura de planilhas `.xlsx`, `.xls` e `.csv` no navegador, pré-validação e relatório em PDF, revalidação no backend Java (`POST /api/uploads/validadas`) e processamento estatístico completo no serviço Python (`POST /etl`).
*   **Dashboard e Insights Dinâmicos:** Consumo direto das métricas salvas em `estatistica_lote` (`GET /api/uploads/ultimo`, `GET /api/uploads/{id}`), exibindo KPIs, evolução mensal, serviços mais contratados, distribuição ABC, cruzamento Segmento × Nível, correlação Pearson/Spearman, top clientes e frases de insights.
*   **Histórico de Lotes:** Consulta e exclusão de lotes processados (`GET /api/uploads/lotes` e `DELETE /api/uploads/{id}`), com alternância entre planilhas analisadas.

---

## 🛠️ Stack Tecnológico
*   **Frontend (`frontend-vue/`):** Vue 3, Vite, Pinia, Vue Router, Axios, Tailwind CSS, SheetJS (`xlsx`) e jsPDF.
*   **Backend (`backend-java/`):** Java 21, Spring Boot 4, Spring Security (JWT), Spring Data JPA e JDBC.
*   **Análise de Dados (`analytics-python/`):** Python 3.11+, FastAPI, Uvicorn, Pandas, NumPy, SciPy e SQLAlchemy (`psycopg`).
*   **Banco de Dados (`database/schema.sql`):** PostgreSQL.

---

## ⚙️ Como Executar Localmente

### Pré-requisitos
*   **Node.js** 20+
*   **Java JDK 21**
*   **Python 3.11+**
*   **PostgreSQL** (local, Azure ou Neon)

### 1. Banco de Dados (PostgreSQL)
Crie o banco (padrão `data-wize`) ou configure as credenciais nos arquivos `.env` / `application.properties`. As tabelas em `database/schema.sql` são criadas automaticamente na primeira execução do Python (`banco.garantir_schema`) e do Java (`EtlSchemaInitializer` + Hibernate).

### 2. Serviço de Análise em Python (Porta 8000)
```bash
cd analytics-python
copy .env-example .env   # ajuste DB_HOST, DB_NAME, DB_USER, DB_PASSWORD e DB_SSLMODE
pip install -r requirements.txt
uvicorn api:app --reload --port 8000
```
*   Verificação rápida: `http://localhost:8000/saude` e `http://localhost:8000/docs`

### 3. Backend Java Spring Boot (Porta 8080)
```bash
cd backend-java
# Ajuste src/main/resources/application.properties (ou variáveis DB_URL, DB_USER, DB_PASSWORD, ETL_URL)
.\mvnw.cmd spring-boot:run
```
*   O administrador inicial é criado automaticamente conforme `app.admin.email` e `app.admin.senha`.

### 4. Frontend Vue 3 (Porta 5173)
```bash
cd frontend-vue
npm install
npm run dev
```
*   Acesse `http://localhost:5173` — o proxy do Vite encaminha `/api` automaticamente para `http://localhost:8080`.
