import { currentUser } from "@/lib/auth";
import { fail, readObject, sameOrigin } from "@/lib/http";
import { recordLesson } from "@/lib/progress";
import { allLessons as lessons } from "@/shared/tracks";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Origem inválida.", 403);
  const user = await currentUser();
  if (!user) return fail("Entre na sua conta para salvar seu progresso.", 401);
  const { lesson, confidence } = await readObject(request);
  if (typeof lesson !== "string" || !lessons.some(item => item.id === lesson)) return fail("Lição inválida.");
  if (confidence !== null && (typeof confidence !== "number" || !Number.isFinite(confidence) ||
    confidence < 0.8 || confidence > 1)) return fail("Confiança inválida.");
  const result = recordLesson(user.id, lesson, confidence);
  return result ? Response.json(result) : fail("Conclua a lição anterior primeiro.", 409);
}
