# Demonstração da Carta C3 no Codex — issue #29

Roteiro para registrar a evidência do MCP chamado pelo Codex. A preparação dos dados fictícios está em [Demonstração do MCP](../demonstracao-mcp.md); aqui ficam só a configuração do Codex e a execução.

Pré-requisitos: API em execução (`pnpm dev`), `pnpm demo:prepare` já executado, Node.js 24+ e Codex CLI configurado. Use somente dados fictícios.

## 1. Configurar o MCP no Codex

Com o Codex fechado, adicione a `~/.codex/config.toml` (no Windows, `%USERPROFILE%/.codex/config.toml`), preservando o restante. Use o caminho absoluto do repositório. O servidor lê `MCP_PARTICIPANT_ID` (e, se quiser, `MCP_API_URL`) do `.env.local` do `cwd`, onde o passo 4 de [Demonstração do MCP](../demonstracao-mcp.md) já pede para colocá-lo; não repita esses valores aqui:

```toml
[mcp_servers.minha_rotina]
command = "node"
args = ["--env-file-if-exists=.env", "--env-file-if-exists=.env.local", "--import", "tsx/esm", "src/infra/mcp/server.ts"]
cwd = "C:/caminho/minha-rotina"
```

Os `args` repetem o script `mcp` do `package.json` sem passar pelo `pnpm`, evitando problemas com shims no Windows; se esse script mudar, atualize o trecho. Se `node` não estiver no PATH do Codex, use o caminho absoluto do executável. O Codex inicia o processo stdio sozinho: não suba o servidor manualmente. Não versione essa configuração.

Confira com `codex mcp list`, abra o `codex` e use `/mcp` para ver `buscar_metas` e `consultar_progresso_diario`. Se não aparecerem, revise `cwd`, o `MCP_PARTICIPANT_ID` no `.env.local`, as dependências e a API, e reinicie a sessão.

## 2. Demonstrar

Em uma sessão nova, pergunte exatamente:

> Quanto caminhei hoje?

O Codex deve chamar `buscar_metas` para localizar a meta Caminhada e usar o ID retornado em `consultar_progresso_diario`, para a data de hoje. Não informe o UUID da meta nem o resultado esperado. Se ele não usar as ferramentas, registre a falha e repita em nova sessão pedindo para usar o MCP Minha Rotina, sem informar os valores esperados.

Resposta esperada (exemplo): "Hoje você caminhou 20 de 30 minutos. Faltam 10 minutos e o dia ainda não foi cumprido."

Se a demonstração passar da meia-noite em São Paulo, rode `pnpm demo:prepare` de novo antes de repetir.

## 3. Evidência

Capture a sessão real com a pergunta, as duas chamadas em ordem, os resultados e a resposta final, sem tokens ou credenciais. Anexe o print ou vídeo à issue #29. O acompanhamento dos critérios de aceite fica na própria issue.
