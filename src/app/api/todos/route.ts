import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { createTodoSchema } from "@/lib/validations/todo";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return Response.json({ error: "認証が必要です。" }, { status: 401 });
  }

  try {
    const todos = await prisma.todo.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(todos);
  } catch (error) {
    console.error("Failed to fetch todos:", error);
    return Response.json(
      { error: "TODO一覧を取得できませんでした。" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return Response.json({ error: "認証が必要です。" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "リクエスト本文が正しいJSONではありません。" },
      { status: 400 },
    );
  }

  const parsedBody = createTodoSchema.safeParse(body);
  if (!parsedBody.success) {
    return Response.json(
      { error: parsedBody.error.issues[0]?.message ?? "入力内容が不正です。" },
      { status: 400 },
    );
  }

  try {
    const todo = await prisma.todo.create({
      data: {
        title: parsedBody.data.title,
        isDone: false,
        userId: user.id,
      },
    });

    return Response.json(todo, { status: 201 });
  } catch (error) {
    console.error("Failed to create todo:", error);
    return Response.json(
      { error: "TODOを作成できませんでした。" },
      { status: 500 },
    );
  }
}
