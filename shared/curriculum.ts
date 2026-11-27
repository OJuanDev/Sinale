export const letters = [
  "A", "B", "C", "Ç", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
  "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
] as const;
export type Letter = (typeof letters)[number];

export const signs: Record<Letter, string> = {
  A: "Feche os quatro dedos e mantenha o polegar estendido junto à lateral do indicador.",
  B: "Estenda e una os quatro dedos. Dobre o polegar sobre a palma.",
  C: "Curve os dedos e o polegar, deixando uma abertura em C.",
  Ç: "Faça a configuração de C e balance a mão brevemente para os lados.",
  D: "Estenda o indicador e encoste o polegar nos dedos curvados.",
  E: "Dobre os quatro dedos e aproxime suas pontas do polegar dobrado.",
  F: "Junte polegar e indicador. Mantenha os outros três dedos estendidos.",
  G: "Estenda o indicador e alinhe o polegar na mesma direção, mantendo os demais dedos fechados.",
  H: "Estenda indicador e médio com o polegar entre eles. Gire o punho.",
  I: "Erga o dedo mínimo e mantenha os demais dobrados.",
  J: "Com o dedo mínimo estendido, trace um J no ar.",
  K: "Posicione indicador e médio com o polegar entre eles. Eleve a mão.",
  L: "Estenda o indicador para cima e o polegar para o lado. Feche os demais dedos.",
  M: "Sobreponha indicador, médio e anelar ao polegar, com os dedos apontando para baixo.",
  N: "Sobreponha indicador e médio ao polegar, com os dedos apontando para baixo.",
  O: "Curve os dedos e una suas pontas ao polegar, fechando um círculo.",
  P: "Use a configuração de K voltada para baixo.",
  Q: "Use a configuração de G voltada para baixo.",
  R: "Cruze indicador e médio e mantenha os demais dedos dobrados.",
  S: "Feche a mão e cruze o polegar à frente dos dedos.",
  T: "Posicione o polegar entre os dedos dobrados, seguindo a referência visual.",
  U: "Estenda indicador e médio juntos.",
  V: "Estenda e separe indicador e médio.",
  W: "Estenda e separe indicador, médio e anelar.",
  X: "Curve o indicador e faça um deslocamento curto, mantendo os demais dedos recolhidos.",
  Y: "Estenda polegar e mínimo, mantendo os outros três dedos dobrados.",
  Z: "Com o indicador estendido, desenhe um Z no ar.",
};

export const motionHints = {
  Ç: "Mantenha a forma de C e balance a mão para os lados.",
  H: "Gire o punho mantendo a configuração da mão.",
  J: "Trace a curva de um J com a ponta do dedo mínimo.",
  K: "Eleve a mão mantendo a configuração.",
  X: "Desloque ligeiramente o indicador curvado.",
  Z: "Trace três segmentos com o indicador, em zigue-zague.",
} as const;
export type MotionLetter = keyof typeof motionHints;
export function isMotionLetter(letter: Letter): letter is MotionLetter {
  return Object.hasOwn(motionHints, letter);
}

const moduleData = [
  { id: "bases", title: "Primeiros sinais", description: "Aprenda as primeiras configurações do alfabeto manual.", letters: ["A", "B"] },
  { id: "formas", title: "Explore as formas", description: "Pratique formas curvas e ângulos com os dedos.", letters: ["C", "L"] },
  { id: "grupo-1", title: "De D a I", description: "Pratique configurações próximas e o giro do H.", letters: ["D", "E", "F", "G", "H", "I"] },
  { id: "grupo-2", title: "De J a Q", description: "Explore a direção da palma e os movimentos de J e K.", letters: ["J", "K", "M", "N", "O", "P", "Q"] },
  { id: "grupo-3", title: "De R a W", description: "Pratique posições dos dedos e formas parecidas.", letters: ["R", "S", "T", "U", "V", "W"] },
  { id: "grupo-4", title: "X, Y, Z e Ç", description: "Complete o alfabeto com os últimos traçados.", letters: ["X", "Y", "Z", "Ç"] },
] as const satisfies readonly { id: string; title: string; description: string; letters: readonly Letter[] }[];

export const modules = moduleData.map(module => ({
  ...module,
  lessons: (module.letters as readonly Letter[]).map(letter => ({
    id: `letra-${letter === "Ç" ? "cedilha" : letter.toLowerCase()}`, title: `Letra ${letter}`, letter,
  })),
}));
export const lessons = modules.flatMap(module => module.lessons);
export const XP_PER_LESSON = 20;
export const badges = [
  { id: "first", icon: "✦", title: "Primeiro Sinal", detail: "Conclua a primeira lição." },
  { id: "week", icon: "♨", title: "7 Dias Seguidos", detail: "Estude durante sete dias consecutivos." },
  { id: "bases", icon: "★", title: "Mestre das Bases", detail: "Complete o primeiro módulo." },
  { id: "precision", icon: "◎", title: "Confiança 90%+", detail: "Consiga pelo menos 90% de confiança do modelo." },
] as const;
