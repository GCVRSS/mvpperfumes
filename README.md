# Essenza Perfumes · MVP de e-commerce

Loja de demonstração de perfumes árabes e importados. **Essenza Perfumes LTDA** é um nome fictício.

- **Front-end:** Next.js 16 (App Router) + React 19 + Tailwind CSS 4, com GSAP (ScrollTrigger e Flip) e Lenis para rolagem suave.
- **Back-end:** Django 6 + Django REST Framework, com SQLite e login por token.

## O que tem

| Área | Detalhes |
| --- | --- |
| Hero | Preloader com contador, a palavra gigante "essenza" se desfaz na rolagem, o frasco principal cresce, frascos-satélite orbitam e seguem o mouse em parallax, e uma máscara circular revela a cena escura "Do Oriente, para a sua pele." |
| Vitrine | 24 perfumes reais (Lattafa, Afnan e Armaf) com fotos recortadas. Filtros por promoções, lançamentos, mais vendidos, gênero, família olfativa, marca, preço máximo e busca por nota. Ordenação por menor preço, maior preço, maior desconto e mais avaliados. A grade se reorganiza com animação (GSAP Flip). |
| Famílias olfativas | Rolagem horizontal fixa. Clicar numa família filtra a vitrine. |
| Produto | Galeria, pirâmide olfativa, preço no Pix e em 10x, favoritos e produtos relacionados. |
| Sacola e checkout | Sacola lateral com barra de frete grátis, checkout com Pix (5% off) ou cartão. O pagamento é **simulado**. |
| Área do cliente | Cadastro e login, pedidos com etapas de entrega, **cupons** (copiar e usar no checkout), **fidelidade Essenza Club** (1 ponto por real, níveis Bronze, Prata, Ouro e Black, resgate de 500 pontos por um cupom de 10%), favoritos e dados da conta. |
| Painel do dono (`/painel`) | App interno pensado para celular, com abas embaixo. **Resumo**: faturamento, pedidos, ticket médio, itens por pedido e clientes, comparados ao período anterior (7, 30 ou 90 dias). **Vendas**: faturamento por dia, ranking de produtos, família, marca, público, pagamento e dia da semana. **Por que vendeu**: análise automática que explica o campeão de vendas (desconto, preço, nota, viralidade), os produtos comprados juntos, a variação do ticket, o melhor dia e o que precisa de reposição. **Pedidos**: filtro por status e avanço com um toque (pago, em separação, enviado, entregue). **Estoque**: dias de cobertura no ritmo atual, alertas e reposição ou troca de preço na hora. |
| Assistente Virtual | Chat que recomenda perfumes por estilo, ocasião, gênero e orçamento, e responde sobre frete, pagamento, originalidade e trocas. Funciona por regras, sem custo de API, e guarda o contexto da conversa ("mostrar mais baratos"). |
| Painel | Django Admin em `/admin` para editar produtos, preços, estoque e pedidos. |

## Como rodar num computador novo

### Pré-requisitos

