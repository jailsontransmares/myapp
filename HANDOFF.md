# Meu treino: handoff para o Codex

App pessoal de musculação, em português do Brasil. O usuário monta a ficha por dia da semana, registra cada série e acompanha a evolução das cargas.

## Estado atual

- Funciona como uma página única: `index.html`, com HTML, CSS e JavaScript puro, sem dependências nem build.
- A versão em uso é um artefato privado do Claude. Ela grava em `window.claude.use("db")`, uma API que **só existe dentro do Claude**.
- Este pacote inclui `claude-shim.js`, que imita essa API com `localStorage` para o app rodar localmente.
- **Principal pendência:** trocar o shim por backend e login reais. Sem isso, os dados ficam presos a um navegador.
- Os treinos já registrados no artefato não estão neste pacote. Ele leva apenas a ficha inicial.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `index.html` | App completo. Igual ao artefato, com uma linha a mais que carrega o shim |
| `claude-shim.js` | Substituto local de `db` e `user`, só para desenvolvimento |
| `ficha.json` | Ficha inicial. Chave = dia da semana (0 = domingo, 1 = segunda) |
| `tests/smoke.py` | Teste de fumaça com Playwright |

## Como rodar

```bash
python3 -m http.server 8000     # abra http://localhost:8000
python3 tests/smoke.py          # requer playwright e chromium
```

Não abra por `file://`: o carregamento de `ficha.json` falha. Para voltar ao estado inicial, limpe os dados do site no navegador.

## Telas

| Rota | O que faz |
|---|---|
| `#treino` | Séries do dia com kg, repetições e conclusão; última marca; aviso de aumento de carga; descanso; cardio, esforço e observações |
| `#ficha` | Adicionar, editar, reordenar e excluir exercícios nos sete dias, com desfazer na exclusão |
| `#evolucao` | Gráfico por exercício, séries feitas por semana (8 semanas) e histórico com ver, abrir e excluir |

## Dados

Caminho base: `data/users/<id>/lists/`.

**`plan/<dia>`**

```json
{ "items": [{ "id": "d1e0", "name": "Supino reto com halteres", "sets": 4, "reps": "6–10", "rest": 90, "alt": false, "tip": "Pés firmes" }], "updatedAt": 0 }
```

**`sessions/<AAAA-MM-DD>-<dia>`**

```json
{ "date": "2026-12-16", "day": 3, "finished": false, "cardio": "10", "effort": "7", "note": "",
  "entries": [{ "id": "d3e0", "name": "Step-up em banco baixo", "reps": "8–10/lado", "rest": 75, "alt": false, "tip": "",
    "sets": [{ "kg": 27.5, "reps": 10, "done": true }] }], "updatedAt": 1797455526218 }
```

- `reps` da ficha é texto: aceita `8–12`, `8–10/lado` e `30–45 s`.
- `kg` e `reps` da série são número ou `""`. A tela usa vírgula decimal; o dado salvo usa ponto.
- `rest` está em segundos. `alt` marca exercícios feitos de forma alternada no mesmo dia.
- `cardio` e `effort` são texto. `updatedAt` é em milissegundos e pode faltar na ficha inicial.

## Regras que devem ser mantidas

1. **Preenchimento rápido:** marcar uma série vazia copia carga e repetições da última vez.
2. **Última vez:** busca a sessão anterior mais recente com o mesmo `id` ou o mesmo nome, ignorando maiúsculas.
3. **Aumentar a carga:** o aviso aparece quando a última sessão teve ao menos o número de séries atual, alguma com carga, e todas atingiram o topo da faixa. Não vale para exercícios por tempo.
4. **Descanso:** começa ao marcar a série e usa horário de término, então não atrasa com a aba em segundo plano.
5. **Ficha alterada:** exercícios sem registro seguem a ficha nova. Os já registrados são preservados. Treino concluído não muda.
6. **Data local:** nunca usar `toISOString()` para a data do treino.
7. **Gravação:** espera 500 ms, uma gravação por documento de cada vez. O rascunho local só é apagado após a confirmação, e as falhas temporárias são repetidas a cada 5 s.
8. **Texto do usuário:** passar por `esc()` antes de entrar no HTML.

## Interface

- Estética próxima do iOS: limpa, em verde, branco e cinza, com temas claro e escuro.
- Prioridade para o celular, entrada rápida e poucos campos obrigatórios.
- No máximo três cards por linha no desktop e dois no celular.
- Sem ícones decorativos, emojis, contadores ou subtítulos redundantes.
- Menu lateral recolhível sobre o conteúdo no celular e fixo no desktop. Modais centralizados.
- Alvos de toque de 44 px, foco visível e respeito a `prefers-reduced-motion`.

## Limitações conhecidas

- Sem internet, a página não abre. Com ela já aberta, o que for digitado fica guardado e é enviado depois.
- Renomear um exercício separa o histórico dele no gráfico, que agrupa por nome.
- Não há semana de descarga automática. O plano prevê cortar 30% a 40% das séries na semana 9.
- Não há registro de peso e cintura, nem exportação de dados.
- O histórico carrega até 600 sessões e lista as 60 mais recentes.
- Testado em Chromium, com dados de exemplo. Falta testar em Safari e em aparelho real.

## Próximos passos sugeridos

1. Definir onde o app será publicado e qual será o login.
2. Criar o backend. Sugestão, ainda não aprovada pelo usuário: Supabase, com tabelas `plans` e `sessions`, e RLS limitando cada linha ao próprio `user_id`.
3. Substituir o shim mantendo a mesma interface: `collection().orderBy().limit().onSnapshot()`, `doc().set()`, `doc().delete()` e `user.id()`. Assim as telas não mudam.
4. Tornar o app instalável e utilizável sem internet (PWA).
5. Avaliar, com o usuário: semana de descarga, peso e cintura, exportação.

## Critérios de aceite da migração

- O teste de fumaça passa.
- Uma série marcada no celular aparece no computador com a mesma conta.
- Uma conta não lê nem altera dados de outra.
- Uma série marcada sem internet, com o app aberto, é salva quando a conexão volta.
- Nenhuma chave secreta vai para o código do navegador.

## Prompt inicial

> Leia `HANDOFF.md` e rode o app e o teste de fumaça. Depois, sem alterar o código, proponha um plano curto para trocar `claude-shim.js` por backend e login reais, mantendo as telas e as regras. Liste as decisões que dependem de mim e espere meu ok.
