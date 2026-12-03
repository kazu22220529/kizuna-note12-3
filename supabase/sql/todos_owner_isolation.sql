BEGIN;

LOCK TABLE public.todos IN ACCESS EXCLUSIVE MODE;

DO $guard$
DECLARE
  existing_count bigint;
BEGIN
  SELECT COUNT(*)
    INTO existing_count
    FROM public.todos;

  IF existing_count <> 0 THEN
    RAISE EXCEPTION
      'Aborting: public.todos must be empty before adding user_id NOT NULL';
  END IF;
END;
$guard$;

ALTER TABLE public.todos
  ADD COLUMN user_id uuid NOT NULL;

ALTER TABLE public.todos
  ADD CONSTRAINT todos_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES auth.users(id)
  ON DELETE RESTRICT;

CREATE INDEX todos_user_id_idx
  ON public.todos(user_id);

DROP POLICY IF EXISTS todos_anon_all ON public.todos;
DROP POLICY IF EXISTS todos_select_own ON public.todos;
DROP POLICY IF EXISTS todos_insert_own ON public.todos;
DROP POLICY IF EXISTS todos_update_own ON public.todos;
DROP POLICY IF EXISTS todos_delete_own ON public.todos;

DO $policy_guard$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'todos'
  ) THEN
    RAISE EXCEPTION
      'Aborting: unexpected RLS policies exist on public.todos';
  END IF;
END;
$policy_guard$;

REVOKE ALL PRIVILEGES ON TABLE public.todos FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.todos FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.todos TO authenticated;

ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

CREATE POLICY todos_select_own
  ON public.todos
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY todos_insert_own
  ON public.todos
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY todos_update_own
  ON public.todos
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY todos_delete_own
  ON public.todos
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

COMMIT;
