# Sinale

Sinale é uma plataforma web gratuita, em português, para começar a aprender **Língua Brasileira de Sinais (Libras)**. A proposta é combinar lições curtas, referências visuais interativas e prática com a webcam. A avaliação dá retorno durante a execução para que a pessoa possa ajustar a mão ou repetir o movimento antes de avançar. XP, níveis, ofensiva e conquistas registram a continuidade do estudo.

A versão 0.1.0 oferece **33 lições em duas trilhas independentes**. O alfabeto introduz a datilologia, usada para soletrar nomes e palavras. A trilha de saudações inicia a prática do vocabulário e da conversa.

## O que foi criado

| Área | O que está disponível |
| --- | --- |
| Página inicial | Escolha de trilha, atalho para a próxima lição, progresso por módulo, atividade dos últimos sete dias e conquistas obtidas. |
| Alfabeto manual | 27 lições, de A a Z mais Ç. A opção **Praticar qualquer letra** permite revisar ou experimentar uma letra fora da ordem da trilha. |
| Saudações e apresentações | Seis lições: **Oi**, **Tchau**, **Eu**, **Nome**, **Primeira apresentação** e **Qual é seu nome?** |
| Estúdio | Referência e webcam lado a lado, seleção de dispositivo quando há mais de uma câmera, sobreposição de pontos e dicas de ajuste. |
| Conta e perfil | Cadastro, login, sessão, saída e recuperação por código. O perfil reúne XP, nível, ofensiva, conquistas e histórico. |
| Laboratório de coleta | Captura local de coordenadas da mão, rotulagem por letra, download em JSON e scripts para treinar modelos. |

## Experiência de aprendizagem

1. **Escolha uma trilha.** A primeira lição de cada trilha fica disponível desde o início. As seguintes são liberadas em ordem na própria trilha.
2. **Observe.** As referências são desenhadas em Canvas a partir de poses 3D e instruções da lição. Nas letras, é possível mudar o ângulo e destacar um dedo. Quando o exercício inclui movimento, há pausa, câmera lenta e um controle para percorrer a animação. Nas saudações, um avatar esquemático mostra a posição da mão em relação ao corpo. As referências são servidas pelo Sinale.
3. **Pratique com a câmera.** Autorize a webcam, enquadre a mão e siga a dica. Nas lições de vocabulário, enquadre também o rosto e os ombros. A avaliação da câmera é obrigatória. Em exercícios com mais de um sinal, avance um de cada vez depois de cada reconhecimento.
4. **Responda.** Depois da prática, a webcam é desligada. Escolha a descrição da letra ou a resposta à pergunta de contexto. O acerto libera **Concluir lição**.
5. **Veja o resultado.** Para uma conta autenticada na trilha, a tela mostra o XP recebido, o nível, a ofensiva e o nome de cada conquista recém-desbloqueada. A página inicial e o perfil também mostram as conquistas que a pessoa já obteve.

Na **Primeira apresentação**, o estúdio verifica **OI → EU → NOME** e explica que a pessoa pode então soletrar o nome. Em **Qual é seu nome?**, verifica **SEU → NOME** e ensina, na pergunta final, o papel da expressão facial interrogativa.

É possível experimentar a primeira lição de cada trilha sem conta. A conta permite salvar o progresso. A prática livre de letras segue as mesmas etapas e funciona sem XP, histórico ou desbloqueios. O botão de volume no cabeçalho controla os efeitos sonoros de acerto, resposta incorreta e conclusão. A preferência fica salva no navegador.

## Executar localmente

Requisitos:

- Node.js **22.13 ou superior** e npm.
- Webcam funcional para completar lições e coletar dados.
- Internet para instalar as dependências e carregar os pesos dos detectores pré-treinados. O classificador do alfabeto vem no repositório.
- Python 3 somente para reproduzir as poses 3D do modelo de referência.

Na raiz do projeto:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). Para guardar o progresso, selecione **Entrar → Criar conta** e guarde o código de recuperação exibido.

