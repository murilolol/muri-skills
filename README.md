<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/hero-dark.svg?v=2">
  <img src="assets/readme/hero-light.svg?v=2" width="100%" alt="muri-skills: skills que ensinam agentes de código a entregar trabalho pronto. Uma paleta de comandos mostra /muri-video sendo chamada com o pedido “vídeo de lançamento do app”.">
</picture>

<p align="center">
  <b>Português</b> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="#01--muri-video">muri-video</a> &nbsp;·&nbsp;
  <a href="#02--muri-saver">muri-saver</a> &nbsp;·&nbsp;
  <a href="#03--muri-design">muri-design</a> &nbsp;·&nbsp;
  <a href="#04--stack-curada">Stack curada</a> &nbsp;·&nbsp;
  <a href="#como-instalar">Como instalar</a>
</p>

Uma skill é uma pasta com um `SKILL.md`: instruções, referências e scripts que o agente de código carrega sozinho quando a tarefa pede. Este repositório reúne as três skills que eu escrevi e a stack de terceiros que uso junto com elas, com crédito a cada autor.

É para quem trabalha com **Claude Code**, **Codex** ou **Antigravity** e quer que o agente entregue trabalho com acabamento, não rascunho. Instale só o que resolve o seu problema.

https://github.com/user-attachments/assets/55dd9c05-ae6c-4bb2-bb28-1ceb2cdea539

<sub><b>Ligue o som:</b> o vídeo é narrado e o player do GitHub começa mudo. Se não carregar, <a href="https://github.com/user-attachments/assets/55dd9c05-ae6c-4bb2-bb28-1ceb2cdea539">abra o vídeo</a>. Feito com a própria muri-video, em 58 s; telas reais do agente num projeto fictício.</sub>

<details>
<summary>Transcrição</summary>

Agentes de código escrevem rápido. Mas entregam pela metade: o rascunho parece pronto, e o acabamento sobra pra você.

O muri-skills muda isso. São skills, instruções que o agente carrega sozinho, para trabalhar com processo do pedido à entrega.

Peça um vídeo, e a muri-video conduz como uma produtora: briefing, roteiro, direção visual, cenas e render. A cada etapa, ela para e espera o seu ok. Este vídeo foi feito assim.

Em sessão longa, o muri-saver corta o desperdício: o agente não relê o que já leu, sugere sessão nova quando o assunto muda, e não pula nenhum teste para economizar.

Para o resto, uma stack curada de outros autores, com crédito e licença de cada um. Instale só o que resolve.

Funciona no Claude Code, no Codex e no Antigravity. Uma linha para instalar. Grátis e de código aberto.

</details>

<table>
  <tr>
    <td width="33%"><img src="assets/video/problema.jpg" alt="Título: Entregam pela metade. Parece pronto."><br><sub><b>O problema:</b> o rascunho parece pronto</sub></td>
    <td width="33%"><img src="assets/video/processo.jpg" alt="Título: Instruções que o agente carrega sozinho, ao lado do Claude Code carregando a skill"><br><sub><b>A ideia:</b> instruções que o agente carrega sozinho</sub></td>
    <td width="33%"><img src="assets/video/muri-video.jpg" alt="Saída real do render deste vídeo ao lado do checklist briefing, roteiro, direção visual, cenas e render"><br><sub><b>muri-video:</b> para em cada etapa pro seu ok</sub></td>
  </tr>
  <tr>
    <td><img src="assets/video/muri-saver.jpg" alt="Claude Code carregando a skill muri-saver; título Corta o desperdício"><br><sub><b>muri-saver:</b> nada de reler, uma sessão por assunto</sub></td>
    <td><img src="assets/video/stack.jpg" alt="Stack curada por categoria, com autor e licença de cada skill"><br><sub><b>Stack:</b> crédito e licença de cada autor</sub></td>
    <td><img src="assets/video/instalar.jpg" alt="Marca muri-skills com o comando npx skills add murilolol/muri-skills"><br><sub><b>Instalar:</b> uma linha</sub></td>
  </tr>
