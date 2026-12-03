import { Prisma } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todoIdSchema, updateTodoSchema } from "@/lib/validations/todo";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function isRecordNotFound(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

async function getTodoId(context: RouteContext) {
  const { id } = await context.params;
  return todoIdSchema.safeParse(id);
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return Response.json({ error: "認証が必要です。" }, { status: 401 });
  }

  const parsedId = await getTodoId(context);
  if (!parsedId.success) {
    return Response.json(
      { error: "TODO IDが正しくありません。" },
      { status: 400 },
    );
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

  const parsedBody = updateTodoSchema.safeParse(body);
  if (!parsedBody.success) {
    return Response.json(
      { error: parsedBody.error.issues[0]?.message ?? "入力内容が不正です。" },
      { status: 400 },
    );
  }

  const data = {
    ...(parsedBody.data.title !== undefined
      ? { title: parsedBody.data.title }
      : {}),
    ...(parsedBody.data.isDone !== undefined
      ? { isDone: parsedBody.data.isDone }
      : {}),
  };

  try {
    const todo = await prisma.todo.update({
      where: { id: parsedId.data, userId: user.id },
      data,
    });

    return Response.json(todo);
  } catch (error) {
    if (isRecordNotFound(error)) {
      return Response.json(
        { error: "TODOが見つかりません。" },
        { status: 404 },
      );
    }

    console.error("Failed to update todo:", error);
    return Response.json(
      { error: "TODOを更新できませんでした。" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return Response.json({ error: "認証が必要です。" }, { status: 401 });
  }

  const parsedId = await getTodoId(context);
  if (!parsedId.success) {
    return Response.json(
      { error: "TODO IDが正しくありません。" },
      { status: 400 },
    );
  }

  try {
    const todo = await prisma.todo.delete({
      where: { id: parsedId.data, userId: user.id },
      select: { id: true },
    });

    return Response.json(todo);
  } catch (error) {
    if (isRecordNotFound(error)) {
      return Response.json(
        { error: "TODOが見つかりません。" },
        { status: 404 },
      );
    }

    console.error("Failed to delete todo:", error);
    return Response.json(
      { error: "TODOを削除できませんでした。" },
      { status: 500 },
    );
  }
}