| Variável | Valor de exemplo | Uso |
| --- | --- | --- |
| `SINALE_DB_PATH` | `./data/sinale.sqlite` | Caminho gravável do SQLite. Aceita caminho absoluto ou relativo à raiz de execução. O banco e as tabelas são criados no primeiro acesso ao armazenamento. |
| `SINALE_ORIGIN` | `http://localhost:3000` | Origem que o navegador usa para acessar a aplicação. Deve coincidir com protocolo, host e porta da URL pública. O servidor a usa para validar requisições de escrita e configurar o cookie seguro sob HTTPS. |

A webcam exige um contexto seguro, normalmente `localhost` no desenvolvimento ou **HTTPS** fora dele. Se a câmera estiver indisponível, confira a permissão do site, selecione outro dispositivo quando disponível e feche aplicativos que estejam usando a webcam. Se a aplicação acusar **Origem inválida**, confira o valor de `SINALE_ORIGIN` e reinicie o servidor.

### Executar o build de produção

```bash
npm run build
npm start
```

Use um host que execute Node.js com disco persistente e HTTPS na entrada. O banco usa um arquivo SQLite em um diretório gravável que deve sobreviver a reinícios e atualizações. Se a implantação tiver várias réplicas ou disco efêmero, a persistência precisará de outra arquitetura. A aplicação usa rotas de servidor e sessão e, por isso, precisa de um runtime de servidor.

## Stack e decisões técnicas

As versões abaixo são as resolvidas no [package-lock.json](package-lock.json). O [package.json](package.json) declara as dependências diretas e seus intervalos.

| Tecnologia | Versão ou requisito | Papel no Sinale |
| --- | --- | --- |
| TypeScript e TSX | TypeScript 5.9.3 com modo estrito | Linguagem principal. Os tipos de lição, recompensa, landmarks e amostras podem ser usados por mais de uma parte do projeto. |
| JavaScript e Python | ECMAScript modules; Python 3 | JavaScript configura o PostCSS. Python prepara as poses 3D representativas a partir de CSVs com a biblioteca padrão. |
| Node.js e npm | Node.js ≥ 22.13 | Executam o servidor e os scripts. O npm instala as versões do lockfile com `npm ci`. |
| Next.js | 16.4.6 | App Router, páginas, renderização no servidor e Route Handlers. Frontend e API vivem no mesmo projeto e na mesma origem. |
| React e React DOM | 19.3.1 | Componentes interativos para webcam, lição, conta, efeitos sonoros e renderização da interface. |
| Tailwind CSS e `@tailwindcss/postcss` | 4.3.5 | Integração de estilos no build. O visual e os estados do produto são definidos principalmente em [app/globals.css](app/globals.css). |
| Lucide React | 0.468.0 | Ícones de navegação, progresso, botões e conquistas. |
| SQLite, `node:sqlite`, `node:crypto` | APIs do Node.js | Persistência local com poucas dependências. Criptografia da aplicação usa as APIs nativas para derivação de senha e geração de tokens. |
| TensorFlow.js | 4.22.0 | Treina a rede densa, carrega os pesos e executa classificação no navegador. |
| `@tensorflow-models/hand-pose-detection` e `@mediapipe/hands` | 2.0.1 e 0.4.1675469240 | A primeira biblioteca expõe o detector MediaPipe Hands. O projeto usa o runtime TensorFlow.js do detector; o pacote MediaPipe Hands é uma dependência da integração. |
| `@tensorflow-models/pose-detection` | 2.1.3 | Executa o MoveNet Lightning nas lições de conversação para localizar nariz e ombros. |
| APIs do navegador | MediaDevices, Canvas 2D, SVG, Web Audio e Storage | Captura da webcam, referências ilustradas, overlay de pontos, síntese dos sons e preferência de volume. |
| Webpack, `tsx`, `node:test` e `@types/*` | `tsx` 4.23.15 | Next roda com Webpack para a compatibilidade de empacotamento da integração MediaPipe. `tsx` executa scripts e testes TypeScript, `node:test` fornece o runner, e os pacotes `@types` fornecem tipos para Node e React. |

## Organização do código

