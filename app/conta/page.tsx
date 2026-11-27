import { Account } from "@/components/Account";
import { allLessons as lessons } from "@/shared/tracks";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ lesson?: string }> }) {
  const { lesson } = await searchParams;
  return <Account destination={lessons.some(item => item.id === lesson) ? `/licoes/${lesson}` : "/"} />;
}
