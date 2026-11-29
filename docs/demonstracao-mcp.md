# Minha Rotina: preparação da demonstração do MCP

O comando `pnpm demo:prepare` monta o cenário fictício usando somente as rotas da API, para que qualquer integrante repita a apresentação.

## Passo a passo

1. Suba o banco e a API conforme o [README](../README.md#como-executar) e deixe `pnpm dev` em execução.
2. Em outro terminal, na raiz do projeto, rode:

   ```bash
   pnpm demo:prepare
   ```

3. A saída tem este formato (IDs e data variam):

   ```text
   Cenário de demonstração pronto.
   Meta: Caminhada (<uuid-da-meta>)
   Progresso em <AAAA-MM-DD>: 20 de 30 minutos.

   Configure o servidor MCP com este participante:
   MCP_PARTICIPANT_ID=<uuid-do-participante>
   ```

4. Copie a linha `MCP_PARTICIPANT_ID=...` para o `.env`, que o script `pnpm mcp` carrega. Se o cliente MCP definir variáveis próprias, informe o mesmo valor nele.

Se a API usar outro endereço, defina `MCP_API_URL` no `.env`; o padrão é `http://127.0.0.1:3333`.

## O que o comando faz

| Passo | Rota |
|---|---|
| Procura o participante `demonstracao.mcp@example.com` e o cria se não existir | `GET /participants`, `POST /participants` |
| Encerra as metas abertas desse participante | `GET /participants/{id}/goals`, `POST /goals/{id}/closure` |
| Cria a meta “Caminhada”, de 30 minutos, com início hoje | `POST /goals` |
| Registra 12 e 8 minutos hoje | `POST /goals/{id}/records` |
| Confere o progresso do dia | `GET /goals/{id}/progress` |

“Hoje” é a data em `America/Sao_Paulo`.

## Repetição

- O resultado esperado é sempre 20 de 30 minutos, em uma única meta aberta.
- O UUID do participante se mantém no mesmo banco; não é preciso reconfigurar o MCP.
- Cada execução cria uma meta nova. As anteriores ficam encerradas, com o histórico, porque a API não tem exclusão. Elas aparecem na busca do MCP apenas com `incluirEncerradas`.
- O comando encerra **todas** as metas abertas do participante de demonstração. Não use esse participante para dados que queira manter abertos.
- Rode de novo no dia da apresentação: o cenário vale para o dia em que foi preparado.
- Se o comando falhar no meio, execute-o novamente.
