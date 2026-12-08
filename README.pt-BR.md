# Relaybird

[English](README.md) | Português

App web do Relaybird, um SaaS multi-tenant de atendimento com IA: painel em Next.js, site público e widget de chat incorporável.

> **Status:** em construção (Fase 0: fundação).

- Stack: Next.js (App Router), React 19, TypeScript, Tailwind CSS 4, npm workspaces.
- Repositório complementar: [API-Relaybird](https://github.com/Plovatto/API-Relaybird), API (REST e Socket.IO).
- Os requisitos têm IDs estáveis (`RF-`, `RN-`, `SEG-`, `RNF-`, `PRIV-`), citados em issues, commits, testes e pull requests.

## Deploy (Vercel)

O app web é publicado na Vercel (plano Hobby) a partir da `main`. O repositório não tem `vercel.json`: a Vercel detecta sozinha o Next.js e os workspaces do npm, então tudo abaixo é configuração do projeto.

| Configuração | Valor |
| --- | --- |
| Root Directory | `apps/web` |
| Framework Preset | Next.js |
| Versão do Node.js | Vem de `engines.node` em `apps/web/package.json` (`^22.22.2 \|\| ^24.15.0`, o mesmo intervalo do `package.json` da raiz; o `.nvmrc` fixa 22.22.2 no desenvolvimento local) |
| Install Command | Padrão (`npm install`, executado a partir da raiz do monorepo porque o lockfile do workspace fica lá) |
| Build Command | Padrão (`next build`) |
| Output Directory | Padrão |

Variáveis de ambiente (Production e Preview):

| Variável | Para que serve |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | URL pública da API, `https://relaybird-api.plovatto.dev` |
| `NEXT_PUBLIC_SITE_URL` | URL pública do site, `https://relaybird.plovatto.dev` |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | Chave pública do widget da organização de demonstração, usada na landing |
| `API_INTERNAL_URL` | URL da API usada pelo servidor do Next.js na página `/embed` |

Passos manuais, feitos uma vez e fora deste repositório: importar o repositório na Vercel, aplicar as configurações acima e adicionar o domínio próprio `relaybird.plovatto.dev`.

Os cabeçalhos de segurança são definidos no próprio app (`next.config.ts` e `proxy.ts`), então os deploys de preview enviam exatamente os mesmos cabeçalhos da produção.

## Testes de ponta a ponta

O `npm run e2e` compila o app web e o serve em `http://localhost:3100`. Para rodar contra uma API local, suba a [API-Relaybird](https://github.com/Plovatto/API-Relaybird) com `WEB_ORIGIN=http://localhost:3100` (o `.env.example` dela já define `LLM_PROVIDER=fake`) e rode:

```sh
NEXT_PUBLIC_API_URL=http://localhost:3001 API_INTERNAL_URL=http://localhost:3001 npm run e2e
```

No CI, o `e2e.yml` baixa a API, sobe com um serviço Postgres pgvector e chaves descartáveis e roda o mesmo comando.

## Como contribuir

Veja o [CONTRIBUTING.md](CONTRIBUTING.md) (em inglês). Vulnerabilidades devem ser reportadas como descrito no [SECURITY.md](SECURITY.md).

## Licença

[MIT](LICENSE) © 2026 Pandora Becker Lovatto
