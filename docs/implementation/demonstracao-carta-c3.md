# Demonstração da Carta C3 no Codex — issue #29

Pré-requisitos: issues #26 e #27 integradas, Node.js 24+, pnpm 11.10.0, Docker Compose e Codex CLI local configurado. Execute na raiz do repositório. Use somente dados fictícios.

## 1. Subir o ambiente

```bash
pnpm install --frozen-lockfile
# Apenas se .env ainda não existir:
cp .env.example .env
docker compose up -d --wait
pnpm db:migrate
pnpm dev
```

No PowerShell, substitua `cp .env.example .env` por `Copy-Item .env.example .env` se necessário. Mantenha o terminal da API aberto. Swagger: http://localhost:3333/docs/.

## 2. Preparar dados fictícios

Em outro terminal na raiz:

```bash
node scripts/prepare-mcp-demo.mjs
```

O script cria um participante novo com e-mail único, uma meta Caminhar de 30 minutos e dois registros de 10 minutos na data atual em America/Sao_Paulo. Valida o progresso pela API e imprime o UUID do participante. Cada execução cria dados novos para evitar acumular registros; não apaga dados existentes. Em caso de falha, corrija a causa e execute novamente.

Resultado esperado: `unit: MINUTES`, `dailyTarget: 30`, `totalCompleted: 20`, `completed: false`. Esta verificação HTTP é preparatória, não é evidência de execução MCP.

## 3. Configurar MCP via stdio

Com Codex fechado, adicione ao arquivo de configuração pessoal `~/.codex/config.toml` (no Windows, `%USERPROFILE%/.codex/config.toml`). Preserve as outras configurações. Substitua o caminho absoluto e UUID pelos valores locais:

```toml
[mcp_servers.minha_rotina]
command = "node"
args = ["--env-file-if-exists=.env", "--import", "tsx/esm", "src/infra/mcp/server.ts"]
cwd = "C:/caminho/minha-rotina"

[mcp_servers.minha_rotina.env]
MCP_PARTICIPANT_ID = "UUID-IMPRESSO-PELO-SCRIPT"
MCP_API_URL = "http://127.0.0.1:3333"
```

O comando equivale ao script `pnpm --silent mcp` do package.json, evitando problemas com shims do pnpm no Windows. Se node não estiver no PATH do Codex, informe o caminho absoluto do executável Node 24+. Não execute outro servidor MCP manualmente: o Codex inicia o processo stdio. Não versione a configuração pessoal.

```bash
codex mcp list
codex
```

Na sessão, use `/mcp` para verificar a disponibilidade de `buscar_metas` e `consultar_progresso_diario`. Se não aparecerem, confira cwd, UUID, dependências, API e reinicie a sessão.

## 4. Demonstrar

Abra uma sessão nova e pergunte exatamente:

> Quanto caminhei hoje?

O Codex deve chamar `buscar_metas` para localizar Caminhar pelo nome e usar o identificador retornado em `consultar_progresso_diario`, para a data de hoje. Não forneça o UUID da meta nem o resultado na pergunta. Se não usar as ferramentas, registre a falha e repita em nova sessão instruindo a usar o MCP Minha Rotina, sem informar os valores esperados.

Resposta esperada (exemplo, não execução real): “Hoje você caminhou 20 de 30 minutos. Faltam 10 minutos e o dia ainda não foi cumprido.”

## 5. Evidência e critérios de aceite

Capture a sessão real do Codex com a pergunta, as duas chamadas em ordem, os resultados bem-sucedidos e a resposta final. Expanda os detalhes das ferramentas, se disponíveis. Salve o print em `docs/implementation/evidencias/carta-c3-codex.png` ou anexe vídeo/log real à issue #29. Não inclua tokens ou credenciais. Se a demonstração passar da meia-noite em São Paulo, prepare novos dados antes de repetir.

- [ ] PostgreSQL e API iniciados; dados fictícios preparados.
- [ ] MCP stdio conectado ao Codex.
- [ ] `buscar_metas` chamada com sucesso.
- [ ] `consultar_progresso_diario` chamada em seguida com sucesso.
- [ ] Resposta confirma 20 de 30 minutos e dia não cumprido.
- [ ] Evidência real anexada à issue ou ao PR.

Status: execução local e captura pendentes. Este roteiro não substitui a evidência real.
