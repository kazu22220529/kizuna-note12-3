# kizuna-note ER図

## 概要

このアプリは現在、ブラウザの `localStorage` にデータを保存しています。
したがって、下図は `src/lib/types.ts`・`src/lib/storage.ts`・`src/lib/data.ts` に定義されたデータ構造を、
データベース形式のER図として整理したものです。

## 論理ER図

```mermaid
erDiagram
    PERSISTED_STATE {
        boolean loggedIn
        string storageKey PK "hinode-kickers-v1"
    }

    TEAM_EVENT {
        string id PK
        string type "practice | match | meeting"
        string title
        string date
        string startTime
        string endTime
        string location
        string notes "任意"
    }

    ATTENDANCE_RECORD {
        string eventId PK "TeamEvent.idをキーとして保持"
        string status "attending | absent | undecided"
        string comment
        boolean submitted
    }

    APP_NOTIFICATION {
        string id PK
        string title
        string body
        string time
        boolean read
        boolean important
    }

    NOTIFICATION_SETTINGS {
        boolean schedule
        boolean notice
        boolean result
    }

    PHOTO {
        string id PK
        string url
        string caption
        string category "練習 | 試合 | イベント"
    }

    MEMBER {
        string id PK
        string name
        string childName
        string avatar
    }

    MATCH_RESULT {
        string id PK
        string date
        string opponent
        string venue
        int myScore
        int theirScore
        string memo
    }

    SCORER {
        string name
        string time
    }

    PERSISTED_STATE ||--o{ TEAM_EVENT : "events配列"
    PERSISTED_STATE ||--o{ APP_NOTIFICATION : "notifications配列"
    PERSISTED_STATE ||--o{ PHOTO : "photos配列"
    PERSISTED_STATE ||--|| NOTIFICATION_SETTINGS : "settings"
    PERSISTED_STATE ||--o{ ATTENDANCE_RECORD : "attendanceマップ"
    TEAM_EVENT ||--o{ ATTENDANCE_RECORD : "eventIdで紐付け"
    MATCH_RESULT ||--o{ SCORER : "scorers配列"
```

## 現行実装上の関係

- `PersistedState` はJSONとしてまとめて保存され、各配列やマップを `hinode-kickers-v1` という単一キー配下に保持します。
- `ATTENDANCE_RECORD` は実装上は `Record<string, AttendanceRecord>` で、キーは `TeamEvent.id`です。
- 現在の画面はログインユーザーごとの本格的な会員管理を行っていません。`MEMBER` はサンプルデータと一覧表示用で、`ATTENDANCE_RECORD` と直接接続されて保存されるわけではありません。
- `EVENT_ATTENDANCE` はイベントID・メンバーID・出欠状態を持つサンプルマップですが、現行の永続化対象ではありません。
- `MATCH_RESULT` と `SCORER` は定数データとして保持され、`TEAM_EVENT` に明示的な外部キーで紐付いているわけではありません。
- `SCORER.name` は得点者名であり、現在は `MEMBER.name` への外部キーではありません。

## サンプル上のメンバー出欠関係

サンプルデータでは、次の概念的な関連が存在します。

```mermaid
erDiagram
    TEAM_EVENT ||--o{ EVENT_ATTENDANCE : "イベントごとの出欠"
    MEMBER ||--o{ EVENT_ATTENDANCE : "保護者ごとの出欠"

    TEAM_EVENT {
        string id PK
        string title
    }

    MEMBER {
        string id PK
        string name
        string childName
    }

    EVENT_ATTENDANCE {
        string eventId PK,FK
        string memberId PK,FK
        string status "attending | absent | undecided"
    }
```

この関係は将来的に正規化されたデータベースへ移行する際の候補です。
現行の `localStorage` 永続化では、メンバー単位の出欠データを保存していません。

## Prismaマイグレーションに残るTask

`prisma/migrations/20261121153309_init_task_schema/migration.sql` には、次のテーブル定義が残っています。
`prisma/schema.prisma` は空で、アプリの画面からは使用されていません。

```mermaid
erDiagram
    TASK {
        string id PK
        string title
        string description "任意"
        string status "TODO | IN_PROGRESS | DONE"
        string userId "外部キー制約なし"
        timestamp createdAt
        timestamp updatedAt
    }
```
