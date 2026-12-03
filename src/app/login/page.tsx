import { LoginForm } from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{ authError?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { authError } = await searchParams;
  const initialError =
    authError === "confirmation"
      ? "メール認証を完了できませんでした。もう一度登録メールのリンクを確認してください。"
      : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <LoginForm initialError={initialError} />
    </main>
  );
}