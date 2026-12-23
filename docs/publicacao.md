# Publicação

O site fica na Vercel, a API no Render e o banco no Neon, todos em planos gratuitos. O Stripe funciona só em modo de teste.

```
Navegador -> Vercel (site) -- /api --> Render (API) -> Neon (PostgreSQL)
                                         ^-- webhook -- Stripe
```

Faça os passos nesta ordem, com o código de publicação já na `main` dos dois repositórios. Nenhum valor secreto deve ir para o Git.

## 1. Segredo entre o site e a API

Gere um valor aleatório. Ele será usado na Vercel e no Render, com o nome `ORIGIN_SECRET`:

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') }) | Set-Clipboard
```

## 2. Neon (banco)

1. Crie um projeto na região **AWS US East 1 (N. Virginia)**, a mesma da API.
2. Em **Connect**, desligue **Connection pooling**: as migrations exigem conexão direta.
3. Anote o host, o banco, o usuário e a senha.

A API recebe o endereço em formato JDBC, sem usuário nem senha:

```
jdbc:postgresql://HOST/BANCO?sslmode=require&channelBinding=require
```

## 3. Vercel (site)

1. Importe o repositório `ProjetoShop`. O `vercel.json` já traz a configuração.
2. Antes do primeiro deploy, crie a variável `ORIGIN_SECRET` com o valor do passo 1.
3. Anote o endereço publicado. Até a API existir, a loja mostra o aviso de servidor iniciando ou um erro.

## 4. Stripe (webhook)

Em modo de teste, na mesma conta da chave `sk_test_...`, crie um destino de webhook:

- **URL:** `https://luizshop-api.onrender.com/api/webhooks/stripe`
- **Eventos:** `checkout.session.completed` e `checkout.session.expired`

Anote o segredo `whsec_...`. Ele é diferente do que o `stripe listen` mostra no computador.

## 5. Render (API)

Em **New > Blueprint**, escolha o repositório `ProjetoShopApi`. O `render.yaml` descreve o serviço, e o painel pede estes valores:

| Variável | Valor |
| --- | --- |
| `DB_URL` | endereço JDBC do passo 2 |
| `POSTGRES_USER` | usuário do Neon |
| `POSTGRES_PASSWORD` | senha do Neon |
| `ORIGIN_SECRET` | o mesmo valor da Vercel |
| `FRONTEND_URL` | endereço do site na Vercel |
| `STRIPE_SECRET_KEY` | chave `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | segredo `whsec_...` do passo 4 |

O `JWT_SECRET` é gerado pelo próprio Render.

## 6. Conferência

- O endereço da API deve ser `https://luizshop-api.onrender.com`. Se o Render usar outro, corrija-o no `vercel.json` e no webhook do Stripe.
- `https://luizshop-api.onrender.com/actuator/health` deve responder `{"status":"UP"}`.
- No site, crie uma conta, compre com o cartão de teste `4242 4242 4242 4242` e confira se o pedido fica como **Pago**.

## Limites dos planos gratuitos

O Render suspende a API após 15 minutos sem acessos. O visitante seguinte espera enquanto ela inicia, e o site avisa e tenta de novo sozinho.
