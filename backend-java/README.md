# Dashflow — Back-end (`backend-java`)

> API REST em **Java 21 + Spring Boot** responsável por autenticação, controle de acesso, revalidação *server-side* de planilhas e integração segura com o serviço de análise estatística em Python.

Documentação geral do projeto: [README.md](../README.md)

---

## Stack Tecnológico e Deploy

| Tecnologia | Versão / Papel no Projeto |
| :--- | :--- |
| **Java** | `21` (Eclipse Temurin JDK/JRE Alpine no Docker) |
| **Spring Boot** | `4.1.1` (`spring-boot-starter-parent`) |
| **Spring Web MVC** | Exposição dos endpoints REST em `/api/*` (`spring-boot-starter-webmvc`) |
| **Spring Security** | Segurança *stateless*, CORS, BCrypt e `@EnableMethodSecurity` (`@PreAuthorize`) |
| **Spring Data JPA / Hibernate** | Persistência das entidades de autenticação (`Usuario` e `TokenRecuperacaoSenha`) |
| **Bean Validation** | Validação declarativa (`@Valid`, `@NotBlank`, etc.) nos DTOs de entrada |
| **JJWT** | `0.12.6` (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`) para emissão e verificação de JWT (HMAC-SHA256) |
| **JDBC PostgreSQL** | Driver `org.postgresql` + `JdbcTemplate` para leitura e remoção de lotes analíticos |
| **Docker** | Build multi-stage em [`Dockerfile`](./Dockerfile) com `-XX:MaxRAMPercentage=75.0` |

* **URL de Produção (Render):** `https://<url-do-dashflow-backend>.onrender.com`
* **Health Check:** `GET /api/public` → `{"mensagem": "Rota pública"}`

---

## Endpoints da API

### Rotas Públicas
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/auth/cadastro` | Cadastra novo usuário (inicia com `status = PENDENTE` e perfil `USER`). Retorna `201 Created`. |
| `POST` | `/api/auth/login` | Valida credenciais (`APROVADO` obrigatório) e retorna o token JWT + dados do usuário. |
| `POST` | `/api/auth/esqueci-senha` | Gera código temporário de recuperação (15 min, salvo com hash BCrypt). |
| `POST` | `/api/auth/redefinir-senha` | Valida o código de recuperação e redefine a senha do usuário. |
| `GET` | `/api/public` | Health check público da API (`/api/publico` também é liberado no `SecurityConfig`). |

### Rotas Autenticadas (JWT `Authorization: Bearer <token>`)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Retorna os dados do usuário autenticado (`UsuarioResponse`). |
| `PUT` | `/api/auth/me` | Atualiza perfil (nome, telefone, matrícula/turma) e renova o JWT. |
| `PUT` | `/api/auth/senha` | Altera a senha após validar a senha atual. |
| `GET` | `/api/privado` | Rota de verificação rápida de token JWT válido. |
| `POST` | `/api/clientes/validar` | Valida e normaliza uma lista de `ClienteDTO` sem persistir no banco. |
| `POST` | `/api/uploads/validadas` | Revalida todas as linhas no servidor e encaminha o lote válido ao ETL Python (`201 Created`). |
| `GET` | `/api/uploads/saude` | Verifica conectividade da API Java e do microserviço Python (`/saude`). |
| `GET` | `/api/uploads/lotes` | Lista os últimos 20 lotes em `upload_lote` ordenados por data de envio. |
| `GET` | `/api/uploads/ultimo` | Retorna metadados e JSON consolidado de `estatistica_lote` do último lote `PROCESSADO`. |
| `GET` | `/api/uploads/{id}` | Retorna metadados e estatísticas de um lote específico pelo ID. |
| `DELETE` | `/api/uploads/{id}` | Remove um lote em `upload_lote` (e seus clientes, contratos e estatísticas via `CASCADE`). |

### Rotas Administrativas (`ADMIN`)
| Método | Rota | Regra | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/usuarios` | `@PreAuthorize("hasRole('ADMIN')")` | Lista usuários com filtro opcional `?status=PENDENTE` (`APROVADO`, `BLOQUEADO`). |
| `PATCH` | `/api/admin/usuarios/{id}/status` | `@PreAuthorize("hasRole('ADMIN')")` | Aprova ou bloqueia um usuário (`{"status": "APROVADO"}`). |

---

## Funções e Regra de Ouro

### 1. Autenticação, Autorização e Orquestração
* Emissão e validação de JWT assinados com HMAC-SHA256 (`JwtService` + `JwtAuthenticationFilter`).
* Senhas e códigos de recuperação sempre armazenados com **BCrypt** (`BCryptPasswordEncoder`), nunca em texto plano.
* A cada requisição protegida, o filtro verifica no banco se o usuário ainda existe e se permanece com `StatusUsuario.APROVADO` — usuários bloqueados ou pendentes perdem acesso imediatamente, mesmo com token ainda válido no navegador.
* Orquestração do pipeline de upload: recebe o payload validado pelo front-end, aplica novas checagens e envia os registros válidos ao Python (`PythonEtlService`) via HTTP `POST /etl` com o cabeçalho `X-ETL-Key`.

### 2. Regra de Ouro da Persistência
* **O Back-end Java grava apenas `Usuario` e `TokenRecuperacaoSenha`** (tabelas `usuarios` e `token_recuperacao_senha` via Spring Data JPA / Hibernate).
* **Todos os dados analíticos e lotes** (`upload_lote`, `consultor`, `segmento`, `servico`, `cliente`, `contrato`, `estatistica_lote`) são gravados exclusivamente pelo microserviço **`analytics-python`**.
* Para dashboards e histórico, o `UploadService` atua via `JdbcTemplate` apenas consultando (`SELECT`) e excluindo lotes (`DELETE FROM upload_lote`, removendo registros dependentes em cascata) — além de garantir na inicialização (`EtlSchemaInitializer`) que `upload_lote` e `estatistica_lote` existam caso nenhuma planilha tenha sido enviada ainda.

### 3. Princípio *Never Trust the Client*
Embora o front-end já valide a planilha antes do envio para melhorar a experiência do usuário, qualquer requisição HTTP pode ser forjada fora do navegador. Por isso, o servidor **nunca confia no cliente**:
* `UploadService` verifica limite máximo de linhas (`app.upload.max-linhas`) e sanitiza o nome do arquivo (`nomeSeguro`).
* `ClienteValidacaoService` reexecuta todas as regras linha a linha (colunas obrigatórias, regex de `codigo_cliente` e `uf`, segmento conhecido via `Padronizacao`, nível em `{A, B, C}`, faturamento positivo dentro do limite, data válida a partir de 1990 e não futura, serviços não vazios e detecção de duplicidades) antes de repassar qualquer dado ao Python.

---

## Arquitetura e Padrões de Projeto

### Pacotes (`com.senai.backend_java`)

```text
backend-java/src/main/java/com/senai/backend_java/
├── BackendJavaApplication.java   # Ponto de entrada Spring Boot + @ConfigurationPropertiesScan
├── config/                       # Propriedades, segurança HTTP, exceção base e bootstrappers
├── controllers/                  # Endpoints REST (@RestController) e handler global de erros
├── dto/                          # Contratos de entrada e saída (records imutáveis + @Valid)
├── models/                       # Entidades JPA e enums de domínio
├── repositories/                 # Interfaces Spring Data JPA
├── security/                     # Emissão/validação de JWT e filtro OncePerRequestFilter
└── services/                     # Regras de negócio, validações, ETL HTTP client e JdbcTemplate
```

### Fluxo de Requisição

```mermaid
flowchart TD
    REQ["Requisição HTTP (/api/*)"] --> FILT["JwtAuthenticationFilter (valida Bearer JWT + status APROVADO)"]
    FILT --> SEC["SecurityConfig (stateless, CORS, permissões por rota)"]
    SEC --> CTRL["Controller (@RestController + @Valid DTO)"]
    CTRL --> SVC["Service (regras de negócio e validação server-side)"]

    SVC -->|"Autenticação / Usuários"| JPA["UsuarioRepository / TokenRecuperacaoSenhaRepository (JPA)"]
    SVC -->|"Consulta / Exclusão de lotes"| JDBC["JdbcTemplate (upload_lote / estatistica_lote)"]
    SVC -->|"Envio de planilha validada"| ETL["PythonEtlService (HTTP POST /etl + X-ETL-Key)"]

    JPA --> DB[("Neon / PostgreSQL")]
    JDBC --> DB
    ETL --> PY["analytics-python (FastAPI)"]

    CTRL -.->|"MethodArgumentNotValidException"| ERR["ErroHandler (@RestControllerAdvice -> JSON padronizado)"]
    SVC -.->|"ApiException / IllegalArgumentException"| ERR
```

### Decisões de Implementação
* **Injeção de dependências por construtor:** todos os controllers, filters e services recebem suas dependências via construtor em campos `final`, eliminando injeção por campo e facilitando testes unitários.
* **DTOs com Java `record`:** contratos imutáveis e concisos (`LoginRequest`, `CadastroRequest`, `LoginResponse`, `UsuarioResponse`, `AlterarSenhaRequest`, `AtualizarPerfilRequest`, `SolicitarRecuperacaoRequest`, `RedefinirSenhaRequest`, `UploadDTO.EnvioValidadasRequest`, `UploadDTO.LinhaEnvio`, `UsuarioAdminController.AlterarStatusRequest`), nunca expondo diretamente entidades com `senhaHash`.
* **Tratamento centralizado de erros (`ErroHandler`):** `@RestControllerAdvice` converte `MethodArgumentNotValidException` (400 com campo e erro), `IllegalArgumentException` (400) e `ApiException` (status HTTP específico: 401, 403, 404, 422, 502, 503) em JSON consistente `{ "mensagem": "..." }` sem vazar *stack traces*.
* **Configuração tipada:** `AppProperties` (`@ConfigurationProperties(prefix = "app")`) mapeia `jwt`, `cors`, `admin`, `upload` e `etl` com segurança de tipos.

---

## Mapa de Classes

| Pacote | Classes | Papel |
| :--- | :--- | :--- |
| **`controllers`** | `AuthController`, `UsuarioAdminController`, `UploadController`, `ClienteValidacaoController`, `ErroHandler` | Exposição das rotas REST e tratamento global de exceções |
| **`services`** | `AuthService`, `UsuarioService`, `UploadService`, `PythonEtlService`, `ClienteValidacaoService`, `Colunas`, `Padronizacao`, `ClienteService`, `ConsultorService` | Regras de autenticação/contas, validação *server-side*, leitura JDBC de lotes e cliente HTTP para o ETL Python |
| **`repositories`** | `UsuarioRepository`, `TokenRecuperacaoSenhaRepository`, `ClienteRepository`, `ConsultorRepository` | Persistência via Spring Data JPA |
| **`models`** | `Usuario`, `TokenRecuperacaoSenha`, `Profile`, `StatusUsuario`, `Cliente`, `Consultor`, `Contrato`, `Insight`, `Segmento`, `Servico`, `Telemetria`, `NivelCliente`, `StatusCliente`, `StatusContrato`, `StatusTelemetria`, `TipoEvento` | Entidades JPA e enumerações de domínio |
| **`dto`** | `LoginRequest`, `LoginResponse`, `CadastroRequest`, `UsuarioResponse`, `AtualizarPerfilRequest`, `AlterarSenhaRequest`, `SolicitarRecuperacaoRequest`, `RedefinirSenhaRequest`, `ClienteDTO`, `UploadDTO` | Contratos de entrada/saída (`record`) com Bean Validation |
| **`security`** | `JwtService`, `JwtAuthenticationFilter` | Assinatura/verificação HMAC-SHA256 e preenchimento do `SecurityContextHolder` |
| **`config`** | `SecurityConfig`, `AppProperties`, `ApiException`, `AdminInicial`, `EtlSchemaInitializer` | Filtros de segurança/CORS, configurações tipadas, exceção de negócio e bootstrap inicial no banco |

---

## Configuração e Execução Local

### Variáveis de Ambiente
Definidas em [`src/main/resources/application.properties`](./src/main/resources/application.properties), com suporte a arquivo local gitignored `application-local.properties`:

| Variável | Descrição |
| :--- | :--- |
| `DB_URL` | URL JDBC do PostgreSQL (ex.: `jdbc:postgresql://<host>:5432/<banco>?sslmode=require`) |
| `DB_USER` / `DB_PASSWORD` | Credenciais de acesso ao PostgreSQL |
| `JWT_SECRET` | Chave Base64 com pelo menos 32 bytes (`openssl rand -base64 32`) |
| `CORS_ORIGINS` | Origens permitidas separadas por vírgula (ex.: URL do front-end no Netlify) |
| `ETL_URL` | Endpoint `POST /etl` completo do serviço Python (ex.: `http://localhost:8000/etl`) |
| `ETL_KEY` | Chave compartilhada enviada no header `X-ETL-Key` (igual a `ETL_API_KEY` no Python) |
| `ADMIN_EMAIL` / `ADMIN_SENHA` | Credenciais do administrador inicial criado pelo `AdminInicial` |
| `EXPOR_CODIGO_RECUPERACAO` | `false` em produção; permite inspecionar o código gerado em ambiente local |

### Comandos

```bash
cd backend-java

# Executar a API na porta 8080 (ou $PORT)
.\mvnw.cmd spring-boot:run

# Rodar testes automatizados
.\mvnw.cmd test
```
