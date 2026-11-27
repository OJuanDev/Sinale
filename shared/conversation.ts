export const gestureGuide = {
  oi: {
    title: "Oi", hand: "Comece com a mão em O. Termine em I, com o dedo mínimo estendido.",
    location: "À frente do peito.", movement: "Suba a mão ao trocar de O para I.",
  },
  tchau: {
    title: "Tchau", hand: "Abra a mão e deixe os dedos estendidos, com a palma para a frente.",
    location: "Ao lado do rosto, perto da altura do ombro.", movement: "Balance a mão para os lados.",
  },
  eu: {
    title: "Eu", hand: "Estenda o indicador e recolha os outros dedos.",
    location: "Aponte para o centro do próprio peito.", movement: "Sustente brevemente o apontamento.",
  },
  seu: {
    title: "Seu", hand: "Use o indicador e mantenha os demais dedos recolhidos, na variante com configuração em G.",
    location: "À frente do peito, voltado para a pessoa com quem você conversa.",
    movement: "Direcione o indicador para o interlocutor. Neste exercício, imagine que ele está na posição da câmera.",
  },
  nome: {
    title: "Nome", hand: "Estenda o indicador e o médio juntos. Recolha os outros dedos.",
    location: "À frente do peito.", movement: "Deslize a mão um pouco para o lado da mão que está sinalizando.",
  },
} as const;
export type Gesture = keyof typeof gestureGuide;

const lessons = [
  { id: "sinal-oi", title: "Oi", gestures: ["oi"], scene: "Você acabou de encontrar alguém e quer iniciar a conversa.",
    question: "Qual sinal abre esse encontro?", options: ["Tchau", "Oi", "Nome"], correct: 1 },
  { id: "sinal-tchau", title: "Tchau", gestures: ["tchau"], scene: "A conversa terminou e vocês vão se despedir.",
    question: "Para que usamos o sinal que você acabou de praticar?", options: ["Para se despedir", "Para dizer seu nome", "Para chamar a atenção"], correct: 0 },
  { id: "sinal-eu", title: "Eu", gestures: ["eu"], scene: "Você vai falar sobre si em uma apresentação.",
    question: "Para quem você aponta ao sinalizar EU?", options: ["Para o interlocutor", "Para uma terceira pessoa", "Para si mesmo"], correct: 2 },
  { id: "sinal-nome", title: "Nome", gestures: ["nome"], scene: "Antes de soletrar seu nome, você pode indicar que está falando de um nome.",
    question: "O que você pode fazer depois de sinalizar EU NOME?", options: ["Soletrar seu nome", "Apontar para o interlocutor", "Acenar para se despedir"], correct: 0 },
  { id: "conversa-apresentacao", title: "Primeira apresentação", gestures: ["oi", "eu", "nome"], scene: "Você conheceu alguém. Pratique OI → EU → NOME. Em uma conversa, você pode seguir com a soletração do seu nome.",
    question: "Qual sequência inicia uma apresentação?", options: ["TCHAU → NOME → OI", "NOME → TCHAU → EU", "OI → EU → NOME"], correct: 2 },
  { id: "conversa-perguntar-nome", title: "Qual é seu nome?", gestures: ["seu", "nome"],
    scene: "Agora é a vez da outra pessoa. Sinalize SEU → NOME olhando para o interlocutor, com expressão de pergunta.",
    question: "O que dá sentido de pergunta ao sinalizar SEU NOME?", options: ["Soletrar o alfabeto inteiro", "Usar expressão facial interrogativa", "Fazer o sinal de TCHAU"], correct: 1 },
] as const satisfies readonly {
  id: string; title: string; gestures: readonly Gesture[]; scene: string;
  question: string; options: readonly string[]; correct: number;
}[];

export type ConversationLesson = (typeof lessons)[number];
export const conversationLessons = lessons;
export const conversationModules = [
  { id: "saudacoes", title: "Saudações", description: "Cumprimente alguém e encerre uma conversa.", lessons: lessons.slice(0, 2) },
  { id: "apresentacoes", title: "Apresentações", description: "Diga quem você é e pergunte o nome da outra pessoa.", lessons: lessons.slice(2) },
];
