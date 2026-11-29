# Dashflow — Front-end (`frontend-vue`)

> Camada de apresentação em **Vue 3** responsável pela experiência do usuário, leitura/pré-validação de planilhas no navegador, exportação de relatórios e visualização dos dashboards e insights.

Documentação geral do projeto: [README.md](../README.md)

---

## Stack Tecnológico e Deploy

| Tecnologia | Versão / Papel no Projeto |
| :--- | :--- |
| **Vue 3** (`^3.5.41`) | Framework reativo usando **Composition API** com `<script setup>` |
| **Vite** (`^8.2.2`) | Bundler de alta performance, *code splitting* (`manualChunks`) e proxy `/api` em desenvolvimento |
| **Pinia** (`^4.0.3`) | Gerenciamento de estado centralizado (`authStore`, `uploadStore`, `analyticsStore`, `uiStore`) |
| **Vue Router** (`^4.6.4`) | Roteamento SPA com `createWebHistory`, *lazy loading* de views e guards (`requiresAuth` / `guestOnly`) |
| **Axios** (`^1.20.0`) | Cliente HTTP com interceptors de JWT (`Authorization: Bearer`) e tratamento amigável de erros |
| **Tailwind CSS** (`^4.3.3`) | Estilização utilitária responsiva (*mobile-first*) via plugin `@tailwindcss/vite` |
| **SheetJS (`xlsx`)** (`^0.18.5`) | Leitura client-side de planilhas `.xlsx`, `.xls` e `.csv` (importação dinâmica sob demanda) |
| **jsPDF + AutoTable** | Geração de relatórios em PDF dos dados tratados diretamente no navegador (importação dinâmica) |
| **Gráficos e Visualizações** | Componentes visuais nativos e responsivos em **SVG + Tailwind CSS** (sem dependência externa de Chart.js) |

* **URL de Produção (Netlify):** `https://dashflow-tygq.netlify.app`
* **Configuração de Deploy:** [`netlify.toml`](../netlify.toml) (`base = "frontend-vue"`, `command = "npm run build"`, `publish = "dist"`, `NODE_VERSION = "22"` e rewrite SPA `/* -> /index.html 200`).

---

## Funções da Camada

1. **Autenticação e Gestão de Contas (`authStore` + `Login`, `Register`, `Profile`)**
   * Cadastro de novos usuários (nascem como `PENDENTE` aguardando aprovação) e login com token JWT.
   * Persistência configurável ("Lembrar acesso" via `localStorage` ou sessão temporária via `sessionStorage`).
   * Recuperação e redefinição de senha, edição de dados do perfil, alteração de senha com validação em tempo real e aprovação/bloqueio de usuários para contas `ADMIN`.
2. **Leitura, Pré-validação e Exportação de Planilhas (`uploadStore` + `Upload`)**
   * Importação por clique ou *drag-and-drop* de planilhas `.xlsx`, `.xls` e `.csv` (até 10 MB).
   * Mapeamento flexível de cabeçalhos (aliases e normalização sem acentos), validação linha a linha, descarte de registros impeditivos e padronização prévia de valores.
   * Prévia tabular dos registros válidos/alertas, download de relatório em PDF (`jsPDF`) e envio apenas das linhas válidas para `POST /api/uploads/validadas`.
3. **Dashboards, Insights e Histórico (`analyticsStore` + `Dashboard`, `Insights`, `Historic`)**
   * Consumo dos lotes processados com cache em memória e carregamento com *skeleton screens*.
   * Exibição de KPIs, faturamento por segmento, distribuição ABC (Tiers A, B, C), serviços mais contratados, evolução mensal interativa, carteira por consultor, diagnóstico em linguagem natural e alternância/exclusão de lotes no histórico.
4. **Feedback Global e Rota 404 (`uiStore` + `ToastContainer`, `ConfirmModal`, `NotFound`)**
   * Notificações toast não bloqueantes, modais de confirmação acessíveis (substituindo `window.confirm`) e página `404` dedicada (`/:pathMatch(.*)*`).

---

## Fronteira Arquitetural: Sem Acesso Direto ao Banco

> **O front-end nunca acessa o PostgreSQL (Neon) nem se comunica diretamente com o microserviço Python.**

Toda troca de dados acontece via HTTP/JSON com o **Back-end Java (`backend-java`)**, autenticado por token JWT no cabeçalho `Authorization: Bearer <token>`.

### Por que validar no Front-end não substitui a validação do Servidor?

| Papel da Validação no Front-end (**Usabilidade**) | Papel da Validação no Back-end (**Segurança e Integridade**) |
| :--- | :--- |
| Feedback imediato ao usuário antes mesmo de subir o arquivo pela rede. | O código JavaScript no navegador pode ser inspecionado, editado ou contornado via `curl`/Postman. |
| Indica exatamente quais linhas têm problemas e gera o PDF localmente com agilidade. | O servidor aplica o princípio *Never Trust the Client*: verifica autenticação/role, tamanho do lote e revalida todas as regras de negócio antes de enviar ao Python. |
| Evita tráfego desnecessário de linhas inválidas pela rede. | Garante consistência única dos dados gravados no banco independentemente do cliente que enviou a requisição. |

---

## Estrutura de `src/`

