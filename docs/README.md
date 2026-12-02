# Documentação do Minha Rotina

Status: operações de participantes, metas, registros, histórico e progresso diário implementadas e integradas à `main` pelo PR #17.

Esta documentação segue a organização do projeto de referência `lupia-sales-voice`, adaptada à entrega da disciplina de Backend.

## Por onde começar

1. [Planejamento do projeto](./requirements/mvp.md): problema, escopo e regras acordadas.
2. [Vocabulário do domínio](../CONTEXT.md): significado dos termos e relacionamentos.
3. [Modelo de domínio](./modelo-de-dominio.md): dados e diagrama das tabelas.
4. [Contrato da API](./contrato-da-api.md): operações e exemplos de JSON.
5. [Desenho técnico](./architecture/system-design.md) e [estrutura de pastas](./architecture/project-structure.md): tecnologias, organização e responsabilidades.
6. [Plano de implementação](./implementation/roadmap.md): divisão do grupo e sequência de entrega.
7. [Roteiro de testes](./testing/roteiro-de-testes.md) e [autoavaliação](./autoavaliacao.md): verificação da entrega.
8. [Plano da Carta C3 — Segundo Cérebro](./implementation/plano-da-carta-mcp.md), [preparação da demonstração](./demonstracao-mcp.md) e [roteiro no Codex](./implementation/demonstracao-carta-c3.md).
9. [Conferência da entrega N3](./entrega-n3.md): requisitos, lacunas e aceitação do contrato pelo professor, conforme informado por Felipe.
10. [Histórico de implementação](./implementation/historico-de-implementacao.md).

## Organização

| Documento | Conteúdo |
|---|---|
| `modelo-de-dominio.md` | Entidades, atributos, relacionamentos e diagrama das tabelas exigidos na entrega |
| `contrato-da-api.md` | Rotas, JSON de entrada e saída e erros exigidos na entrega |
| `autoavaliacao.md` | Conferência dos critérios P1 a P10 com evidências da implementação |
| `architecture/system-design.md` | Estrutura do backend e responsabilidades das camadas |
| `implementation/roadmap.md` | Ordem de implementação, divisão entre três integrantes e preparação da apresentação |
| `testing/roteiro-de-testes.md` | Cenários de sucesso, validação, recurso inexistente e violação das regras |

Os documentos distinguem decisões confirmadas de propostas técnicas. O [README da raiz](../README.md) apresenta o projeto. Os documentos originais do professor estão preservados em [enunciado/](./enunciado/README.md), incluindo [avaliação](./enunciado/AVALIACAO.md) e [arquitetura](./enunciado/ARQUITETURA.md).

## Entregas

- **15/10/2026:** todos os contratos.
- **22/10/2026:** projeto completo.

Mês e ano considerados pelo contexto da sessão; horários ainda não informados. O [plano de implementação](./implementation/roadmap.md) separa os dois marcos.

## Integrantes

- Felipe Rossetto da Silva.
- João Otávio Benedet Zanette.
- Renan Floriano.