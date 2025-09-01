# リポジトリ ガイドライン

## プロジェクト構成とモジュール
- `jinro_project/`: カスタム Node サーバ + Socket.IO を内包した Next.js アプリ。主要ファイル: `server.ts`, `src/SocketEventHandler.ts`, `src/roomManager.ts`, `src/gameLogic.ts`, `src/gameTimer.ts`。ルートは `src/app/` 配下。
- `jinro_server/`: 単体の Express + Socket.IO バックエンド。エントリ: `src/index.ts`。モノリス相当のゲームモジュールを含む。
- `jinro_client/`: 単体サーバに接続する Next.js クライアント。主要: `src/context/SocketContext.tsx`、ルートは `src/app/rooms/**`。

## ビルド・テスト・開発コマンド
- モノリス (`jinro_project`):
  - インストール: `cd jinro_project && npm install`
  - 開発: `npm run dev`（Next + Socket.IO を `http://localhost:3000` で提供）
  - 本番: `npm run build && npm run start`
- サーバ (`jinro_server`):
  - インストール/開発: `cd jinro_server && npm install && npm run dev`（既定 `PORT=3001`）
- クライアント (`jinro_client`):
  - インストール/開発: `cd jinro_client && npm install && npm run dev`（既定 `http://localhost:3000`）
  - Socket 接続先: `src/context/SocketContext.tsx` を編集（既定 `http://localhost:3001`）。

## コーディング規約・命名
- 全体 TypeScript。インデント 2 スペース。Lint は Next アプリで `npm run lint`。
- React: コンポーネント=パスカルケース（`Button.tsx`）、フック/ユーティリティ=キャメルケース。Next ルートは `src/app/.../page.tsx`、動的は `[param]/page.tsx`。
- サーバ: 関数/変数=キャメルケース、型/インターフェース=パスカルケース。named export を推奨。

## テスト方針
- 現状、正式なテストは未設定。推奨:
  - Next: Jest + React Testing Library。`*.test.ts(x)` を同階層または `__tests__/` に配置。
  - サーバ: Jest（または Vitest）+ Supertest（HTTP/Socket 用）。
  - 導入時は各パッケージに `npm test` スクリプトを追加。

## コミット/PR ガイドライン
- 履歴はテンプレ初期化のみ。Conventional Commits の採用を推奨。
  - 例: `feat(server): add night phase timer`, `fix(client): handle socket reconnect`
- PR: 概要、関連 Issue、UI のスクショ/GIF、検証手順を記載。スコープは小さく。push 前に `npm run lint` 実行。

## セキュリティ/設定のヒント
- ポート: モノリス/クライアントは `3000`、サーバは `3001`。`PORT` で上書き可能。複数の Next を同ポートで起動しない（例: `PORT=3002 npm run dev`）。
- 接続先URL: クライアントは `NEXT_PUBLIC_SOCKET_URL` を使用（例: `.env.local` で `NEXT_PUBLIC_SOCKET_URL=http://localhost:3001`）。
- 非ローカル運用では、`jinro_server/src/index.ts` の CORS と上記環境変数を合わせて設定。

## コミュニケーション
- 本リポジトリに関する以後の会話・連絡は日本語で行います。
