import {
  apiErrorSchema,
  deletedTodoResponseSchema,
  todoListResponseSchema,
  todoResponseSchema,
} from "@/lib/validations/todo";
import type { TodoResponse } from "@/lib/validations/todo";
import { z } from "zod";

export type Todo = TodoResponse;

async function requestJson<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  });

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("APIから有効なJSONレスポンスを受け取れませんでした。");
  }

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(body);
    throw new Error(
      parsedError.success
        ? parsedError.data.error
        : `TODO APIでエラーが発生しました (${response.status})。`,
    );
  }

  return schema.parse(body);
}

export async function createTodo(title: string): Promise<Todo> {
  return requestJson("/api/todos", todoResponseSchema, {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export async function getTodos(): Promise<Todo[]> {
  return requestJson("/api/todos", todoListResponseSchema);
}

export async function updateTodoTitle(
  id: string,
  title: string,
): Promise<Todo> {
  return requestJson(
    `/api/todos/${encodeURIComponent(id)}`,
    todoResponseSchema,
    {
      method: "PATCH",
      body: JSON.stringify({ title }),
    },
  );
}

export async function setTodoCompletion(
  id: string,
  isDone: boolean,
): Promise<Todo> {
  return requestJson(
    `/api/todos/${encodeURIComponent(id)}`,
    todoResponseSchema,
    {
      method: "PATCH",
      body: JSON.stringify({ isDone }),
    },
  );
}

export async function deleteTodo(id: string): Promise<void> {
  await requestJson(
    `/api/todos/${encodeURIComponent(id)}`,
    deletedTodoResponseSchema,
    { method: "DELETE" },
  );
}
