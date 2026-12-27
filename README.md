# 🗣️ Arkhron — Languages — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Fale em Dracônico, Élfico ou nos idiomas do seu mundo. Quem conhece o idioma lê a mensagem. Quem não conhece vê runas.

## ✨ Por que usar?

Use os idiomas das fichas para que uma conversa, um bilhete no diário ou uma fala na cena seja legível para os personagens que conhecem aquele idioma.

## 🎯 Principais recursos

- 💬 **Chat** — Escolha o idioma no seletor acima da caixa de texto. O módulo lê a ficha de cada personagem e decide quem entende.
- 🔄 **Atualização na hora** — Quando um personagem aprende um idioma, as mensagens antigas se revelam.
- 🗨️ **Balões de fala** — O texto sobre os tokens também aparece em runas.
- 📖 **Diários** — Marque um trecho em outro idioma pelo menu **Formato → Idiomas** do editor.
- 🌍 **Idiomas do seu mundo** — Crie os seus, com alfabeto próprio. Em D&D 5e, Pathfinder e Tormenta20, eles aparecem na ficha.
- 🏯 **Idiomas do mundo real** — Para campanhas no planeta Terra, em qualquer sistema: 64 idiomas, como japonês, árabe, russo, hindi e coreano, cada um com sua escrita verdadeira.
- 🧑‍🤝‍🧑 **Idiomas por personagem** — O Mestre marca quem fala o quê por um botão na ficha ou na aba **Personagens**, mesmo se o sistema não tiver campo de idiomas.
- 🔤 **30 alfabetos fantásticos e 16 escritas reais** — Troque o alfabeto de cada idioma vendo as runas, ou use as suas próprias fontes.
- 🧩 **Modo Cifra** — Cada letra vira sempre a mesma runa, e os jogadores podem decifrar.
- 👁️ **Painel do Mestre** — Um ponto colorido por jogador mostra quem entende cada idioma.
- 🌐 **Sete idiomas na interface** — Português, inglês, espanhol, russo, alemão, francês e italiano.

## ⚙️ Compatibilidade

| Requisito | Versão |
| --- | --- |
| Foundry VTT | V13 e V14 (faixa declarada no manifesto) |
| Arkhron — Languages | 0.6.0 |

| Sistema | De onde vêm os idiomas |
| --- | --- |
| D&D 5e | Idiomas da ficha e campo Especial |
| Pathfinder 1e | Idiomas da ficha |
| Pathfinder 2e | Idiomas da ficha e homebrew do sistema |
| Tormenta20 | Idiomas da ficha. Ligue a opção **Idiomas** nas configurações do sistema |
| Call of Cthulhu 7e | Perícias de idioma, como Língua (Latim) |
| Savage Worlds | Perícias de idioma, como Idioma (Élfico) |

Em outros sistemas, o módulo tenta uma leitura genérica. Se a ficha não tiver idiomas, use o botão **Idiomas do personagem**.

## 📦 Instalação

1. Na tela inicial do Foundry, abra **Módulos Adicionais → Instalar Módulo**.
2. Cole o endereço abaixo no campo **Manifest URL**.
3. Clique em **Instalar** e aguarde o download.
4. Abra o mundo e ative o **Arkhron — Languages** em **Gerenciar Módulos**.

```text
https://github.com/DMArkhron/Arkhron-Languages/releases/latest/download/module.json
```

### Instalação manual

1. Baixe o [ZIP da versão 0.6.0](https://github.com/DMArkhron/Arkhron-Languages/releases/download/v0.6.0/module.zip).
2. Com o Foundry fechado, extraia o conteúdo para `Data/modules/arkhron-languages`.
3. Confira se o manifesto está em `Data/modules/arkhron-languages/module.json`.
4. Abra o Foundry e ative o módulo no mundo.

## 🎮 Primeiros passos

- Na primeira vez em cada mundo, o módulo pergunta ao Mestre se a campanha usa idiomas **fantásticos** ou do **mundo real**. Para trocar depois, use os dois botões no topo da aba **Idiomas** e salve.
- Cada jogador precisa ter um personagem escolhido na **Configuração do Usuário**. É dessa ficha que saem os idiomas.
- No chat, clique no seletor para escolher o idioma. O botão direito liga e desliga.
- Com um token selecionado, valem os idiomas da ficha dele.
- Abra **Configurar opções → Arkhron - Languages → Configurar idiomas** para mudar alfabetos, criar idiomas e ajustar o chat.

## ⚠️ Avisos

- Nos idiomas do mundo real, o texto embaralhado é inventado. Tem a cara do idioma, mas não é uma tradução.
- Não use junto com o Polyglot: os dois alteram as mesmas mensagens.
- O texto original é enviado a todos os jogadores e só fica escondido na tela. Alguém com conhecimento técnico consegue lê-lo pelo console do navegador.

## 🧑‍💻 API

```js
Hooks.once("arkhronLanguages.init", (api) => {
  class MyProvider extends api.LanguageProvider {
    getSystemLanguages() { return { etharic: "Etharic" }; }
    getUserLanguages(actor) { return [new Set(["etharic"]), new Set()]; }
  }
  api.registerSystem(MyProvider);
});
```

## 🔄 Atualizações

Use **Atualizar** em **Módulos Adicionais** na tela inicial do Foundry. Consulte as notas na [página de releases](https://github.com/DMArkhron/Arkhron-Languages/releases).

## 🐛 Problemas e sugestões

Abra uma [**Issue**](https://github.com/DMArkhron/Arkhron-Languages/issues) e inclua, quando possível, as seguintes informações.

- As versões do Foundry, do sistema de jogo e do módulo.
- Os passos para reproduzir o problema.
- Uma captura de tela ou mensagem do console.
- Os outros módulos ativos no mundo.

## 👤 Créditos e licença

**Desenvolvido por DM Arkhron.** Baseado no código do [Polyglot](https://github.com/mclemente/fvtt-module-polyglot), de Matheus Clemente, que descende do PolyGlot de KaKaRoTo.

As fontes têm licenças próprias: veja [fonts/LICENSES.md](fonts/LICENSES.md).

## Licença

[Licença Arkhron de uso e distribuição gratuita v1.0](LICENSE)

Uso em mesas pagas e comissionadas é permitido. A venda de cópias e a cobrança pelo acesso ao módulo ou sistema exigem autorização. Os termos se aplicam aos materiais autorais de DM Arkhron. As licenças de terceiros e os termos das versões já distribuídas continuam aplicáveis. Neste repositório, a licença abrange apenas o código original de implementação cujos direitos pertencem a DM Arkhron. Conteúdo do jogo, compêndios, fontes, marcas e materiais regidos por outras licenças ficam fora deste escopo.

[LICENSES/Polyglot-MIT.txt](LICENSES/Polyglot-MIT.txt) · [fonts/LICENSES.md](fonts/LICENSES.md)

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
