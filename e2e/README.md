# Testes E2E (Playwright) — PESCD

Subprojeto de testes web do item **#I**: Playwright + JavaScript + padrão **Page Object**.
Há ao menos um teste por user story de `REQUISITOS.md` (V.01, U.01, AD.01, S.01–S.04,
AL.01–AL.04, PS.01–PS.03, PR.01–PR.04), mais regras de negócio, validações e controle de acesso.

## Estrutura

```
e2e/
├── playwright.config.js     # baseURL (BASE_URL), timezone UTC, relatório HTML
├── pages/                   # Page Objects (um por tela / grupo de telas)
│   ├── BasePage.js          #   helpers comuns: field(label), row(texto), alertas
│   ├── LoginPage.js, PublicOffersPage.js, AdminUsersPage.js
│   ├── SecretaryPages.js    #   lista, criação, detalhes e aluno da oferta
│   ├── StudentPages.js      #   ofertas do aluno e formulários de envio (plano/doc/relatório)
│   └── ProfessorPages.js    #   dashboards, revisões e encerramento (supervisor/responsável)
├── support/
│   ├── data.js              # usuários do seed, geradores de dados únicos, PDF em memória
│   ├── api.js               # Scenario: monta o estado (arrange) pela REST API
│   └── fixtures.js          # fixtures: loginAs(user) e scenario()
└── tests/                   # specs, um por história (ou grupo de histórias)
```

## Diretrizes adotadas

- **Page Objects** encapsulam seletores e ações; os specs só contêm intenção e asserções.
- **Independência**: cada teste cria a própria oferta/alunos (sufixo único) pela API e leva o
  aluno ao status desejado (`scenario().toPlanApproved(aluno)` etc.). Não há ordem entre testes
  nem limpeza do banco. A funcionalidade sob teste é sempre exercida pela **interface**.
- Login de pré-condição via `loginAs()` (API, cookie compartilhado com o navegador); a história
  U.01 usa o formulário de login de verdade.
- Seletores por papel/texto (`getByRole`), nunca por posição frágil; asserções com *auto-waiting*.
- Fuso fixado em UTC para que as datas formatadas (`dd/mm/aaaa`) sejam iguais no CI e localmente.

## Como executar

Pré-requisitos: Node 20+, Docker (Postgres + SeaweedFS), Java 17+.

```bash
# 1) infraestrutura e API (na raiz do repositório)
docker compose up -d
./mvnw spring-boot:run            # http://localhost:8082

# 2) front-end
cd frontend && npm install && npm run dev   # http://localhost:5173

# 3) testes (em outro terminal)
cd e2e
npm install
npx playwright install chromium
npm test                          # BASE_URL padrão: http://localhost:5173
npm run report                    # abre o relatório HTML
```

`BASE_URL` pode apontar para outro host: `BASE_URL=http://localhost:4173 npm test`.

## Cobertura das mudanças

- `Mud4-devolver-documentacao.spec.js` valida a devolução da documentação pelo professor
  responsável (parecer obrigatório, status volta para "Não enviado", aluno vê o parecer e reenvia).
- O encerramento da oferta pela secretaria (`S04`) passou a funcionar após a correção do front,
  que agora envia `{ "confirm": true }`.
