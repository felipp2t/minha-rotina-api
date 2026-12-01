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

4. Copie a linha `MCP_PARTICIPANT_ID=...` para o `.env.local` (ignorado pelo Git; o `.env` é versionado), que o script `pnpm mcp` carrega. Se o cliente MCP definir variáveis próprias, informe o mesmo valor nele.

Se a API usar outro endereço, defina `MCP_API_URL` no `.env.local`; o padrão é `http://127.0.0.1:3333`.

## O que o comando faz

| Passo | Rota |
|---|---|
| Cria um participante fictício com e-mail único | `POST /participants` |
| Cria a meta “Caminhada”, de 30 minutos, com início hoje | `POST /goals` |
| Registra 12 e 8 minutos hoje | `POST /goals/{id}/records` |
| Confere o progresso do dia | `GET /goals/{id}/progress` |

“Hoje” é a data em `America/Sao_Paulo`.

## Repetição

- Cada execução cria um participante fictício e uma meta próprios. Copie o novo `MCP_PARTICIPANT_ID` para a configuração do MCP.
- O comando confirma que os dois registros somam 20 de 30 minutos e que o dia ainda não foi cumprido.
- Rode de novo no dia da apresentação para preparar dados para a data atual.
- Se uma execução falhar, rode novamente. A API mantém os dados que já tiver gravado para aquele participante fictício.
