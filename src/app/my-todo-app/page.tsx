"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  createTodo,
  deleteTodo,
  getTodos,
  setTodoCompletion,
  updateTodoTitle,
} from "@/lib/todos";
import type { Todo } from "@/lib/todos";
import { UserMenu } from "@/components/UserMenu";

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "TODOの操作に失敗しました。";
}

function formatCreatedAt(value: string | null) {
  return value
    ? new Date(value).toLocaleString("ja-JP")
    : "作成日時なし";
}

export default function MyTodoAppPage() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [busyTodoId, setBusyTodoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTodos = useCallback(async () => {
    setIsLoading(true);
    try {
      setTodos(await getTodos());
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTodos();
  }, [loadTodos]);

  async function runMutation<T>(
    todoId: string | null,
    action: () => Promise<T>,
    onSuccess: (result: T) => void,
  ) {
    setIsMutating(true);
    setBusyTodoId(todoId);
    setError(null);
    try {
      onSuccess(await action());
      return true;
    } catch (mutationError) {
      setError(errorMessage(mutationError));
      return false;
    } finally {
      setIsMutating(false);
      setBusyTodoId(null);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) {
      setError("タイトルを入力してください。");
      return;
    }

    const created = await runMutation(
      null,
      () => createTodo(title),
      (todo) => setTodos((current) => [todo, ...current]),
    );
    if (created) setNewTitle("");
  }

  async function handleUpdateTitle(todo: Todo) {
    const updated = await runMutation(
      todo.id,
      () => updateTodoTitle(todo.id, editingTitle),
      (result) => {
        setTodos((current) =>
          current.map((item) => (item.id === result.id ? result : item)),
        );
        setEditingId(null);
      },
    );
    if (updated) setEditingTitle("");
  }

  async function handleToggle(todo: Todo) {
    await runMutation(
      todo.id,
      () => setTodoCompletion(todo.id, todo.isDone !== true),
      (updated) =>
        setTodos((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        ),
    );
  }

  async function handleDelete(todo: Todo) {
    await runMutation(
      todo.id,
      () => deleteTodo(todo.id),
      () =>
        setTodos((current) => current.filter((item) => item.id !== todo.id)),
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 text-slate-900">
      <section className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
              Prisma API CRUD
            </p>
            <h1 className="mt-2 text-3xl font-bold">my-todo-app</h1>
            <p className="mt-2 text-sm text-slate-600">
              Prisma API 経由で todos テーブルを操作します。
            </p>
          </div>
          <UserMenu />
        </header>

        <form onSubmit={handleCreate} className="flex gap-2">
          <label className="sr-only" htmlFor="new-todo-title">
            新しいTODO
          </label>
          <input
            id="new-todo-title"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="やることを入力"
            maxLength={500}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            disabled={isMutating}
          />
          <button
            type="submit"
            disabled={isMutating}
            className="shrink-0 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            追加
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-6">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              読み込み中...
            </p>
          ) : todos.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              TODOはまだありません。
            </p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {todos.map((todo) => (
                <li key={todo.id} className="flex items-start gap-3 py-4">
                  <input
                    type="checkbox"
                    checked={todo.isDone === true}
                    onChange={() => void handleToggle(todo)}
                    disabled={isMutating}
                    aria-label={`${todo.title}を${
                      todo.isDone ? "未完了" : "完了"
                    }にする`}
                    className="mt-1 size-4 accent-indigo-600"
                  />

                  <div className="min-w-0 flex-1">
                    {editingId === todo.id ? (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          void handleUpdateTitle(todo);
                        }}
                        className="flex gap-2"
                      >
                        <label className="sr-only" htmlFor={`edit-${todo.id}`}>
                          TODOのタイトル
                        </label>
                        <input
                          id={`edit-${todo.id}`}
                          value={editingTitle}
                          onChange={(event) =>
                            setEditingTitle(event.target.value)
                          }
                          maxLength={500}
                          autoFocus
                          className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                          disabled={isMutating}
                        />
                        <button
                          type="submit"
                          disabled={isMutating || !editingTitle.trim()}
                          className="text-sm font-semibold text-indigo-700 disabled:opacity-50"
                        >
                          保存
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          disabled={isMutating}
                          className="text-sm text-slate-500"
                        >
                          キャンセル
                        </button>
                      </form>
                    ) : (
                      <>
                        <p
                          className={`break-words font-medium ${
                            todo.isDone
                              ? "text-slate-400 line-through"
                              : "text-slate-800"
                          }`}
                        >
                          {todo.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatCreatedAt(todo.createdAt)}
                        </p>
                      </>
                    )}
                  </div>

                  {editingId !== todo.id && (
                    <div className="flex shrink-0 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(todo.id);
                          setEditingTitle(todo.title);
                          setError(null);
                        }}
                        disabled={isMutating}
                        className="text-sm font-medium text-indigo-700 hover:text-indigo-900 disabled:opacity-50"
                      >
                        編集
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(todo)}
                        disabled={isMutating}
                        className="text-sm font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                      >
                        {busyTodoId === todo.id ? "処理中..." : "削除"}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => void loadTodos()}
          disabled={isLoading || isMutating}
          className="mt-4 text-sm font-medium text-slate-600 underline underline-offset-4 disabled:opacity-50"
        >
          一覧を再読み込み
        </button>
      </section>
    </main>
  );
}
