-- Data API から Task テーブルを直接読み書きさせない
ALTER TABLE "Task" ENABLE ROW LEVEL SECURITY;