</table>

## 01 · muri-video

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/card-muri-video-dark.svg?v=2">
  <img src="assets/readme/card-muri-video-light.svg?v=2" width="100%" alt="muri-video. Quando usar: institucional, lançamento de produto, resultados e dados, portfólio, vídeo para redes. Etapas: briefing, roteiro e voz, direção visual, cenas, som e render; todas, menos o som, param para aprovação. Entrega: 4 MP4 em 16:9 e 9:16, com e sem trilha, até 4K, legenda VTT; story e feed e revisão final por subagente quando pedidos.">
</picture>

<!-- gerado:muri-video -->
**Para que serve.** Conduz o agente por um processo de produtora para fazer vídeo institucional, de produto, de resultados ou de portfólio. Ele faz o briefing em rodadas de perguntas, escreve o roteiro para a voz, propõe direções visuais e storyboard e produz as cenas em Remotion (ou HyperFrames) com câmera 2.5D, som e legenda. Cada etapa marcada com ✋ pausa e espera a sua aprovação.

**Quando usar.** Institucional · lançamento de produto · resultados e dados · portfólio · vídeo para redes. Peça assim: `muri video, faz o vídeo de lançamento do app`

**O que você recebe.** Quatro MP4 (16:9 e 9:16, com e sem trilha, até 4K) e legenda VTT; quando você pede, peças de story e feed com texto por rede e uma revisão final por subagente.

```bash
npx skills add murilolol/muri-skills --skill muri-video
```
<!-- /gerado:muri-video -->

Depois, peça ao seu agente (Claude Code, Codex, Gemini CLI ou Antigravity) **"configura a muri-video"**: ele roda o `muri doctor` e o detector do FigCraft (`scripts/figcraft.mjs detectar`), mostra o que falta e pergunta se instala o FigCraft, em qual agente registra o MCP (usuário ou só o projeto) e qual pasta ele pode usar. Em todo vídeo a skill também pergunta o fps: 30, 60, 120 ou o valor que você digitar.

<details>
<summary>Como funciona, etapa por etapa</summary>

Cada ✋ é um ponto em que a skill para e espera o seu ok.

0. **Contexto frio.** Lê memória, tokens de tema, telas e a origem dos dados do produto.
1. **Briefing ✋.** Rodadas de perguntas com a opção recomendada primeiro, no estilo do `grill-me`.
2. **Roteiro e narração ✋.** Texto por cena escrito para a voz; o texto é aprovado antes de gastar cota de TTS.
3. **Direção visual ✋.** Três styleframes lado a lado; você escolhe um.
4. **Storyboard ✋.** Parte, tempo, o que aparece, plano e som de cada trecho.
5. **Produção ✋.** Dois pilotos primeiro, com QA de quadros em 16:9 e 9:16; depois as outras cenas, uma por vez.
6. **Som.** Trilha e efeitos depois que o visual trava, com o pico de cada som no quadro da ação.
7. **Render e entrega ✋.** Formatos em paralelo, áudio a −16 LUFS, VTT e os quatro MP4; peças de divulgação quando pedidas.
8. **Revisão final.** Um subagente revisa o filme; as correções obrigatórias entram antes da entrega.

