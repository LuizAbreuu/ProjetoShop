# LuizShop

[![CI Frontend](https://github.com/LuizAbreuu/ProjetoShop/actions/workflows/ci.yml/badge.svg)](https://github.com/LuizAbreuu/ProjetoShop/actions/workflows/ci.yml)

Loja virtual full stack, com catálogo, carrinho, conta de usuário, pedidos e pagamento pelo Stripe em modo de teste.

**[Abrir a loja](https://projeto-shop.vercel.app)** · [Repositório da API](https://github.com/LuizAbreuu/ProjetoShopApi) · [Documentação da API (Swagger)](https://luizshop-api.onrender.com/swagger-ui.html)

![Compra na LuizShop, da vitrine até o pedido pago](docs/compra.gif)

_Gravação feita com a conta e o pagamento simulados. A página do Stripe não aparece._

## Teste você mesmo

1. Abra a [loja](https://projeto-shop.vercel.app) e coloque um produto no carrinho.
2. Crie uma conta. O e-mail pode ser fictício, porque não há confirmação. Não use uma senha que você já usa em outro lugar.
3. Pague com o cartão de teste do Stripe: `4242 4242 4242 4242`, qualquer validade futura e qualquer CVC. Nenhum valor é cobrado.
4. O pedido passa para **Pago** alguns segundos depois.

> A API usa um plano gratuito e dorme depois de 15 minutos sem acessos. O primeiro acesso pode levar cerca de um minuto, e a loja avisa enquanto espera.

## Arquitetura

```mermaid
flowchart LR
    N[Navegador] --> V["Vercel<br>React"]
    V -- "/api/*" --> R["Render<br>Spring Boot"]
    R --> B[("Neon<br>PostgreSQL")]
    N -- pagamento --> S["Stripe<br>modo de teste"]
    S -- webhook assinado --> R
```

O site e a API ficam em repositórios separados, mas o navegador vê uma única origem: a Vercel encaminha `/api` para o Render.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Site e API na mesma origem | Dispensa CORS e permite que o cookie da sessão seja `SameSite=Strict`. |
| Access token só em memória, refresh token em cookie `HttpOnly` | Nenhum token fica no `localStorage`, onde qualquer script da página poderia ler. |
| Uma única renovação de sessão por vez | O refresh token vale para um só uso, então as requisições simultâneas compartilham a renovação. |
| O site envia só produtos e quantidades | Preço e total são calculados na API. Alterar valores no navegador não muda a cobrança. |
| Voltar do Stripe não confirma o pagamento | Só o webhook assinado marca o pedido como pago. A página consulta a API até a confirmação chegar. |
| Chave de idempotência ao criar o pedido | Se a resposta se perder, tentar de novo devolve o mesmo pedido, sem duplicar. |
| Espera pelo servidor que está iniciando | As consultas são repetidas sozinhas, sem mostrar um erro ao visitante. |

As decisões do servidor, como reserva de estoque e rotação de tokens, estão no [README da API](https://github.com/LuizAbreuu/ProjetoShopApi#decisões-técnicas).

## Tecnologias

- **Site:** React 19, TypeScript, Vite, Tailwind CSS, React Router e Axios.
- **Testes:** Vitest, Testing Library e Playwright.
- **API:** Java 21, Spring Boot 4, PostgreSQL, Flyway e Stripe.
- **Entrega:** GitHub Actions, Docker, Vercel, Render e Neon.

## Como rodar

Requisitos: Node.js 22 e a [API](https://github.com/LuizAbreuu/ProjetoShopApi#como-rodar) em execução em `http://localhost:8080`.

```bash
npm install
npm run dev
```

O site abre em `http://localhost:5173`, e o Vite encaminha `/api` para a API. Para usar outro endereço, crie um arquivo `.env` com `API_PROXY_TARGET=http://localhost:PORTA`.

### Testes

```bash
npm test                          # componentes e serviços
npx playwright install chromium   # só na primeira vez
npm run test:e2e                  # compra completa no navegador
npm run lint
```

O teste de compra abre a versão de produção do site e vai da vitrine ao pedido pago. Ele simula a API e o Stripe, então não precisa de nenhum serviço em execução.

### Docker

O nginx serve o site e encaminha `/api` para o endereço em `API_URL`:

```bash
docker build -t luizshop .
docker run -p 8081:80 -e API_URL=http://host.docker.internal:8080 luizshop
```

No Linux, acrescente `--add-host=host.docker.internal:host-gateway`.

### Publicação

O passo a passo para a Vercel, o Render e o Neon está em [docs/publicacao.md](docs/publicacao.md).

## Estrutura

```
src
├── components   # cabeçalho, rodapé, layout e avisos
├── contexts     # carrinho
├── hooks        # busca de dados, sessão e carrinho
├── pages        # vitrine, produto, carrinho, conta e pedidos
├── services     # acesso à API, sessão, pedidos e espera pelo servidor
├── types        # tipos dos dados da API
└── utils        # formatação, erros e regras do carrinho
e2e              # teste de compra com Playwright
```
