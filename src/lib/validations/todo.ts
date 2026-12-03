import { z } from "zod";

export const todoIdSchema = z.string().uuid();

export const createTodoSchema = z
  .object({
    title: z.string().trim().min(1, "タイトルを入力してください。").max(500),
  })
  .strict();

export const updateTodoSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "タイトルを入力してください。")
      .max(500)
      .optional(),
    isDone: z.boolean().optional(),
  })
  .strict()
  .refine((value) => value.title !== undefined || value.isDone !== undefined, {
    message: "title または isDone を指定してください。",
  });

export const todoResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  isDone: z.boolean().nullable(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export const todoListResponseSchema = z.array(todoResponseSchema);

export const deletedTodoResponseSchema = z.object({
  id: z.string().uuid(),
});

export const apiErrorSchema = z.object({
  error: z.string(),
});

export type TodoResponse = z.infer<typeof todoResponseSchema>;
