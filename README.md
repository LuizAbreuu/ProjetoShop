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

 <!-- ## 🔍 Análise de Boas Práticas e Pontos de Melhoria

Abaixo estão as observações feitas através da análise da atual estrutura de código. O projeto em si está muito bem organizado, apresentando componentização clara, uso coerente nos Hooks do React e boa gestão de estado global com a Context API. Porém, existem alguns pontos que podem ser ajustados com o tempo:

### 1. Quebra da Imutabilidade de Estado (`CartContext.tsx`)
**O que acontece:** Nos métodos `addItemCart` e `removeItemCart`, uma vez que os itens do carrinho são encontrados, o estado do item é diretamente modificado através de chaves do array original (Ex: `let cartList = cart; cartList[itemIndex].amount = ...; setCart(cartList)`).
**Por que melhorar:** No React, o estado deve ser tratado como completamente _imutável_. Ao referenciar o array via `let cartList = cart`, qualquer modificação em `cartList` será aplicada diretamente na referência de estado principal sem avisar o React.
**Como melhorar:** Use o método `.map()` já que ele retorna um novo array ou crie um clone explícito `let cartList = [...cart]`. O código antigo que está hoje comentado em formato `.map` seria a solução mais encorajada e segura para re-renderizar adequadamente.

### 2. Duplicação Lógica das Notificações (Toasts)
**O que acontece:** O código e a customização dos alertas de "Produto adicionado ao carrinho!" usando o `toast` se repete quase que idêntico tanto no arquivo `Home.tsx` quanto no `index.tsx` de Details.
**Por que melhorar:** A necessidade de manutenção se torna custosa. Se desejar alterar o visual ou mensagem deste alerta de adição de produto, precisará alterar em vários arquivos.
**Como melhorar:** Envie o disparo padrão do alerta de adição diretamente para centralizar o `toast.success` debaixo da função `addItemCart` dentro do próprio **arquivo de Contexto** (`CartContext.tsx`). Dessa forma sempre que um item for adicionado em qualquer lugar do app, a notificação sairá por lá.

### 3. Acoplamento Lógico do Total a Strings e Interface (`CartContext.tsx`)
**O que acontece:** O valor numérico e primitivo do total que é somado está sendo convertido para String com máscara monetária (`toLocaleString('pt-BR')`) antes de ser injetado para uso global nos demais componentes. 
**Como melhorar:** O estado guardado pelo Contexto seria melhor definido com o valor total simplesmente numérico (apenas as contas e lógica). E, na ponta (no visual de `Home.tsx`, `Cart.tsx`), o componente ficaria responsável pela formatação para a moeda local. Isso previne que a exibição de String engesse a possível utilização deste total futuramente no Backend onde precisaria obrigatoriamente estar com tipo *Number*.

### 4. Scripts e Configurações Facilitadoras
**O que acontece:** Há um comentário no arquivo `services/api.ts` instruindo como rodar a base mock `// json-server --watch db.json`.
**Como melhorar:** Transforme este comando em um `script` automatizado diretamente no `package.json` de sua aplicação. Por exemplo: `"backend": "json-server --watch db.json -p 3000"`. Assim o desenvolvedor apenas precisará rodar `npm run backend`.

### 5. Tipagem da Variável de Ambiente (`.env`)
**O que acontece:** É acessado livremente o `import.meta.env.VITE_API_URL` dentro da instância da `api`.
**Como melhorar:** É uma boa prática do TypeScript em projetos em Vite adicionar em um arquivo `.d.ts` o módulo de augmentation apontando as variáveis ambientes contidas (`interface ImportMetaEnv`).

### 6. Loading global e Error Handlings genéricos
**Como melhorar:** Existem chamadas para carregamentos simples `<div>Carregando...</div>` nas páginas. Criar um componente de `<Spinner />` padronizado seria ideal. E, ao tratar os `catch(error)`, checar o tipo de retorno HTTP (como 500, 404, etc) forneceria um erro mais detalhado do que a atual mensagem de fallback. -->
