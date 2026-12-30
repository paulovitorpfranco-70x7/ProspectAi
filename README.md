# ProspectAI

Ferramenta pessoal para encontrar negócios locais sem site e organizar a abordagem comercial.

> **Projeto pessoal em desenvolvimento.** Uso de uma pessoa só; não é um produto à venda.

## Demonstração

**[Abrir a demonstração](https://paulovitorpfranco-70x7.github.io/ProspectAi/)**, sem conta e sem instalar nada.

As empresas são inventadas, a busca é simulada e nenhuma mensagem é enviada. As telas e as regras são as mesmas do sistema; só mudam as pontas que falariam com o Supabase, o Google e o WhatsApp ([`src/app/demo`](src/app/demo)).

## O problema

Prospectar cliente para desenvolvimento de sites é um trabalho manual: procurar negócios no mapa, ver quem não tem site, anotar o telefone e lembrar de retomar o contato. O sistema junta essas etapas.

## O que o sistema faz

- Busca negócios por setor e cidade no Google Places.
- Verifica se o site do negócio existe e se é um site próprio ou só um agregador de links.
- Dá uma pontuação de 0 a 100 a cada contato.
- Organiza os contatos em um funil, de novo a fechado.
- Monta a fila do dia: quem abordar, com qual mensagem e quando voltar a falar.
- Abre o WhatsApp ou o e-mail com a mensagem pronta. O envio é sempre manual.

Apesar do nome, não há modelo de IA no produto: a pontuação e as mensagens seguem regras escritas no código.

## Arquitetura

```mermaid
flowchart LR
  A[Angular 21] -->|login e dados| B[(Supabase<br/>PostgreSQL + Auth)]
  A -->|busca, com o token do login| C[Edge Function<br/>Deno]
  C -->|chave só no servidor| D[Google Places]
```

O código tem quatro camadas, e o ESLint barra importação na direção errada:

| Camada                                     | O que guarda                                 |
| ------------------------------------------ | -------------------------------------------- |
| [`domain`](src/app/domain)                 | Regras puras, sem Angular nem Supabase       |
| [`application`](src/app/application)       | Casos de uso e contratos                     |
| [`infrastructure`](src/app/infrastructure) | Supabase, Google Places e envio de mensagens |
| [`presentation`](src/app/presentation)     | Telas e estado, com NgRx Signals             |

## Três trechos para começar

- **Quando voltar a falar:** [`machine.ts`](src/app/domain/outreach/machine.ts) decide a próxima mensagem e o intervalo a partir da resposta do contato.
- **Registro e estado juntos:** [`registrar_envio_outreach`](supabase/migrations/20260804000000_outreach_cadence.sql) grava o envio e atualiza o contato na mesma transação.
- **Quem vê cada contato:** [`require_login.sql`](supabase/migrations/20261229000000_require_login.sql) limita cada pessoa aos próprios contatos, no banco. A função de busca confere o login de novo, porque a chave pública do site também é um token válido.

## Como rodar

Precisa de Node 24, pnpm, Docker e da [CLI do Supabase](https://supabase.com/docs/guides/local-development).

```bash
pnpm install
supabase start
pnpm start
```

O cadastro é fechado. Crie um usuário no painel local do Supabase, em **Authentication > Users**, e entre com ele em `http://localhost:4200`.

A busca precisa de uma chave do Google Places. Guarde `GOOGLE_PLACES_API_KEY=sua-chave` em `supabase/.env.local`, que o Git ignora, e rode em outro terminal:

```bash
supabase functions serve --env-file supabase/.env.local
```

Para abrir só a demonstração, sem Docker nem Supabase:

```bash
pnpm install
pnpm start:demo
```

## Testes

```bash
pnpm test
pnpm lint
```

Os testes que gravam no banco são pulados por padrão. Para incluí-los, deixe o Supabase local ligado e informe `SUPABASE_TEST_EMAIL` e `SUPABASE_TEST_PASSWORD`.

## Limites conhecidos

- Feito para uma pessoa. As regras do banco separam os contatos por dono, mas não há equipes nem papéis.
- As mensagens prontas cobrem dois setores; os demais usam o texto geral.
- A fila carrega todos os contatos de uma vez.

## Como foi feito

Projeto próprio, desenvolvido com assistência de IA. A ideia, as regras de abordagem e as mensagens são minhas.

**Paulo Franco** · [LinkedIn](https://www.linkedin.com/in/paulo-vitor-pereira70x7-franco-2a2708121)
