# Sinale

Plataforma gratuita para começar a aprender Libras. O MVP inclui duas trilhas independentes. O Alfabeto manual inclui 27 lições (A–Z mais Ç). Saudações e apresentações inclui seis lições, de OI até perguntar o nome de outra pessoa.

## Arquitetura

| Pasta | Responsabilidade |
| --- | --- |
| `app/` | Next.js App Router, telas e rotas HTTP de autenticação e progresso |
| `components/` | Estúdio dividido, referência animada, formulário de conta e ferramenta de coleta |
| `lib/` | SQLite, autenticação, regras de progresso e carregamento dos modelos no navegador |
| `shared/` | Currículo, formato do dataset e normalização usada pela coleta, pelo treino e pela inferência |
| `ml-pipeline/` | Treino e exportação do classificador TensorFlow.js |
| `public/models/` | Artefatos estáticos dos modelos publicados com a aplicação |

O servidor usa SQLite via `node:sqlite`, com chaves estrangeiras e WAL. A primeira operação de banco cria o arquivo e o schema. Hospede o MVP em um processo Node.js com disco persistente e gravável. O vídeo é processado no navegador. O detector TensorFlow.js carrega os pesos pré-treinados por rede no primeiro uso. O classificador do alfabeto é servido pelo próprio Sinale, em `public/models/alfabeto/`.

## Rodar localmente

1. Instale Node.js 22.13+ e npm.
2. Na raiz do projeto, execute:

   ```bash
   npm ci
   cp .env.example .env.local
   npm run dev
   ```