```text
sinale/
├── app/                        Páginas, layout, estilos e rotas HTTP
│   ├── api/auth/               Cadastro, login, recuperação e saída
│   ├── api/progress/           Registro de conclusão e cálculo de recompensas
│   ├── licoes/[id]/            Entrada de cada lição e verificação de disponibilidade
│   ├── conta/                  Acesso à conta
│   ├── perfil/                 Progresso, conquistas e histórico
│   └── coleta/                 Interface para capturar amostras
├── components/                 Contas, webcam, referências, lições, sons e progresso
├── lib/                        SQLite, autenticação, HTTP, progresso e carga dos modelos
├── shared/                     Currículo, trilhas, normalização, avaliação e recompensas
├── ml-pipeline/                Scripts de treino, exportação e geração de referências
├── public/models/alfabeto/     Modelo padrão, pesos, poses e licença da base
└── tests/                      Testes de currículo, gestos, movimento e recompensas
```

```mermaid
flowchart LR
  A["Webcam"] --> B["Detectores no navegador"]
  B --> C["Coordenadas da mão e do corpo"]
  C --> D["Classificador e regras de avaliação"]
  D --> E["Feedback e pergunta da lição"]
  E -->|Conclusão autenticada| F["POST /api/progress"]
  F --> G[("SQLite")]
  F --> H["XP, nível, ofensiva e conquistas"]
```

As páginas carregam currículo e progresso no servidor. Os componentes de câmera e lição executam no navegador. A API recebe a conclusão e, quando aplicável, a confiança do classificador. As imagens da webcam usadas na prática ficam no navegador. Em `/coleta`, o download de amostras é acionado pela pessoa usuária e leva coordenadas, rótulos e código de participante.

## Como a webcam avalia

O MediaPipe Hands localiza **21 pontos** de uma mão. O Sinale usa as dimensões reais do quadro capturado para desenhar o overlay em sincronia com o vídeo espelhado. O aplicativo normaliza a mão para o classificador subtraindo a posição do punho, dividindo pela distância ao ponto mais afastado e refletindo no eixo horizontal para a mão esquerda. O resultado é um vetor de **42 valores**, um par `x, y` por ponto.

| Desafio | Método de avaliação |
| --- | --- |
| Letras estáticas | O classificador retorna um escore por classe. A letra da lição precisa ser a primeira hipótese, com pelo menos **80%** de confiança e **15 pontos percentuais** de margem sobre a segunda hipótese. O acerto exige cinco leituras consecutivas compatíveis. |
| Ç, H, J, K, X e Z | Regras temporais verificam a configuração e o movimento, como o giro de H e o zigue-zague de Z. O Ç usa a configuração de C. |
| Oi, Tchau, Eu, Nome e Seu | O MoveNet fornece pontos do nariz e dos ombros. A geometria dos dedos e a posição em relação ao corpo são usadas para verificar o gesto esperado. Há regras para subida e mudança de configuração, aceno, apontamento e deslocamento. |
| Modelo personalizado indisponível | O sistema tenta carregar o modelo padrão para a letra. A, B, C e L também têm regras geométricas de contingência se a classificação estiver indisponível. |

O percentual mostrado vem do escore do classificador da letra. A avaliação geométrica e os exercícios de trajetória podem concluir com confiança nula. As referências são ilustrações das variantes ensinadas. A avaliação verifica configurações, posições e movimentos aproximados. Expressões faciais, contato físico, fluência e sinais de duas mãos ficam fora da avaliação atual.

## Conta, armazenamento e API

### Autenticação

- Cadastro e login usam e-mail e senha. A senha é armazenada com sal aleatório e derivação `scrypt`.
- A sessão expira em **30 dias** e usa o cookie `sinale_session`, HTTP-only, SameSite Lax e Secure sob HTTPS. O SQLite guarda o hash do token. O logout encerra a sessão atual.
- No cadastro, o servidor apresenta um código de recuperação. Para trocar a senha, a pessoa usa esse código e o e-mail. A troca invalida as sessões anteriores e substitui o código. A recuperação funciona sem serviço de e-mail.
- A API verifica a origem das requisições de escrita. A autenticação limita tentativas por combinação de ação e e-mail em uma janela de **15 minutos**.