```text
frontend-vue/src/
├── App.vue                         # Raiz da aplicação (RouterView + ToastContainer + ConfirmModal)
├── main.js                         # Inicialização do Vue e registro do Pinia e Router
├── tailwind.css                    # Import do Tailwind CSS v4, animações de transição e .skeleton shimmer
├── assets/
│   ├── hero.png                    # Ilustração da página inicial
│   ├── vite.svg
│   └── vue.svg
├── components/
│   ├── ConfirmModal.vue            # Modal reutilizável de confirmação controlado via uiStore
│   ├── Footer.vue                  # Rodapé da aplicação
│   ├── Header.vue                  # Cabeçalho público (com CTA adaptado ao status de login)
│   ├── HeaderLogged.vue            # Cabeçalho autenticado sticky + navegação mobile inferior
│   ├── PasswordInput.vue           # Campo de senha reutilizável com toggle de exibição
│   ├── ToastContainer.vue          # Container de notificações toast globais
│   └── skeletons/
│       ├── DashboardSkeleton.vue   # Placeholder animado durante carregamento do Dashboard
│       ├── HistoricSkeleton.vue    # Placeholder animado durante carregamento do Histórico
│       ├── InsightsSkeleton.vue    # Placeholder animado durante carregamento de Insights
│       └── ProfileSkeleton.vue     # Placeholder animado durante carregamento do Perfil
├── layout/
│   └── AppLayout.vue               # Layout das rotas autenticadas (HeaderLogged + Transition + Footer)
├── router/
│   └── index.js                    # Rotas, lazy loading, scrollBehavior e guards de navegação
├── services/
│   └── api.js                      # Instância Axios, gestão de token/sessão e extrairMensagemErro
├── stores/
│   ├── analyticsStore.js           # Lotes processados, lote selecionado, cache e métricas analíticas
│   ├── authStore.js                # Login, cadastro, perfil, senha, recuperação e painel admin
│   ├── uiStore.js                  # Estado global de toasts e modais de confirmação
│   └── uploadStore.js              # Leitura (.xlsx/.csv), validação, tratamento, envio e PDF
└── views/
    ├── Dashboard.vue               # Painel executivo de faturamento, segmentos e indicadores
    ├── Historic.vue                # Histórico de planilhas processadas e exclusão de lotes
    ├── Home.vue                    # Landing page de apresentação do produto
    ├── Insights.vue                # Diagnóstico automático, Curva ABC, serviços e evolução mensal
    ├── Login.vue                   # Autenticação e fluxo de recuperação/redefinição de senha
    ├── NotFound.vue                # Página 404 para rotas inexistentes
    ├── Profile.vue                 # Dados da conta, troca de senha e aprovação de usuários (ADMIN)
    ├── Register.vue                # Cadastro de nova conta com requisitos de senha
    └── Upload.vue                  # Upload drag-and-drop, etapas de progresso, prévia e relatório
```

---

## Fluxo de Dados (`View → Store → Service → API`)

```mermaid
flowchart LR
    V["View (.vue)"] -->|"Dispara actions e lê getters reativos"| S["Store (Pinia)"]
    S -->|"Chamadas HTTP e leitura de sessão"| SVC["Service (src/services/api.js)"]
    SVC -->|"HTTP JSON + Bearer JWT"| API["API Back-end (/api/*)"]
    API -->|"JSON ou erro tratado"| SVC
    SVC -->|"extrairMensagemErro / dados"| S
    S -->|"Atualiza estado e aciona uiStore"| V
```

---

## Princípios Adotados no Código

* **Separação de responsabilidades:** views cuidam exclusivamente da apresentação e eventos de UI; stores centralizam regras de estado e chamadas assíncronas; `services/api.js` encapsula transporte HTTP, headers, refresh/expiração de sessão e normalização de mensagens de erro.
* **Componentização:** elementos transversais (`PasswordInput`, `ConfirmModal`, `ToastContainer`, `*Skeleton`) evitam duplicação visual e garantem acessibilidade consistente (atributos ARIA, foco visível e suporte a teclado).
* **Estado centralizado (Pinia):** o lote carregado em `analyticsStore` e a sessão em `authStore` ficam compartilhados entre `Upload`, `Dashboard`, `Insights`, `Historic` e `HeaderLogged` sem requisições redundantes.
* **Carregamento otimizado:** rotas carregadas via `import()` dinâmico (`router/index.js`), bibliotecas pesadas (`xlsx`, `jspdf`, `jspdf-autotable`) importadas somente no momento do upload/exportação e chunk dedicado `vue-vendor` em `vite.config.js`.

---

## Mapa de Arquivos por Domínio

| Domínio | Views | Store | Componentes / Módulos Relacionados |
| :--- | :--- | :--- | :--- |
| **Autenticação e Conta** | `Home.vue`, `Login.vue`, `Register.vue`, `Profile.vue` | `authStore.js` | `PasswordInput.vue`, `ProfileSkeleton.vue`, `Header.vue` |
| **Upload, Validação e PDF** | `Upload.vue` | `uploadStore.js` | Carregamento dinâmico de `xlsx` e `jspdf` / `jspdf-autotable` |
| **Analytics e Histórico** | `Dashboard.vue`, `Insights.vue`, `Historic.vue` | `analyticsStore.js` | `DashboardSkeleton.vue`, `InsightsSkeleton.vue`, `HistoricSkeleton.vue` |
| **UI Global e Navegação** | `NotFound.vue` | `uiStore.js` | `AppLayout.vue`, `HeaderLogged.vue`, `Footer.vue`, `ConfirmModal.vue`, `ToastContainer.vue`, `router/index.js`, `services/api.js` |

---

## Configuração e Execução Local

```bash
cd frontend-vue
npm install
npm run dev
```

* Servidor de desenvolvimento: `http://localhost:5173`
* **Variável opcional (`VITE_API_URL`):** em desenvolvimento local não é necessária porque o Vite (`vite.config.js`) redireciona `/api` para `http://localhost:8080`. Em produção (Netlify), defina `VITE_API_URL` com a URL base do serviço `backend-java` (o método `resolverBaseUrlApi()` em `src/services/api.js` adiciona `/api` automaticamente caso omitido).
* **Build de produção:** `npm run build` (gera `dist/`) • **Prévia local do build:** `npm run preview`.
