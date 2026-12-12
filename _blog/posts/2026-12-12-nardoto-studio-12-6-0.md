---
title: "Studio 12.6: sua chave de API com teto de gasto"
description: "O Nardoto Studio 12.6 aceita sua chave de API no Claude e no Codex, soma o gasto do mês no Claude, para no limite e mostra suas vozes clonadas da AI33."
date: 2026-12-12
tags: ["ia", "electron", "bugs"]
---

Quem usa o Claude dentro do Nardoto Studio costuma entrar com a assinatura: paga um valor fixo e trabalha até bater na cota. A versão 12.6.0 abre um segundo caminho, a chave de API, em que cada pedido é cobrado pelo que consumiu. Liberar o campo para colar a chave era a parte fácil. O trabalho foi impedir que alguém descobrisse o gasto só quando o crédito acabasse.

A outra novidade é um conserto que mudou de tamanho no caminho: a lista de vozes da AI33 mostrava 95 vozes de uma biblioteca com cerca de 25 mil.

Três termos que aparecem no texto:

- **Chave de API** é uma senha comprida que identifica a sua conta para programas. Quem tem a chave gasta o seu crédito.
- **Turno** é uma ida e volta no chat: você pede, a IA trabalha e responde.
- **Processo** é um programa em execução. O Claude Code roda como um processo separado, que o Studio abre e conversa com ele.

## A chave fica embaixo de cada IA

Em Configurações, na lista de IAs, o Claude e o Codex ganharam o botão **Usar chave de API**. Depois de salva, a chave convive com a assinatura, e um seletor troca de uma para a outra sem apagar nada.

![Linha do Claude nas Configurações, com a chave salva, o seletor entre assinatura e chave, o gasto do mês, o saldo e o limite](chave-claude.png "Figura 1. O Claude usando a chave. Esta é uma chave de teste, sem gasto nenhum.")

Antes de guardar, o Studio confere a chave pedindo a lista de modelos do provedor, uma consulta que não gasta crédito. Chave recusada não é salva, e falta de internet também não vira chave salva por engano. Depois disso a tela nunca mais recebe a chave inteira: só os quatro últimos caracteres.

## Como o gasto é contado

O Claude Code informa, no fim de cada turno, quanto aquele trabalho custou em dólar. O Studio soma esse valor no mês. Quem salva a primeira chave do Claude já começa com um limite de US$ 20 por mês, que pode ser trocado ou retirado.

O limite age em dois momentos:

![Antes do turno o Studio compara o gasto com o limite; durante o turno, o Claude Code recebe como teto o que resta do mês](teto.svg "Figura 2. O limite é conferido antes do turno e também vale dentro dele.")

Conferir só antes não bastaria. Uma tarefa longa pode começar com o mês quase no fim do limite e gastar muito além dele. Por isso o que resta do mês vai junto quando o processo é aberto, na opção `--max-budget-usd` do Claude Code, e ele mesmo interrompe a tarefa.

Dois detalhes deram trabalho:

- **O custo chega acumulado.** Numa conversa longa, o valor informado é o total da sessão, e não o do último turno. Somar direto contaria o começo da conversa várias vezes. O Studio guarda o último total e soma só a diferença.
- **Quem paga é decidido na abertura.** Se a pessoa troca para a assinatura enquanto uma tarefa roda com a chave, aquele processo continua cobrando da chave. O Studio marca isso ao abrir o processo, para o gasto cair no lugar certo.

## O saldo que a API não conta

O plano era mostrar também quanto resta do crédito. A Anthropic não informa o saldo a programas, só na página de cobrança. A saída foi um campo em que a pessoa copia o valor de lá, e o Studio desconta o que gastar dali em diante.

É uma estimativa, e a tela diz isso. Gastos feitos com a mesma conta em outro programa não entram, e um turno encerrado à força pode não ter informado o próprio custo. O número oficial continua sendo o do provedor. No Codex, por enquanto, há a chave, mas não a soma do gasto.

## Por que só apareciam 95 vozes

No passo da voz do Criar Vídeo, quem usava a própria chave da AI33 via uma lista curta e não encontrava as vozes que tinha clonado.

A biblioteca vem em páginas, como um catálogo. O código esperava que cada página trouxesse o marcador da próxima, um campo chamado `last_sort_id`. A AI33 devolve esse campo vazio. O Studio lia a primeira página, não achava o marcador e concluía que a lista tinha terminado. Nenhum erro aparecia, porque para o programa estava tudo certo.

Trocar o marcador pelo número da página resolvia metade. Ao baixar tudo em sequência, a AI33 passou a recusar os pedidos depois de umas 15 páginas, com o aviso de excesso (o código 429). A biblioteca inteira passaria de 200 páginas.

Então o Studio deixou de tentar baixar tudo:

| Situação | O que acontece agora |
|---|---|
| Abrir a lista | Vêm os seus clones, suas vozes pessoais, as do MiniMax, Vbee e Fish, e a primeira página da biblioteca pública |
| Rolar até o fim | Chega a próxima página |
| Digitar 3 letras ou mais | A busca roda na AI33, sobre a biblioteca inteira |
| Uma das bibliotecas extras falhar | As outras aparecem mesmo assim |

Os clones ficam em primeiro lugar e têm um filtro próprio, porque costumam ser a voz do canal da pessoa.

## O que foi testado, e o que não foi

| Medida | Resultado |
|---|---|
| Testes que passaram antes do instalador | 10.361 |
| Testes que falharam | 0 |
| Tempo da suíte | cerca de 22 minutos |
| Código do aplicativo alterado desde a 12.5.2 | 23 arquivos |

Depois do instalador pronto, abri o aplicativo num perfil vazio e passei pela tela da chave: recusa, troca para a assinatura, remoção. A lista de vozes ficou fora desse ensaio. Ela foi conferida por testes com respostas simuladas da AI33, que cobrem a ordem dos clones, a busca e a narração com voz clonada.

A lição que levo é a da lista de vozes. Um catálogo que para no meio sem erro é pior do que um que quebra, porque ninguém avisa. Quando uma lista vem em páginas, vale comparar o total recebido com o total que o serviço diz ter.

A 12.6.0 saiu primeiro para Windows, e quem já usa o Studio recebe a atualização sozinho. O instalador está na [página da versão](https://github.com/LoopLess-nardoto/nardoto-studio-releases/releases/tag/v12.6.0). Para entender como várias IAs convivem no mesmo chat, leia [Cinco IAs num chat só](/blog/cinco-ias-num-chat-so/).
