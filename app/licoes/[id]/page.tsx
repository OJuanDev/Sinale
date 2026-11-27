import { notFound, redirect } from "next/navigation";
import Practice from "@/components/Practice";
import { lessonTrack, nextInTrack } from "@/shared/tracks";
import { currentUser } from "@/lib/auth";
import { getProgress } from "@/lib/progress";

export default async function Lesson({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pratica?: string }> }) {
  const [{ id }, { pratica }] = await Promise.all([params, searchParams]);
  const free = pratica === "livre";
  const track = lessonTrack(id);
  const index = track?.lessons.findIndex(lesson => lesson.id === id) ?? -1;
  if (!track || index < 0) notFound();
  const user = await currentUser();
  const progress = getProgress(user?.id);
  const completed = progress.completed.includes(id);
  if (!free && !completed && nextInTrack(track, progress.completed)?.id !== id) redirect(`/#${track.id}`);
  return <Practice key={`${id}:${free}`} lesson={track.lessons[index]} free={free}
    next={track.lessons[index + 1]?.id} signedIn={Boolean(user)} />;
}
