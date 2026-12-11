# Relaybird

[English](README.md) | Português

App web do Relaybird, um SaaS multi-tenant de atendimento com IA: painel em Next.js, site público e widget de chat incorporável.

> **Status:** em construção (Fase 0: fundação).

- Stack: Next.js (App Router), React 19, TypeScript, Tailwind CSS 4, npm workspaces.
- Repositório complementar: [API-Relaybird](https://github.com/Plovatto/API-Relaybird), API (REST e Socket.IO).
- Os requisitos têm IDs estáveis (`RF-`, `RN-`, `SEG-`, `RNF-`, `PRIV-`), citados em issues, commits, testes e pull requests.

## Deploy (Cloudflare Workers)

O app web roda no Cloudflare Workers por meio do adaptador OpenNext (`@opennextjs/cloudflare`). A cada push na `main`, e quando disparado à mão, o workflow `Deploy` (`.github/workflows/deploy.yml`) gera o Worker com `npm run build:worker -w @relaybird/web` (o build do Next.js, incluindo o passo `prebuild` que gera o `public/widget.js`, o `public/embed.js` e o `public/embed.css`, seguido do pacote do OpenNext) e o publica com `npm run deploy:worker -w @relaybird/web`.

| Arquivo | Para que serve |
| --- | --- |
| `apps/web/wrangler.json` | Worker `relaybird-web`, servido só no domínio próprio `relaybird.plovatto.dev` (`workers_dev` desligado), com as flags de compatibilidade `nodejs_compat` e `fetch_redirect_error` |
| `apps/web/open-next.config.ts` | Serve as páginas pré-renderizadas a partir dos assets estáticos do Worker, sem precisar de bucket R2 |

Ambiente do build, definido no workflow:

| Variável | Valor |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://relaybird-api.plovatto.dev` |
| `NEXT_PUBLIC_SITE_URL` | `https://relaybird.plovatto.dev` |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | A variável do repositório com o mesmo nome; quando está vazia, a página de login não mostra o widget de demonstração |

O `API_INTERNAL_URL` não é definido no Workers, então o proxy de `/embed` chega à API pelo `NEXT_PUBLIC_API_URL`.

Configurações do repositório (Settings, Secrets and variables, Actions):

| Nome | Tipo | Para que serve |
| --- | --- | --- |
| `CLOUDFLARE_DEPLOY_ENABLED` | Variável | `true` liga o job de deploy; enquanto não existir, o job é pulado e a `main` continua verde |
| `CLOUDFLARE_API_TOKEN` | Secret | Token de API criado a partir do modelo "Edit Cloudflare Workers", limitado à conta e à zona `plovatto.dev`, mais Zone DNS Edit nessa zona |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | ID da conta Cloudflare dona da zona `plovatto.dev` |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | Variável | Chave pública do widget da organização de demonstração (opcional) |

O primeiro deploy associa `relaybird.plovatto.dev` ao Worker, e a Cloudflare cria o registro DNS e o certificado. Não dá para criar um domínio próprio num hostname que já tem registro CNAME, então apague antes qualquer registro antigo desse hostname.

Prévia local no runtime do Workers: `npm run build:worker -w @relaybird/web` e depois `npm run preview:worker -w @relaybird/web`. O OpenNext não tem suporte completo ao Windows, e o build falha nele quando o caminho do projeto tem caracteres fora do ASCII, então faça o build no Linux ou no WSL.

Os cabeçalhos de segurança são definidos no próprio app (`next.config.ts` e `proxy.ts`), então o Worker envia os mesmos cabeçalhos que o `next start`.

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