### Tabelas

O schema está em [lib/schema.ts](lib/schema.ts). O banco usa chaves estrangeiras e modo WAL, com transações para a conclusão e a troca de senha.

| Tabela | Dados armazenados |
| --- | --- |
| `users` | Identificador, nome, e-mail, credencial derivada e hash de recuperação. |
| `sessions` | Hash do token de sessão, usuário e expiração. |
| `completions` | Usuário, lição, data da primeira conclusão e melhor confiança disponível. A chave é o par usuário e lição. |
| `activity` | Um registro por usuário e por dia em que praticou ou revisou. |
| `auth_limits` | Contadores com prazo de expiração para ações de autenticação. |

### Rotas de escrita

| Rota | Entrada | Saída e regras |
| --- | --- | --- |
| `POST /api/auth` | JSON com `action`. Cadastro usa `signup`, `name`, `email` e `password`; login usa `login`, `email` e `password`; recuperação usa `reset`, `email`, `password` e `recovery`; saída usa `logout`. | Define ou remove o cookie de sessão. Cadastro e recuperação retornam o código de recuperação em `recovery`. |
| `POST /api/progress` | JSON com `lesson` e `confidence`. A confiança pode ser `null` ou um número de 0,8 a 1. | Exige sessão. Confere a existência da lição e a ordem de desbloqueio. Retorna o progresso atualizado e `reward`, com XP recebido, total, nível, ofensiva e conquistas novas. |

A câmera e o questionário validam o fluxo na interface. O servidor valida sessão, lição, ordem e formato. A confiança vem do cliente e o histórico de progresso tem finalidade de aprendizagem pessoal.

### XP, ofensiva e conquistas

- A primeira conclusão de uma lição dá **20 XP**. A cada **60 XP** o nível sobe. As duas trilhas compartilham estes totais.
- Uma revisão atualiza a atividade do dia e guarda a melhor confiança disponível. O XP da mesma lição é concedido uma vez.
- O dia de atividade usa o fuso `America/Sao_Paulo`. A ofensiva conta dias consecutivos até hoje ou até ontem, caso a pessoa ainda não tenha praticado hoje.
- **Primeiro Sinal** exige a primeira conclusão. **Mestre das Bases** exige as duas lições do primeiro módulo do alfabeto. **7 Dias Seguidos** exige sete dias consecutivos. **Confiança 90%+** exige pelo menos 90% em uma conclusão avaliada pelo classificador.
- O servidor compara o progresso antes e depois da gravação na mesma transação. Por isso, o aviso de novas conquistas considera a conclusão atual, inclusive quando uma revisão melhora a confiança.

## Dados, treino e modelos

### Modelo que vem no repositório

