import { lessons as alphabet, modules as alphabetModules } from "./curriculum";
import { conversationLessons, conversationModules } from "./conversation";

export const tracks = [
  { id: "conversas", title: "Saudações e apresentações", description: "Cumprimente e comece a se apresentar em Libras.", modules: conversationModules, lessons: conversationLessons },
  { id: "alfabeto", title: "Alfabeto manual", description: "Pratique as configurações usadas para soletrar.", modules: alphabetModules, lessons: alphabet },
] as const;

export const allLessons = [...alphabet, ...conversationLessons];

export function nextInTrack(track: (typeof tracks)[number], completed: readonly string[]) {
  return track.lessons.find(lesson => !completed.includes(lesson.id));
}

export function lessonTrack(id: string) {
  return tracks.find(track => track.lessons.some(lesson => lesson.id === id));
}