3. Abra [localhost:3000](http://localhost:3000). Crie uma conta em **Entrar → Criar conta** e guarde o código de recuperação exibido. A recuperação troca a senha, invalida sessões anteriores e emite um novo código. Não há dependência de e-mail transacional.
4. Abra **Letra A**, observe a referência e pratique com a câmera. O estúdio mostra os pontos detectados e avalia a letra com o modelo incluído. Quando reconhecer o sinal, avance para **Responda**. A câmera é desligada nessa etapa, e a resposta correta libera a conclusão. Em Ç, H, J, K, X e Z, avalia também a sequência de movimento. Na página inicial, **Praticar qualquer letra** abre as 27 lições em modo livre, sem alterar XP ou desbloqueios.

A webcam exige localhost ou HTTPS. Defina `SINALE_ORIGIN` para a origem usada no navegador e `SINALE_DB_PATH` para a localização do banco. Em produção, use `npm run build` e `npm start`; configure HTTPS no proxy de entrada.

## Saudações e apresentações

Comece pela trilha **Saudações e apresentações** na página inicial. Ela ensina **OI**, **TCHAU**, **EU** e **NOME** e reúne três desses sinais em **Primeira apresentação**. Observe a referência local, enquadre rosto, ombros e mão, pratique e responda à pergunta de contexto. A lição de apresentação verifica OI, EU e NOME em sequência e explica a soletração do nome. A lição **Qual é seu nome?** avalia SEU e NOME, com uma pergunta de compreensão sobre a expressão facial.

O detector de mão estima a configuração dos dedos, e o MoveNet Lightning estima nariz e ombros. Regras geométricas usam essas posições para verificar configuração, local aproximado e trajetória. A avaliação ocorre no navegador, usa variantes apresentadas nas lições e ainda precisa de calibração com pessoas sinalizando ao vivo. A captura por câmera é obrigatória; o exercício não avalia contato físico, expressão facial ou fluência. As duas trilhas liberam lições independentemente e somam XP no mesmo perfil.

Referências de consulta: [Libras para Acadêmicos, UFC](https://clubedelibras.ufc.br/wp-content/uploads/2021/04/livro-librasparaacademicos-basico1-profandersonduarte.pdf), [apostila da ESESP](https://esesp.es.gov.br/Media/Apostilas/Demandas%202021/Libras%20I.pdf), [Língua Brasileira de Sinais V, UFSC](https://www.libras.ufsc.br/colecaoLetrasLibras/eixoFormacaoEspecifica/linguaBrasileiraDeSinaisV/assets/576/TEXTO_BASE_-_LIBRAS_V.pdf) e [Cumprimentos e apresentação em Libras](https://saopauloliberdade.com.br/estudos/cumprimentos-e-apresentacao-em-libras).

## Modelo incluído

O modelo padrão foi treinado com o [dataset LibraSign](https://www.kaggle.com/datasets/heitorccf/librasign) e classifica landmarks de A a Z; a licença e os comandos de reprodução estão em `public/models/alfabeto/`. A base contém quadros isolados. O estúdio usa regras de trajetória para Ç, H, J, K, X e Z e usa as configurações de W e Y como apresentadas na trilha. A cobertura de variantes e os limiares dessas trajetórias ainda precisam de validação com participantes usando webcam. Modelos personalizados têm prioridade nas classes que cobrem.

## Coleta, treino e inferência

1. Abra [localhost:3000/coleta](http://localhost:3000/coleta). Após obter consentimento, informe um código pseudônimo por pessoa, selecione a classe, ative a câmera e capture amostras em poses e condições variadas. Baixe o JSON. O arquivo contém vetores de landmarks, classe e código da pessoa.
2. Repita com participantes diferentes e inclua exemplos `OUTRO` de configurações de mão fora do currículo. Use o mesmo código para todas as amostras de uma pessoa. As 42 coordenadas 2D são relativas ao punho, escaladas pela distância ao ponto mais afastado e refletidas horizontalmente para a mão esquerda.
3. Execute o treino com os arquivos coletados e o código da pessoa de validação:

   ```bash
   npm run train -- public/models/libras p03 ml-pipeline/datasets/*.json
   ```

   Cada classe exige ao menos 10 amostras de treino e 3 da pessoa reservada para validação. Esses números habilitam o script. Para avaliar a utilidade do modelo, colete exemplos de mais pessoas e teste erros por classe com participantes adicionais que ficaram fora do treino.
4. O script exporta `model.json` e um shard `weights-*.bin` para `public/models/libras/`. Mantenha os artefatos referenciados juntos na publicação e rode o build novamente ao servi-los em produção. A interface verifica as dimensões e as classes antes de inferir.
5. Nos desafios estáticos, o estúdio confirma a configuração após cinco leituras consecutivas compatíveis. A classificação por modelo exige confiança mínima de 80% e margem de 15 pontos sobre a segunda hipótese. Os desafios de movimento verificam a configuração ao longo da trajetória. O modo geométrico salva a conclusão sem atribuir percentual de confiança. O percentual representa a confiança do classificador na classe, sem medir precisão linguística ou qualidade de toda a execução.

As referências são ilustrações interativas renderizadas no navegador com poses 3D representativas da base LibraSign. Permitem mudar o ângulo, destacar cada dedo e controlar o tempo da animação nas letras da trilha que exigem movimento.

Os efeitos originais de acerto, resposta incorreta na etapa Responda e conclusão são compostos de várias vozes e sintetizados pelo navegador. Use o botão de volume no cabeçalho para controlar os efeitos. A preferência é salva nesse navegador.

O currículo cobre datilologia. Para incluir vocabulário além da datilologia, especialmente sinais que usem as duas mãos, tronco e expressão facial, amplie a representação de entrada e grave sequências com revisão pedagógica de pessoas fluentes em Libras.

## Progresso

- Cada primeira conclusão concede **20 XP** e libera a lição seguinte. A tela de conclusão mostra o XP recebido, a ofensiva, o nível e as conquistas desbloqueadas naquela tentativa. Cada **60 XP** sobe um nível.
- Uma conclusão ou revisão registra atividade no dia de São Paulo. Revisões mantêm a melhor confiança e não duplicam o XP.
- A página inicial também mostra as conquistas já obtidas, e o perfil reúne a coleção, a atividade recente e o histórico. As conquistas são liberadas pela primeira conclusão, primeira unidade concluída, sete dias consecutivos e confiança de pelo menos 90% em uma tentativa com classificador.
- A confiança é enviada pelo cliente. O progresso é pessoal e esse valor não oferece atestado independente de desempenho.

## Verificação

```bash
npm run typecheck
npm run build
```
