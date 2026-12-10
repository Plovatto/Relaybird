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
| Build Command | `npm run build` (o passo `prebuild` gera o `public/widget.js`, o `public/embed.js` e o `public/embed.css`, então defina explicitamente) |
| Output Directory | Padrão |

Variáveis de ambiente (Production e Preview):

| Variável | Para que serve |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | URL pública da API, `https://relaybird-api.plovatto.dev` |
| `NEXT_PUBLIC_SITE_URL` | URL pública do site, `https://relaybird.plovatto.dev` |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | Chave pública do widget da organização de demonstração, exibida na página de login |
| `API_INTERNAL_URL` | URL da API usada pelo servidor do Next.js na página `/embed` |

Passos manuais, feitos uma vez e fora deste repositório: importar o repositório na Vercel, aplicar as configurações acima e adicionar o domínio próprio `relaybird.plovatto.dev`.

Os cabeçalhos de segurança são definidos no próprio app (`next.config.ts` e `proxy.ts`), então os deploys de preview enviam exatamente os mesmos cabeçalhos da produção.

## Widget

O `packages/loader` compila o widget de chat em um único script minificado, de no máximo 5 KB com gzip, que o app web serve como `/widget.js`. Os passos `prebuild` e `predev` do `apps/web` geram o `apps/web/public/widget.js` (ignorado pelo git) e gravam nele a origem da API vinda de `NEXT_PUBLIC_API_URL` (padrão `http://localhost:3001`).

O `packages/embed` contém o painel de chat que roda dentro do iframe, escrito com [Preact](https://preactjs.com) para que o primeiro carregamento de `/embed/<chave>` fique abaixo de 100 KB de JavaScript com gzip. Os mesmos passos o compilam em `apps/web/public/embed.js` e `apps/web/public/embed.css` (ignorados pelo git), e o route handler de `/embed/<chave>` responde um documento HTML pequeno que os carrega.

Para instalar o widget, cole este trecho antes do `</body>` do site:

```html
<script src="https://relaybird.plovatto.dev/widget.js" data-key="pk_live_xxxxxxxxxxxxxxxxxxxxxxxx" async></script>
```

- `data-key` é a chave pública do widget da organização. O script não desenha nada quando a chave está desativada ou foi trocada, ou quando o domínio da página não está na lista de domínios permitidos (o controle de verdade é o CSP da página do chat).
- `data-api` é opcional e substitui a origem da API de onde a configuração é lida.
- `window.Relaybird.open()`, `.close()` e `.toggle()` controlam o painel a partir da página.
- O iframe do chat só é criado na primeira abertura, e seu endereço vem do `src` da tag do script.

## Testes de ponta a ponta

O `npm run e2e` compila o app web e o serve em `http://localhost:3100`. Para rodar contra uma API local, suba a [API-Relaybird](https://github.com/Plovatto/API-Relaybird) com `WEB_ORIGIN=http://localhost:3100` (o `.env.example` dela já define `LLM_PROVIDER=fake`) e rode:

```sh
NEXT_PUBLIC_API_URL=http://localhost:3001 API_INTERNAL_URL=http://localhost:3001 npm run e2e
```

Os testes do widget abrem uma página falsa de cliente em `http://customer.example`. O Chromium bloqueia que uma página pública incorpore um endereço local, então no projeto Chromium o setup serve essa página em `127.0.0.1:3200` e aponta o host para lá com `--host-resolver-rules`; Firefox e WebKit recebem a mesma página por interceptação de requisição.

No CI, o `e2e.yml` baixa a API, sobe com um serviço Postgres pgvector e chaves descartáveis e roda o mesmo comando.

## Como contribuir

Veja o [CONTRIBUTING.md](CONTRIBUTING.md) (em inglês). Vulnerabilidades devem ser reportadas como descrito no [SECURITY.md](SECURITY.md).

## Licença

[MIT](LICENSE) © 2026 Pandora Becker Lovatto
