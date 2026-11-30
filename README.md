# Rotina da Tayná

Planner visual da rotina e quadro de demandas, publicado no GitHub Pages. Funciona no computador e no celular, e pode ser instalado como app.

- **Endereço:** https://taynavieira.github.io/rotina/
- **Para quem acompanha:** é o mesmo endereço. Sem o token, a página abre só para leitura e se atualiza sozinha a cada minuto e meio.

## Como funciona

| Onde | O que fica | Quem vê |
|---|---|---|
| `taynavieira/rotina-dados` (privado) → `dados.json` | Todos os dados: demandas, notas, ideias, hábitos, check-in, recorrências | Só a Tayná |
| `taynavieira/rotina` (público), ramo `dados` → `publico.json` | Só as demandas: status, área, prazos, horários e comentários | Qualquer pessoa com o link |
| `taynavieira/rotina` (público), ramo `main` | O app (`index.html`, `sw.js`, ícones) | Página do GitHub Pages |

Cada alteração salva vira uma versão (commit) no `rotina-dados`, ou seja, há histórico completo e dá para voltar a qualquer ponto.

Quando dois aparelhos mudam ao mesmo tempo, o app junta as mudanças. Ele só escolhe a versão do aparelho atual quando os dois mudaram a mesma demanda.

## Entrar como Tayná em um aparelho

1. Abra o endereço do app e role até **"Entrar como Tayná"**.
2. Cole o seu token do GitHub (veja abaixo) e toque em **Entrar**.

O token fica guardado só naquele navegador. Para sair, use **Ajustes → Conexão → Sair deste aparelho**.

### Criar o token, uma vez por ano

1. No GitHub, vá em **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Preencha assim:
   - **Nome:** `Rotina app`
   - **Validade:** a maior disponível
   - **Repository access:** *Only select repositories*, marcando `rotina` e `rotina-dados`
   - **Permissions → Repository permissions → Contents:** *Read and write*. Não precisa de mais nada.
3. Clique em **Generate token** e copie o token, que começa com `github_pat_`.

Quando o token vencer, o app avisa. É só criar outro e entrar de novo.

## Instalar como app

- **Windows (Chrome ou Edge):** abra o endereço e use o ícone de instalar na barra de endereço, ou o menu → **Instalar Rotina da Tayná**.
- **Android (Chrome):** menu ⋮ → **Adicionar à tela inicial** ou **Instalar app**.
- **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.

## Avisos

Em **Ajustes → Avisos**, ou no botão 🔔 do topo, ligue os avisos em cada aparelho. O app avisa:
- 5 minutos antes e na hora de cada tarefa;
- nas pausas e no almoço;
- no começo do pico de foco e 15 minutos antes de ele acabar.

Os avisos funcionam enquanto o app está aberto, mesmo minimizado. Com o app totalmente fechado, não há aviso.

## O que tem no app

- **📅 Meu dia:**
  - check-in de como você está;
  - cartão Agora;
  - timer de foco, que registra o tempo real gasto em cada demanda;
  - janelas do dia (aquecimento, pico do foco, almoço e tarde), com horários automáticos ou fixos;
  - botão **Trazer para hoje** para o que ficou de dias anteriores.
- **📋 Quadro de demandas:**
  - tabela no estilo Monday, com status, prioridade, área, prazo, dia planejado e tempo;
  - filtro por área;
  - finalizadas organizadas por mês;
  - Kanban de arrastar e soltar;
  - painel de cada demanda (💬) com solicitante, passos e comentários.
- **📊 Painel:**
  - entregas por semana e por mês;
  - porcentagem entregue no prazo;
  - entregas por área;
  - tempo previsto versus tempo real.
- **Ajustes:**
  - horários de referência do pico de foco e almoço;
  - compromissos fixos;
  - **demandas recorrentes** (toda semana, todo mês ou todo dia útil);
  - avisos, conexão e backup.

## Backup

- O histórico de versões fica no próprio GitHub, em `rotina-dados`.
- Em **Ajustes → Backup → Baixar backup**, você salva uma cópia em arquivo.
- Em **Importar backup**, você traz um arquivo exportado deste app ou do app antigo do Windows.

## Atualizar o app

Basta trocar o `index.html` no repositório `rotina`, ramo `main`. O GitHub Pages publica em cerca de 1 minuto, e os dados não são afetados.