O classificador padrão usa uma rede densa (MLP) treinada com o [dataset LibraSign](https://www.kaggle.com/datasets/heitorccf/librasign). A base fornece landmarks de quadros isolados rotulados de **A a Z**. Os pesos, o manifesto e as referências 3D ficam em [public/models/alfabeto/](public/models/alfabeto/). O [README do modelo](public/models/alfabeto/README.md) documenta a procedência, os comandos de reprodução e a licença GPL-3.0 dos artefatos derivados da base.

| Arquivo | Papel |
| --- | --- |
| `model.json` | Topologia do classificador, classes e referência ao arquivo de pesos. |
| `weights.bin` | Pesos usados pela inferência. |
| `poses.json` | Coordenadas 3D representativas para o desenho das mãos. |

O script [train-alphabet.ts](ml-pipeline/train-alphabet.ts) reproduz o treino do modelo padrão. O script [alphabet-reference.py](ml-pipeline/alphabet-reference.py) gera o arquivo de poses. A validação do modelo padrão separa as últimas linhas de cada classe. Como os CSVs não identificam participantes, os resultados desse recorte podem incluir pessoas presentes no treino.

### Treinar um classificador próprio

1. Abra [http://localhost:3000/coleta](http://localhost:3000/coleta). Obtenha permissão de quem participa. Escolha o rótulo, use um código pseudônimo por pessoa, ative a câmera e capture amostras. Use o mesmo código para uma mesma pessoa em todos os arquivos.
2. Colete exemplos de pessoas diferentes e varie posição, iluminação e distância. Inclua amostras da classe `OUTRO`, exemplificando formas que o classificador deve rejeitar. Para o formato inicial de Ç, use a classe C. A ferramenta coleta quadros individuais.
3. Baixe o JSON e guarde os arquivos em `ml-pipeline/datasets/`. Cada registro contém `label`, `group` e `features`, o vetor de 42 valores normalizados.
4. Escolha um participante para a validação. O exemplo abaixo reserva `p03`. Cada classe exige no mínimo 10 exemplos de treino e 3 do participante de validação.

   ```bash
   npm run train -- public/models/libras p03 ml-pipeline/datasets/*.json
   ```

5. O treino exporta `model.json` e `weights-*.bin`. Mantenha juntos o manifesto e os pesos que ele referencia. Faça um novo build ao publicar os arquivos. A aplicação usa o modelo próprio nas classes que ele cobre. O modelo padrão atende as demais.
6. Antes de disponibilizar o modelo, meça erros por classe, avalie falsos acertos e faça testes com participantes diferentes dos usados no treino e na validação.

Os dados de conta, o arquivo SQLite, configurações locais, datasets e pesos personalizados ficam fora do Git. O repositório inclui o exemplo de configuração, o código e os artefatos do modelo padrão.

## Testes e manutenção

```bash
npm run typecheck
node --import tsx --test tests/*.test.ts
npm run build
```

| Teste | O que verifica |
| --- | --- |
| [alphabet.test.ts](tests/alphabet.test.ts) | Cobertura das 27 letras, ordem inicial preservada, trajetórias e poses locais. |
| [conversation.test.ts](tests/conversation.test.ts) | Aceitação e rejeição de sequências sintéticas, movimento em relação ao tronco e independência das trilhas. |
| [rewards.test.ts](tests/rewards.test.ts) | Ganho real de XP, conquistas novas, revisão sem XP duplicado e mudança de nível. |

Ao alterar o estúdio, verifique em navegador a permissão e a seleção da câmera, o alinhamento do overlay, o reconhecimento do gesto, o desligamento ao entrar em **Responda** e a tela de recompensas. Os testes sintéticos cobrem a lógica. A qualidade pedagógica das referências e o desempenho em diferentes webcams, variantes e pessoas sinalizando requerem validação em campo.

Para ampliar o currículo, use [shared/curriculum.ts](shared/curriculum.ts) para o alfabeto, [shared/conversation.ts](shared/conversation.ts) para vocabulário e [shared/tracks.ts](shared/tracks.ts) para registrar trilhas. Preserve os IDs das lições existentes porque o histórico usa esses identificadores. Vocabulário mais amplo pede sequências próprias, revisão pedagógica e, conforme os sinais, acompanhamento de duas mãos, corpo e expressão facial.

### Referências de consulta

- [Alfabeto de Libras e Configuração de Mãos, INES](https://www.gov.br/ines/pt-br/central-de-conteudos/publicacoes-1/todas-as-publicacoes/alfabeto-manual-e-configuracao-de-maos)
- [Libras para Acadêmicos, UFC](https://clubedelibras.ufc.br/wp-content/uploads/2021/04/livro-librasparaacademicos-basico1-profandersonduarte.pdf)
- [Apostila de Libras I, ESESP](https://esesp.es.gov.br/Media/Apostilas/Demandas%202021/Libras%20I.pdf)
- [Língua Brasileira de Sinais V, UFSC](https://www.libras.ufsc.br/colecaoLetrasLibras/eixoFormacaoEspecifica/linguaBrasileiraDeSinaisV/assets/576/TEXTO_BASE_-_LIBRAS_V.pdf)
- [Cumprimentos e apresentação em Libras](https://saopauloliberdade.com.br/estudos/cumprimentos-e-apresentacao-em-libras)
