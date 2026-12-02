# Plano da Carta C3 — Segundo Cérebro

O Minha Rotina vai oferecer ao participante uma consulta de progresso diário em linguagem natural pelo Codex. Essa é a aplicação de Visualização de Dados escolhida para o N3. A entrega usa a API, o PostgreSQL e o servidor MCP na máquina da apresentação.

## Ferramentas e rotas

| Ferramenta | Entrada e comportamento | Rotas existentes |
|---|---|---|
| `buscar_metas` | Recebe um trecho do nome e, opcionalmente, a indicação de incluir metas encerradas. Ignora acentos e diferenças entre maiúsculas e minúsculas, percorre todas as páginas e devolve ID, nome, unidade, data de início e status das correspondências. Por padrão, retorna metas não encerradas. | `GET /participants/{id}/goals` |
| `consultar_progresso_diario` | Recebe o ID da meta e a data. Usa o dia atual em `America/Sao_Paulo` quando a data é omitida. Confere se a meta pertence ao participante configurado e retorna o total praticado, a unidade, o alvo e se o dia foi cumprido. | `GET /goals/{id}` e `GET /goals/{id}/progress` |

O participante de teste é definido na configuração do servidor. O Codex usa o ID retornado pela busca. Se houver várias correspondências, pergunta qual meta a pessoa quer consultar, usando a unidade, o status e a data de início para distingui-las. Se a busca vier vazia, informa isso e pede outro nome. Metas encerradas continuam disponíveis para consultas históricas.

## Implementação e demonstração

O servidor terá um ponto de entrada TypeScript no mesmo repositório, com processo separado via `stdio`. A dependência prevista no `package.json` é o SDK oficial `@modelcontextprotocol/server`, cuja versão será validada com o Codex na implementação. O MCP usa a URL local da API e as regras de negócio já existentes. As entidades envolvidas são Participante, Meta de hábito e Registro de prática.

Um comando local prepara, pela API, um participante fictício e uma meta diária de 30 minutos com dois registros que somam 20 minutos. Na demonstração, a pergunta “Quanto caminhei hoje?” deve produzir uma resposta equivalente a “Você caminhou 20 de 30 minutos. Faltam 10 minutos para cumprir a meta de hoje.” A evidência deve mostrar o Codex chamando as duas ferramentas com sucesso.

## Maior risco e validação com o professor

O enunciado geral pede CRUD por entidade. O plano preserva o contrato atual da API, incluindo o encerramento de metas e a manutenção do histórico. Conforme informado por Felipe, o professor aceitou esse contrato; data e detalhes da conversa não foram registrados ([conferência da entrega N3](../entrega-n3.md)). O maior risco técnico é a compatibilidade da versão do SDK com o Codex, ainda sem evidência registrada: a issue #29 foi fechada com o roteiro, sem anexo da execução. O resultado da revisão dos filtros de listagem, da configuração local e da documentação está na [conferência da entrega N3](../entrega-n3.md).

[Enunciado do N3](https://github.com/placidodaniel/backend-aulas-satc/blob/main/Projeto%20Final/projeto-final.md) · [SDK oficial do MCP para TypeScript](https://github.com/modelcontextprotocol/typescript-sdk) · [Contrato da API](../contrato-da-api.md)
