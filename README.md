<p align="center"><img src="icons/icon-192.png" width="96" alt="Logo Ca$a"></p>

<h1 align="center">Ca$a</h1>
<p align="center"><b>As contas da família num lugar só.</b><br>O que vence, o que sobra e o que está investido. O que um lança, o outro vê na hora.</p>

<p align="center">
  <img src="docs/celular-contas.png" width="180" alt="Contas do mês">
  <img src="docs/celular-mercado.png" width="180" alt="Lista do mercado">
  <img src="docs/celular-desejos.png" width="180" alt="Lista de desejos">
  <img src="docs/celular-reserva.png" width="180" alt="Reserva e projeção">
</p>
<p align="center"><i>Telas com dados de exemplo (família fictícia).</i></p>

---

## O que ele faz

- **Quanto vai sobrar, logo de cara:** a tela principal mostra em número grande quanto sobra no fim do mês e uma barra com o que já foi pago, o que falta pagar e o que sobra. O que sobra passa para o mês seguinte.
- **Contas por urgência:** atrasadas, próximos 7 dias e mais para frente, com "vence hoje", "em 3 dias". Um toque no círculo marca como paga (e dá para desfazer). Contas que se repetem aparecem sozinhas; parcelas contam até acabar; o valor pode mudar só num mês (luz, cartão).
- **Botão Lançar:** escolhe em palavras simples entre conta para pagar, gasto que já fez ou dinheiro que entrou.
- **Lista de compras com carrinho:** no mercado, toque no círculo de cada item que colocar no carrinho; o topo mostra o total do carrinho, da lista e quanto sobra do limite. Em "Terminei as compras", os itens vão para "Já tem em casa" e voltam sozinhos para a lista no mês seguinte. Categorias automáticas, ordem alfabética e quantidade.
- **Lista de desejos:** o que a família quer comprar, por prioridade, com a previsão de quando cada item cabe na sobra, em ordem.
- **Reserva e investimentos (em azul):** registre os aportes; o rendimento é estimado com o CDI do dia, direto do Banco Central. Projeção de 12 meses até a meta.
- **Família:** cada casa cria a sua com o sobrenome ("Ca$a Silva") e convida os outros com um código.
- **Funciona no PC e no celular:** no navegador ou instalado na tela inicial (Android e iPhone). Tema escuro e claro.
- **Privacidade:** cada família só enxerga os próprios dados; qualquer pessoa pode excluir a própria conta pelo app.

<p align="center"><img src="docs/pc-contas.png" width="720" alt="Versão para PC"></p>

## Experimente sem instalar nada

Baixe o projeto e dê dois cliques no `index.html`. Sem configuração, ele abre em **modo demonstração**, com dados de exemplo guardados só no seu navegador.

## Monte a Ca$a da sua família (grátis, uns 20 minutos)

O passo a passo completo, com cada clique, está em **[PUBLICAR.md](PUBLICAR.md)**. Em resumo:

1. **Supabase** (banco de dados): crie um projeto e rode `supabase/schema.sql` no SQL Editor.
2. **Netlify** (site): importe este repositório (ou arraste a pasta) e cadastre `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
3. Abra o endereço, crie sua conta e a sua família, e mande o código de convite para quem mora com você.

## Como é feito

HTML, CSS e JavaScript puros, sem etapa de build. Banco, login e atualização ao vivo pelo [Supabase](https://supabase.com); taxa do CDI pela [API do Banco Central (SGS)](https://dadosabertos.bcb.gov.br/dataset/12-taxa-de-juros---selic).

| Pasta / arquivo | Para quê |
|---|---|
| `index.html`, `js/app.js`, `css/styles.css` | O app (telas, regras e visual) |
| `js/config.js` | Endereço e chave pública do seu Supabase |
| `supabase/schema.sql` | Tabelas, segurança por família, convite e exclusão de conta |
| `supabase/exemplo-contas-iniciais.sql` | Exemplo (fictício) de como lançar contas iniciais por SQL |
| `scripts/gerar-config.js`, `netlify.toml` | Preenchem o `config.js` a partir das variáveis do Netlify |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalar no celular como app |
| `privacidade.html` | Política de privacidade e termos de uso |

## Licença

[MIT](LICENSE): pode usar, mudar e distribuir, mantendo o aviso de copyright.