**Motor.** Remotion por padrão, para vídeo longo dirigido pela narração e cheio de dados. [HyperFrames](https://github.com/heygen-com/hyperframes) (HeyGen, Apache-2.0) para peças curtas em HTML e GSAP; as skills dele são ativadas só dentro do projeto.

| Caminho | O que é |
|---|---|
| `SKILL.md` | Fluxo, regras de ouro e ferramentas |
| `references/` | Briefing, narração, motion, Remotion, HyperFrames, som, render, divulgação, revisão e lições aprendidas |
| `cli/muri.mjs` | CLI `muri`: `novo`, `versao`, `status`, `entregar`, `arquivar`, `retomar`. Cada versão é um worktree e nunca é sobrescrita |
| `scripts/` | Projeto avulso a partir do template e ativação das skills do HyperFrames por projeto |
| `ferramentas/` | Pranchas de QA, análise de sincronia e níveis de áudio, captura de telas reais em 2× |
| `template/hyperframes/` | Composição base para peças curtas |

**Requisitos (macOS, Linux e Windows).** Node 22+, FFmpeg, whisper-cpp e `chrome-headless-shell`; Python 3 para narração local e análise de batida (`kokoro-onnx soundfile transformers torch numpy librosa`). Os scripts são Node (`node …/*.mjs`), sem bash; comandos de instalação por sistema em [`references/versoes.md`](skills/muri-video/references/versoes.md) e `muri doctor` confere o ambiente.

> [!IMPORTANT]
> As cenas Remotion saem de um template próprio que ainda não é público. Sem ele, `muri novo` para com "Template não encontrado": aponte `MURI_VIDEO_REPO` para um repositório Remotion seu (branch `main`) ou use o motor HyperFrames, que funciona só com esta pasta.

</details>

## 02 · muri-saver

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/card-muri-saver-dark.svg?v=2">
  <img src="assets/readme/card-muri-saver-light.svg?v=2" width="100%" alt="muri-saver. Um medidor de contexto mostra a sessão no trecho enxuto com a skill, e inchando sem ela. Com o kit completo, um diagrama mostra você pedindo e aprovando, seu agente planejando e revisando, o Gemini com varredura e resumo e o Codex com revisão e código. Regras: uma sessão por assunto, nada de reler, texto antes de imagem, chamadas em lote, respostas diretas e qualidade não se negocia.">
</picture>

<!-- gerado:muri-saver -->
**Para que serve.** Um modo que fica ligado a conversa inteira e muda as instruções de trabalho do agente: ele busca antes de ler, não relê o que já está no contexto, salvo se o arquivo mudou, agrupa chamadas independentes, prefere o texto da página a um screenshot, só abre subagente quando um contexto separado compensa e sugere sessão nova quando o assunto muda. Com o kit completo, o trabalho mecânico pode ir para a cota de outro provedor (o Gemini varre e resume, o Codex revisa e implementa com o seu ok). O handoff automático entre sessões vem do ai-memory, instalado à parte.

**Quando usar.** Sessão longa e lenta · agente relendo arquivo · cota acabando antes do fim da semana · tarefa mecânica pesada. Peça assim: `muri saver`

**O que você recebe.** Respostas diretas, menos leitura repetida e sessões que terminam na hora certa, com menos contexto reenviado a cada turno. Nenhum teste necessário é pulado e nenhum requisito é cortado para economizar.

```bash
npx skills add murilolol/muri-skills --skill muri-saver
```
<!-- /gerado:muri-saver -->

Liga com `muri saver` e vale até você dizer `sair do muri-saver` ou pedir para desligar.

**Nesta pasta:** a skill, as referências e os dois scripts abaixo. **No [kit completo](https://github.com/murilolol/muri-saver):** hooks, guarda de contexto, status line, delegador para Gemini e Codex, relatório de consumo e instalador.

### Scripts

Sem dependências, com saída em inglês, como o resto da skill. Os caminhos abaixo valem para a skill instalada no Claude Code para o usuário:

```bash
npx skills add murilolol/muri-skills --skill muri-saver -g -a claude-code
# diagnóstico somente leitura (aceita --json e --home DIR)
node "$HOME/.claude/skills/muri-saver/scripts/checkup.mjs"
# ensaia o upgrade do ai-memory numa cópia
node "$HOME/.claude/skills/muri-saver/scripts/ai-memory-ensaio.mjs" --backup <backup.tar.gz> --bin <binário novo>
```

Sem `-g`, a skill vai para o projeto atual. Em outro agente ou num clone do repositório, troque pela pasta onde ela está.

- **`checkup.mjs`** confere cache de 1 h em subagente, skills sincronizadas do claude.ai, `~/AGENTS.md` duplicando o `CLAUDE.md`, ai-memory registrado por HTTP, `autoCompactWindow` global sem efeito, hook apontando para arquivo que sumiu e o peso da lista de skills. Não grava nada e não imprime tokens nem o conteúdo dos arquivos. Node 18+.
- **`ai-memory-ensaio.mjs`** extrai um backup numa pasta temporária, sobe o binário novo em outra porta, espera a migração e compara páginas, sessões, observações e schema. Não abre os dados reais. Precisa de Node 22.13+ ou do comando `sqlite3`; rodado só no macOS. Passo a passo, com rollback, em [`references/ai-memory-upgrade.md`](skills/muri-saver/references/ai-memory-upgrade.md).

<details>
<summary>Exemplo de saída (configuração e dados de teste)</summary>

`checkup.mjs`

```text
muri-saver checkup (read-only, nothing was changed)

[aviso] subagent-cache-ttl: subagentPromptCacheTtl asks for a 1h subagent cache
  why: A 1h cache write costs 2x the input price, a 5m write 1.25x; subagents default to 5m.
  fix: Remove "subagentPromptCacheTtl" from settings.json, unless your subagents often sit idle for more than 5 minutes.

[info] synced-skills: 1 skill(s) synced from claude.ai on disk and syncClaudeAiSkills is not false
  why: Synced skills join the skill list of every terminal session; disableClaudeAiConnectors does not cover them.
  fix: If you do not use them in the terminal, set "syncClaudeAiSkills": false in your user settings.json (downloaded copies can be moved to a .trash folder).

[ok] agents-md-duplicate: no readable ~/AGENTS.md

[aviso] ai-memory-transport: ai-memory is registered without the session bridge (user scope: 1, project entries: 0)
  why: Without the bridge no session id is sent, so calls without workspace/project can land in the wrong project.
  fix: Preview: ai-memory install-mcp --client claude-code --session-aware. Repeat with --apply to write it. Without --server-url <url> it can point a remote server at this machine, and a renamed entry needs --name <name>; add --auth-token if the server asks for one.

[ok] auto-compact-window: no global autoCompactWindow to override

[aviso] hook-scripts: hook(s) pointing to a missing file: Stop -> ~/hooks/notify.mjs
  why: A hook whose script is gone fails every time its event fires.
  fix: Restore the file or remove that hook from settings.json.

[info] skill-listing: 3 user/synced skill(s) listed, 153 characters of descriptions (plugin, project and bundled skills not counted)
  why: Every listed skill adds its name and description to the context.
  fix: Turn off the ones you do not use: "skillOverrides": { "<name>": "off" } in settings.json.
```

`ai-memory-ensaio.mjs` (da 3.6.4 para a 3.8.4)

```text
extracting the backup into /tmp/ai-memory-ensaio-XXXXXX/data
starting the new binary on 127.0.0.1:49399 (migrations run now)
pages        3 -> 3
sessions     0 -> 0
observations 0 -> 0
schema       115 -> 129
quick_check  ok
PASS: the copy migrated and nothing went missing
```

</details>

### Configurações que mais pesam

| Configuração | Por que pesa |
|---|---|
| `subagentPromptCacheTtl` | escrita de cache de 1 h custa mais que a de 5 min |
| `autoCompactWindow` | define até onde o contexto cresce, e cada turno o relê |
| `syncClaudeAiSkills` | skills do claude.ai entram na lista de toda sessão no terminal |
| `skillOverrides` | cada skill listada leva nome e descrição para o contexto |
| `AGENTS.md` copiado do `CLAUDE.md` | as mesmas regras entram duas vezes |
| ai-memory por HTTP | chamada sem projeto pode cair no projeto errado |

Como mudar e como desfazer cada uma: [`references/settings.md`](skills/muri-saver/references/settings.md).

<details>
<summary>Regras, delegação e perfis por tipo de tarefa</summary>

**Regras que ficam ligadas**

- Respostas sem preâmbulo e sem recapitular; nada de repetir código ou saída que já apareceu.
- Busca antes de ler, lê o trecho, não relê um arquivo que já está no contexto, salvo se ele mudou.
- Chamadas independentes saem juntas; schemas de ferramenta carregados uma vez.
- Subagente só quando um contexto separado compensa, com o modelo mais barato que resolve e um brief autocontido.
- Nunca troca de modelo sozinha; tarefa mecânica em esforço alto vira uma sugestão de uma frase.
- Tarefa concluída e pedido novo sem relação: sugere sessão nova; com o ai-memory instalado, o handoff é automático.
- Nunca pula um teste necessário, corta requisito ou para antes do fim para economizar.

**Quem faz o quê** (com o kit completo)

| Tarefa | Quem |
|---|---|
| Varredura ampla, "como X funciona", resumo de log, pesquisa, rascunho de doc | Gemini |
| Revisão de código, segunda opinião | Codex, só leitura |
| Implementação bem especificada, boilerplate, refatoração em massa, testes | Codex com escrita, depois do seu ok |
| Arquitetura, decisão ambígua, revisão final do diff, conversa | o seu agente |

**Perfis.** Backend, frontend, navegador e QA, docs, git, debug, scaffold e refatoração têm regras próprias no [`SKILL.md`](skills/muri-saver/SKILL.md).

</details>

## 03 · muri-design

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/card-muri-design-dark.svg?v=2">
  <img src="assets/readme/card-muri-design-light.svg?v=2" width="100%" alt="muri-design. Dois painéis: o reprovado tem fundo em gradiente com pontos e uma grade de cards iguais com emoji; o aprovado tem base lisa, título com uma faixa de acento e uma tela real com o selo tela real, dados fictícios. Regras: cara do produto primeiro, um acento só, tela real, sem efeito decorativo, um layout por tela e motion com motivo. Processo: contexto, briefing, 3 opções, piloto, QA e revisão.">
</picture>

<!-- gerado:muri-design -->
**Para que serve.** As regras que eu aplico quando desenho para um produto, tiradas do que eu aprovei e reprovei em projetos reais. O agente lê a identidade do produto antes de desenhar, usa uma base lisa com um acento só, mostra telas reais em vez de UI inventada, corta efeito decorativo e dá a cada tela um layout próprio. O processo vem junto: briefing curto, três opções lado a lado, piloto aprovado antes de escalar, QA em prancha e revisão independente.

**Quando usar.** Interface ou site novo · redesign · carrossel e post · README e visual de produto. Peça assim: `muri design`

**O que você recebe.** Visual com a cara do produto e sem cara de template, um checklist de reprovação aplicado antes de te mostrar qualquer coisa e um ponto de aprovação antes de escalar. Para execução e polimento, combina com impeccable, emil-design-eng e frontend-design da stack.

```bash
npx skills add murilolol/muri-skills --skill muri-design
```
<!-- /gerado:muri-design -->

As regras completas, o processo e o checklist de reprovação estão no [`SKILL.md`](skills/muri-design/SKILL.md). Elas vêm de feedback real que eu dei em projetos, aprovando e reprovando trabalho; onde coincidem com skills da stack, o crédito está no fim do arquivo.

## 04 · Stack curada

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/stack-dark.svg?v=3">
  <img src="assets/readme/stack-light.svg?v=3" width="100%" alt="Stack curada, agrupada pelo que resolve: Design & UI (impeccable, frontend-design, prototype, emil-design-eng, design-taste-frontend), Planejamento (grill-me, graphify, ai-memory), Engenharia (tdd, test-driven-development, ponytail), Automação (find-skills, agent-browser) e Vídeo (video-shotcraft, remotion-best-practices).">
</picture>

Skills e ferramentas de outros autores que trabalham junto com as minhas. Nenhum código delas é copiado para cá: cada uma mantém a licença original e é instalada pelo comando do autor.

<!-- gerado:stack -->
<details>
<summary><b>Design & UI</b> · impeccable, frontend-design, prototype, emil-design-eng, design-taste-frontend</summary>

| Skill | Para que serve | Peça assim |
|---|---|---|
| [`impeccable`](https://github.com/pbakaus/impeccable)<br><sub>[Paul Bakaus](https://github.com/pbakaus) · Apache-2.0</sub> | Um kit de design para o agente: crítica, auditoria, polimento, tipografia, cor, layout, motion e acessibilidade de telas web. Aponta o que parece genérico e corrige.<br><sub>Entrega: Diagnóstico priorizado e a tela ajustada.</sub> | <sub>“faz uma crítica dessa tela antes de eu publicar”</sub> |
| [`frontend-design`](https://github.com/anthropics/skills/tree/main/skills/frontend-design)<br><sub>[Anthropic](https://github.com/anthropics) · Apache-2.0</sub> | Orienta a direção estética, a tipografia e a composição quando uma interface nasce ou muda de cara, para ela não sair com cara de template.<br><sub>Entrega: Uma interface com direção visual clara e coerente.</sub> | <sub>“cria a landing page desse produto”</sub> |
| [`prototype`](https://github.com/emilkowalski/skills)<br><sub>[Emil Kowalski](https://github.com/emilkowalski) · MIT</sub> | Gera versões realmente diferentes de uma peça de UI, que você alterna num seletor visual e promove a melhor. Só roda quando chamada.<br><sub>Entrega: As variações lado a lado e a escolhida promovida.</sub> | <sub>“/prototype três versões do card de preço”</sub> |
| [`emil-design-eng`](https://github.com/emilkowalski/skills)<br><sub>[Emil Kowalski](https://github.com/emilkowalski) · MIT</sub> | Constrói e lapida motion e detalhes de UI: decide se algo deve animar, escolhe ferramenta, propriedades, curva, duração e saída, e escreve o código. Para React Native o autor indica animate-expo.<br><sub>Entrega: A animação ou o ajuste implementado.</sub> | <sub>“anima a abertura desse modal”</sub> |
| [`design-taste-frontend`](https://github.com/Leonxlnx/taste-skill)<br><sub>[Leon Lin](https://github.com/Leonxlnx) · MIT</sub> | Direção de arte para sites, landing pages, portfólios e dashboards: parte do briefing, usa scripts próprios para escolher um layout e confere o resultado no navegador, em desktop e celular. Para layout novo pede Node 22+.<br><sub>Entrega: Uma página com direção própria, conferida no navegador.</sub> | <sub>“redesenha a home sem cara de template”</sub> |

</details>

<details>
<summary><b>Planejamento</b> · grill-me, graphify, ai-memory</summary>

| Skill | Para que serve | Peça assim |
|---|---|---|
| [`grill-me`](https://github.com/mattpocock/skills)<br><sub>[Matt Pocock](https://github.com/mattpocock) · MIT</sub> | O agente entrevista você sobre cada decisão de um plano até os dois chegarem ao mesmo entendimento. Serve para pedido grande que ainda tem ponta solta. Só roda quando chamada.<br><sub>Entrega: Um plano sem ambiguidade, com as decisões registradas.</sub> | <sub>“/grill-me esse plano antes de começar”</sub> |
| [`graphify`](https://github.com/Graphify-Labs/graphify)<br><sub>[Graphify Labs](https://github.com/Graphify-Labs) · Apache-2.0</sub> | Transforma código, docs, PDFs e mídia num grafo de conhecimento persistente, com comandos query, path e explain. O agente pergunta ao grafo antes de sair lendo arquivo por arquivo. Precisa de Python 3.11.5 a 3.14 e uv ou pipx.<br><sub>Entrega: A resposta com os nós e os caminhos do grafo.</sub> | <sub>“como o pagamento se conecta com a fila?”</sub> |
| [`ai-memory`](https://github.com/akitaonrails/ai-memory)<br><sub>[Fabio Akita](https://github.com/akitaonrails) · MIT</sub> | Memória de longo prazo e handoff entre agentes de código. Não é só uma skill: é um servidor local com binário próprio, e o setup liga MCP, hooks e skills nos seus agentes. Ele pede confirmação; com --plan, só mostra o plano.<br><sub>Entrega: A resposta com o registro das sessões anteriores.</sub> | <sub>“o que decidimos sobre o login na semana passada?”</sub> |

</details>

<details>
<summary><b>Engenharia</b> · tdd, test-driven-development, ponytail</summary>

| Skill | Para que serve | Peça assim |
|---|---|---|
| [`tdd`](https://github.com/mattpocock/skills)<br><sub>[Matt Pocock](https://github.com/mattpocock) · MIT</sub> | Conduz feature e correção pelo ciclo red → green, uma fatia por vez, em pontos de teste (seams) combinados com você. Os testes verificam comportamento pela interface pública; refatorar fica para a revisão.<br><sub>Entrega: Código coberto por testes que sobrevivem à refatoração.</sub> | <sub>“corrige esse bug começando pelo teste”</sub> |
| [`test-driven-development`](https://github.com/obra/superpowers)<br><sub>[Jesse Vincent](https://github.com/obra) · MIT</sub> | Parte do Superpowers. Impõe a regra: nenhum código de produção sem um teste que falhou antes. Escreve o teste, vê falhar pelo motivo certo e só então escreve o mínimo para passar.<br><sub>Entrega: Cada mudança acompanhada do teste que a justifica.</sub> | <sub>“implementa o filtro por data”</sub> |
| [`ponytail`](https://github.com/DietrichGebert/ponytail)<br><sub>[DietrichGebert](https://github.com/DietrichGebert) · MIT</sub> | Faz o agente entregar a menor mudança que resolve a tarefa por completo, com níveis lite, full e ultra e um comando de review. Os comandos para Codex estão no README do autor.<br><sub>Entrega: Um diff menor, com o que ficou de fora dito em uma linha.</sub> | <sub>“/ponytail-review nesse diff”</sub> |

</details>

<details>
<summary><b>Automação</b> · find-skills, agent-browser</summary>

| Skill | Para que serve | Peça assim |
|---|---|---|
| [`find-skills`](https://github.com/vercel-labs/skills)<br><sub>[Vercel Labs](https://github.com/vercel-labs) · MIT</sub> | Quando aparece um "tem skill para isso?", procura no ecossistema aberto de skills e mostra como instalar a que resolve.<br><sub>Entrega: As opções encontradas, com o comando de instalação.</sub> | <sub>“existe alguma skill para revisar acessibilidade?”</sub> |
| [`agent-browser`](https://github.com/vercel-labs/agent-browser)<br><sub>[Vercel Labs](https://github.com/vercel-labs) · Apache-2.0</sub> | Ensina o agente a usar o CLI agent-browser para abrir páginas, clicar, preencher formulários e ler a tela. Serve para testar o app de verdade e fazer QA exploratório. Precisa do CLI instalado.<br><sub>Entrega: O fluxo executado, com o que quebrou e a evidência.</sub> | <sub>“abre o app local e testa o fluxo de cadastro”</sub> |

</details>

<details>
<summary><b>Vídeo</b> · video-shotcraft, remotion-best-practices</summary>

| Skill | Para que serve | Peça assim |
|---|---|---|
| [`video-shotcraft`](https://github.com/Vincentwei1021/video-shotcraft)<br><sub>[Wei Yihao (Vincent Wei)](https://github.com/Vincentwei1021) · Apache-2.0</sub> | Transforma um projeto front-end em vídeo de produto com cartões de receita de plano, template validado em Remotion, telas reais, câmera 2.5D, cortes no ritmo e design de som. A muri-video usa essa skill na etapa de produção.<br><sub>Entrega: Um vídeo de produto em Remotion feito das telas reais.</sub> | <sub>“transforma essa landing page num vídeo de produto”</sub> |
| [`remotion-best-practices`](https://github.com/remotion-dev/skills)<br><sub>[Remotion](https://github.com/remotion-dev) · sem arquivo de licença</sub> | Roteador oficial para as referências do Remotion: criar projeto e composição, boas práticas de markup e temas específicos, carregados conforme a dúvida.<br><sub>Entrega: A resposta pela referência oficial, aplicada no código.</sub> | <sub>“como faço um mapa animado no Remotion?”</sub> |

</details>
<!-- /gerado:stack -->

<!-- gerado:instalar -->
<details>
<summary>Comandos de instalação de cada skill da stack</summary>

```bash
# impeccable (Paul Bakaus, Apache-2.0)
npx impeccable install

# grill-me (Matt Pocock, MIT)
npx skills@latest add mattpocock/skills --skill grill-me --skill grilling

# tdd (Matt Pocock, MIT)
npx skills@latest add mattpocock/skills --skill tdd

# find-skills (Vercel Labs, MIT)
npx skills add vercel-labs/skills --skill find-skills

# agent-browser (Vercel Labs, Apache-2.0)
npm i -g agent-browser
agent-browser install
npx skills add vercel-labs/agent-browser

# frontend-design (Anthropic, Apache-2.0), dentro do Claude Code
/plugin marketplace add anthropics/skills
/plugin install example-skills@anthropic-agent-skills

# prototype (Emil Kowalski, MIT)
npx skills@latest add emilkowalski/skills --skill prototype

# video-shotcraft (Wei Yihao (Vincent Wei), Apache-2.0)
npx skills add Vincentwei1021/video-shotcraft

# emil-design-eng (Emil Kowalski, MIT)
npx skills@latest add emilkowalski/skills --skill emil-design-eng

# test-driven-development (Jesse Vincent, MIT), dentro do Claude Code
/plugin install superpowers@claude-plugins-official

# graphify (Graphify Labs, Apache-2.0)
uv tool install graphifyy
graphify install

# design-taste-frontend (Leon Lin, MIT)
npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"

# remotion-best-practices (Remotion, sem arquivo de licença)
npx skills add remotion-dev/skills --skill remotion-best-practices

# ai-memory (Fabio Akita, MIT)
curl -fsSL https://github.com/akitaonrails/ai-memory/releases/latest/download/install.sh | sh
# Windows (PowerShell): irm https://github.com/akitaonrails/ai-memory/releases/latest/download/install.ps1 | iex
ai-memory setup

# ponytail (DietrichGebert, MIT), dentro do Claude Code
/plugin marketplace add DietrichGebert/ponytail
/plugin install ponytail@ponytail
```

</details>
<!-- /gerado:instalar -->

## Como instalar

**Pelo CLI de skills** (detecta os agentes instalados na máquina):

```bash
npx skills add murilolol/muri-skills                      # lista as três e pergunta
npx skills add murilolol/muri-skills --skill muri-video   # só uma
```

**À mão:** copie a pasta da skill para o diretório que o seu agente lê.

```bash
git clone https://github.com/murilolol/muri-skills.git
mkdir -p ~/.claude/skills ~/.agents/skills
cp -R muri-skills/skills/muri-video ~/.claude/skills/   # Claude Code
cp -R muri-skills/skills/muri-video ~/.agents/skills/   # Codex, Antigravity e outros
```

Para usar o CLI da muri-video como `muri`, com `~/.local/bin` no `PATH`: `mkdir -p ~/.local/bin && ln -s "$PWD/muri-skills/skills/muri-video/cli/muri.mjs" ~/.local/bin/muri`. Os vídeos ficam em `~/videos/muri-video`; mude com `MURI_ORCA_RAIZ`.

## Licença e créditos

As skills autorais (`skills/muri-design`, `skills/muri-saver` e `skills/muri-video`) e os scripts deste repositório estão sob a licença MIT ([`LICENSE`](LICENSE)). As skills da stack não são distribuídas aqui e seguem a licença de cada autor, indicada acima. O motor [HyperFrames](https://github.com/heygen-com/hyperframes), que a muri-video ativa por projeto, é da [HeyGen](https://github.com/heygen-com) (Apache-2.0).

Feito por [Murilo Silva](https://github.com/murilolol).

<sub>As imagens e as tabelas desta página são geradas de <a href="assets/readme/dados.json">assets/readme/dados.json</a> por <a href="tools/build-assets.mjs">tools/build-assets.mjs</a> (<code>npm run build</code>). Tipografia: Geist e Geist Mono, SIL Open Font License 1.1.</sub>