- [Git](https://git-scm.com/download/win)
- [Python 3.12 ou mais novo](https://www.python.org/downloads/) (na instalação, marque **Add python.exe to PATH**)
- [Node.js 20 ou mais novo](https://nodejs.org/) (versão LTS)

Confira num terminal novo do PowerShell: `git --version`, `python --version` e `node --version` precisam responder.

### Baixar o projeto

```powershell
git clone https://github.com/GCVRSS/mvpperfumes.git
cd mvpperfumes
```

São dois terminais abertos ao mesmo tempo, um para o back-end e outro para o front, os dois a partir da pasta `mvpperfumes`.

**1. Back-end (porta 8000), no primeiro terminal**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py seed
.venv\Scripts\python manage.py runserver 127.0.0.1:8000
```

Da segunda vez em diante, basta `cd backend` e a última linha (`runserver`). Deixe esse terminal aberto.

O comando `seed` carrega os 24 perfumes, os cupons, as duas contas abaixo e **90 dias de vendas fictícias** (cerca de 330 pedidos), para o painel ter números. Rode de novo a qualquer momento para voltar ao estado da demonstração.

| Conta | E-mail | Senha | Cai em |
| --- | --- | --- | --- |
| Dono da loja | `dono@essenza.test` | `essenza123` | `/painel` (e também `/admin` do Django) |
| Cliente | `demo@essenza.test` | `essenza123` | `/conta`, nível Prata com 1.286 pontos |

Cupons da loja: `ESSENZA10` (primeira compra), `ORIENTE15` (acima de R$ 500) e `FRETEVIP` (5%).

Na tela de login (http://localhost:3000/conta) há dois atalhos, **Entrar como administrador** e **Entrar como cliente**, que entram nessas contas sem digitar senha. Eles existem só para a demonstração.

**2. Front-end (porta 3000), no segundo terminal**

```powershell
cd frontend
npm install
npm run dev
```

Da segunda vez em diante, basta `cd frontend` e `npm run dev`. Abra http://localhost:3000.

### Roteiro sugerido para a apresentação

1. Página inicial: role devagar para mostrar o hero, a vitrine com filtros e as famílias olfativas.
2. Assistente Virtual: peça "perfume doce para presente até 300".
3. Login como **cliente**: pedidos, cupons e o cartão de fidelidade.
4. Login como **administrador**: o painel. No notebook, aperte F12 e Ctrl+Shift+M para ver como fica no celular.

### Se algo der errado

| Sintoma | O que fazer |
| --- | --- |
| A vitrine aparece vazia ou o login falha | O back-end não está rodando. Confira o primeiro terminal e rode o `runserver` de novo. |
| `python` não é reconhecido | Reinstale o Python marcando **Add python.exe to PATH** e abra um terminal novo. |
| `running scripts is disabled` ao ativar algo no PowerShell | Use os comandos como estão acima (`.venv\Scripts\python ...`): eles não precisam ativar o ambiente. |
| Porta 3000 ou 8000 ocupada | Feche o outro terminal que está rodando o projeto, ou reinicie o computador. |
| Os números do painel mudaram depois de testes | Rode `.venv\Scripts\python manage.py seed` na pasta `backend` para voltar ao estado da demonstração. |

**Para mostrar no celular** (mesma rede Wi-Fi do notebook): rode o back-end com `runserver 0.0.0.0:8000`, inclua o IP do notebook em `DJANGO_ALLOWED_HOSTS` e `CORS_ALLOWED_ORIGINS`, crie `frontend/.env.local` com `NEXT_PUBLIC_API_URL=http://<ip-do-notebook>:8000/api` e abra `http://<ip-do-notebook>:3000` no celular. Ou abra o painel no navegador do notebook com a visualização de celular (F12, ícone de celular).

## API

| Método | Rota | Uso |
| --- | --- | --- |
| GET | `/api/products/` | Catálogo. Aceita os filtros `?gender=`, `brand=`, `family=`, `q=`, `promo=1` e `sort=price_asc\|price_desc\|discount\|rating` |
| GET | `/api/products/<slug>/` | Produto com os relacionados |
| POST | `/api/auth/register/` e `/api/auth/login/` | Retorna `{ token, user }` |
| GET | `/api/auth/me/` | Dados do cliente e favoritos (com token) |
| POST | `/api/favorites/<slug>/` | Liga ou desliga um favorito |
| GET, POST | `/api/orders/` | Lista ou cria pedidos |
| POST | `/api/assistant/` | `{ message, context }` retorna `{ reply, products, suggestions }` |
| GET | `/api/coupons/` · POST `/api/coupons/validate/` | Cupons do cliente e validação no checkout |
| GET | `/api/loyalty/` · POST `/api/loyalty/redeem/` | Pontos, nível, extrato e resgate |
| GET | `/api/admin/dashboard/?days=30` | Indicadores, séries, ranking e análises (só equipe) |
| GET, PATCH | `/api/admin/orders/` e `/api/admin/orders/<id>/` | Pedidos e mudança de status (só equipe) |
| GET, PATCH | `/api/admin/products/` e `/api/admin/products/<slug>/` | Estoque e preço (só equipe) |

## Estrutura

```
backend/
  config/            configuração do Django
  store/             modelos, API, assistente virtual e comando seed
  store/admin_api.py painel do dono: indicadores e análises
  store/loyalty.py   regras do programa de fidelidade
  store/data/products.json   catálogo (fonte única dos produtos)
frontend/
  src/app/           páginas: início, /produto/[slug], /conta, /checkout, /painel
  src/components/admin/  painel do dono e gráficos
  src/components/    Hero, vitrine, famílias, assistente, sacola…
  src/lib/           cliente da API e estado (sacola, login, favoritos)
  public/p/          fotos de produto recortadas (WebP)
  public/hero/       frascos recortados do hero
```

## Próximos passos para virar loja de verdade

- Gateway de pagamento real (Mercado Pago, Pagar.me ou Stripe) e cálculo de frete (Melhor Envio ou Correios).
- Trocar o assistente por regras por um modelo de linguagem, mantendo o mesmo formato de resposta da API.
- PostgreSQL, upload de imagens pelo painel e deploy (front na Vercel, API no Railway ou Render).
- Logo e identidade visual da loja.

> As fotos de produto são das marcas (Lattafa, Afnan e Armaf) e estão aqui só para a demonstração. Para publicar, use fotos próprias ou autorizadas pelo distribuidor.
