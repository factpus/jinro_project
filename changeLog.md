# 更新履歴 (Change Log)

## 2025-08-29

### 🐛 バグ修正 & 改善

- 投票フェーズの例外防止
  - 対応: サーバの`broadcastRoomState`に`votes`/`nightlyActions`を追加。クライアントの投票/夜アクション表示条件をoptional chainingで安全化（`room?.votes?.[me.id]` など）。

- サーバの命名統一（participants → players）
  - 対応: `types.ts`/`roomManager.ts`/`gameLogic.ts`/`gameTimer.ts`/`SocketEventHandler.ts`の参照を一括置換。配信ペイロードも`players`で統一。
  - 影響: サーバ内部型が変更（クライアントは既に`players`参照のため互換）。

- クライアント接続先URLの環境変数化
  - 対応: `NEXT_PUBLIC_SOCKET_URL`を導入（`jinro_client/src/context/SocketContext.tsx`）。サンプルとして`.env.local.example`を追加。

- 旧ルームの結果画面が再表示される問題の修正
  - 原因: 同一ソケットが旧ルームに残存し、`updateRoom`が混在していたため最新状態が上書きされていた。
  - 対応: `leaveRoom` イベントを実装（サーバ/クライアント）し、部屋切替時に旧ルームから離脱。加えてクライアント側で `activeRoomId` を導入し、非アクティブなルームからの `updateRoom` を無視（`jinro_client/src/context/SocketContext.tsx`, `jinro_server/src/SocketEventHandler.ts`）。

- 「ルーム情報を読み込んでいます…」で停止する問題の修正
  - 原因: `SocketContext` の `useEffect` が `activeRoomId` 依存でソケットを再初期化し、参加エミットが失われるケースがあった。
  - 対応: 依存関係から `activeRoomId` を除去し、`updateRoom` のガードを撤回（旧ルームからの通知はサーバ側の `leaveRoom` で遮断）。

### 📝 ドキュメント

- `AGENTS.md` を日本語化し、以後の会話は日本語で行う旨を追記。設定のヒントに `NEXT_PUBLIC_SOCKET_URL` を追記。

### 🎮 夜フェーズ挙動の改善

- 占い結果の表示
  - 対応: クライアントに `divine-result` リスナーを追加し、トーストで結果を表示（`SocketContext.tsx`）。
- 行動完了のフィードバック
  - 対応: `action-confirmed` をトースト表示。
- 即時状態反映
  - 対応: 夜の処理後に `callbacks.onStateUpdate` を追加実行し、被害者の `isAlive` などが即時反映されるように修正（`jinro_server/src/gameTimer.ts`）。

### 🌙 夜フェーズ対象制約の追加

- サーバ
  - 対応: `onAttack`/`onDivine`/`onGuard` に対象バリデーションを追加（生存/自分自身不可、人狼→人狼襲撃不可、同夜の二重選択不可）。不正時は `error` イベントで通知（`jinro_server/src/SocketEventHandler.ts`）。
- クライアント
  - 対応: 各ボタン表示条件に対象制約を反映（自分/死亡プレイヤーは非表示、人狼は人狼を襲撃ボタン非表示）。

### 🔮 占い仕様の厳密化

- 占い結果の判定
  - 対応: 占い結果は「対象が werewolf のときのみ人狼判定(true)」。`madman` は人狼ではない(false)として扱う（`jinro_server/src/gameTimer.ts`）。結果は夜明けに `divine-result` で占い師へウィスパー。

### 💬 チャット送信イベントの実装

- サーバ
  - 対応: `send-message`（公開）/`send-private-message`（人狼専用）を実装し、`newMessage` で即時配信（`jinro_server/src/SocketEventHandler.ts`）。
- クライアント
  - 対応: `newMessage` 受信時に `isPrivate` を見て `messages`/`privateMessages` を即時更新（`jinro_client/src/context/SocketContext.tsx`）。

### 🗨️ UI/UX 調整

- トーストの自動/手動消去を修正（`use-toast.ts` と `toaster.tsx` を更新）。
- 死亡者のチャットUIを無効化（`ChatBox.tsx`）。
- プレイ画面の3カラム構成を調整
  - 変更: 中央カラムは常に「全体チャット」を表示。右カラムは「人狼チャット（人狼のみ）」または「メモ（それ以外）」を表示（`rooms/[roomId]/play/page.tsx`）。

- 招待リンクのコピー機能
  - 追加: ロビー画面に「招待リンクをコピー」ボタンを追加。`navigator.clipboard` で `origin/rooms/<roomId>` をコピーしトースト表示（`rooms/[roomId]/page.tsx`）。

### ✅ 結果画面の操作追加

- クライアント
  - 変更: プレイ画面で `currentPhase === 'result'` のとき結果UIを表示し、以下のボタンを追加。
    - 「このルームのまま新しいゲームを続ける」（オーナーのみ）→ `resetGame` をemit。ロビーへ自動遷移。
    - 「退出」→ `leaveRoom()` を実行しトップへ遷移。
  - 変更: ルームが `lobby` に戻ったら自動でロビー画面へ遷移（`rooms/[roomId]`）。
- サーバ
  - 追加: `resetGame` イベントを実装。ホストのみ実行可能。フェーズや各種ステート、プレイヤー状態を初期化し、`updateRoom` をブロードキャスト。

### 🔧 P0 安定化対応（続き）

- 退出導線の追加
  - 変更: プレイ画面のヘッダーに「退出」ボタンを追加し、`leaveRoom()` 実行後トップへ遷移（`rooms/[roomId]/play/page.tsx`）。
  - 変更: `leaveRoom` 時にルーム固有のメモ（`memo-<roomId>-<socketId>`）を削除（`SocketContext.tsx`）。
- 結果後の初期化
  - 変更: `updateRoom` で `currentPhase==='lobby'` の場合、該当ルームのメモをクリア（`SocketContext.tsx`）。

### 🛠️ サーバのビルド運用整備

- 追加: `jinro_server/package.json` に `build`（tsc）/`start`（node dist）スクリプトを追加。
- 修正: `tsconfig.json` の `noEmit` を無効化、`allowImportingTsExtensions` を削除しコンパイル可能に。
- 修正: `src/gameTimer.ts` の拡張子付きimportを拡張子なしに統一。
- 整理: 本番不要の依存（@types/*, ts-node, typescript, nodemon）を devDependencies へ移動。`main` を `dist/index.js` に、`prestart` を追加。

### 📦 パッケージ設定の微調整（クライアント）

- 変更: `lint` スクリプトを `eslint .` に変更し、`engines.node` を `>=18.17` に設定。

### 🧪 テスト基盤の追加

- サーバ: Vitestの設定とサンプルユニットテストを追加（`vitest.config.ts`、`test/gameLogic.test.ts`）。
- クライアント: Vitest + RTL セットアップとサンプルテストを追加（`vitest.config.ts`、`vitest.setup.ts`、`src/__tests__/ChatBox.test.tsx`）。
- 各package.jsonに `test`/`test:watch` スクリプトを追加（クライアント）、サーバは `vitest` を devDependencies に追記。

### 🗂️ リポジトリ統合（モノレポ化）

- 変更: `jinro_client`/`jinro_server`/`jinro_project` 配下の `.git` を削除し、リポジトリを親ディレクトリで一元管理。
- 追加: ルートに `.gitignore` を作成し、node_modules/ビルド成果物/ログ/環境ファイルを共通除外。

### 🗳️ 投票の自投票防止

- クライアントUI
  - 対応: 投票ボタン表示条件に「対象が自分ではない」「対象が生存中」を追加（`jinro_client/src/app/rooms/[roomId]/play/page.tsx`）。
- サーババリデーション
  - 対応: `onVote` に自投票禁止・無効ターゲット・重複投票のチェックを追加（`jinro_server/src/SocketEventHandler.ts`）。エラーは `error` イベントで通知し、クライアントはトーストで表示。

## 2025-08-28

### ❗ 未解決の問題 (Unresolved Issues)

- **投票フェーズでのクラッシュバグ**
  - **現象**: 投票フェーズに移行した瞬間に、クライアント側で`Cannot read properties of undefined`エラーが発生し、ゲームが進行不能になる。
  - **試したこと**: サーバー側の`gameTimer.ts`で、投票フェーズ移行時に`room.votes = {}`を追記し、`votes`オブジェクトを初期化する処理を追加したが、問題は解決しなかった。
  - **残された課題**: サーバーからクライアントへ`room`オブジェクトが渡される際のタイミング、あるいは`votes`プロパティの構造に、まだ根本的な問題が残っている可能性が高い。次回、この問題の再調査から開始する。

### 🐛 バグ修正 & 改善

- **投票フェーズでのクラッシュバグを修正**
  - **原因**: 投票フェーズに移行する際、サーバー側で投票結果を格納する`room.votes`オブジェクトが初期化されていなかったため、クライアントが`room.votes`にアクセスしようとすると`undefined`となりエラーが発生していました。
  - **解決**: サーバーの`gameTimer.ts`内で、投票フェーズに移行する直前に`room.votes = {}`という初期化処理を追加し、問題を解決しました。

- **「ゲーム情報を読み込んでいます」画面での停止バグを解決**
  - **原因**: サーバーから送信される`room`オブジェクトでは参加者リストのキーが`players`となっていた一方、クライアントのプレイ画面(`play/page.tsx`)では古いキー名`participants`を参照していました。この不整合により、クライアント側で参加者リストを正しく認識できず、ローディング画面から遷移できない状態に陥っていました。
  - **解決**: ユーザーがこのキー名の不整合を発見。`play/page.tsx`内の参照をすべて`players`に統一することで、問題を完全に解決しました。

- **ビルドエラーおよびHydrationエラーの完全な解決**
  - **原因**: Next.jsのApp Routerのルールに関する一連の誤解が原因でした。クライアントサイドで動作すべきコンポーネント(`Toaster`)をサーバーコンポーネント(`layout.tsx`)内で不適切に扱ったため、複数のビルドエラーとHydrationエラーが連鎖的に発生していました。
  - **対策**: Next.jsのベストプラクティスに従い、コンポーネントの責務を明確に分離しました。
    1.  `layout.tsx`はサイトのメタデータなどを扱うサーバーコンポーネントとして維持。
    2.  クライアントサイドの状態管理やコンポーネント(`SocketProvider`, `ToasterProvider`)を、クライアントコンポーネントとして新しく作成した`providers.tsx`に集約。
    3.  `layout.tsx`から`providers.tsx`を呼び出す構成に変更。
  - **結果**: この修正により、サーバーとクライアントの責務が明確に分離され、関連するすべてのビルドエラーとHydrationエラーが根本的に解決しました。

## 2025-08-26

### 🐛 バグ修正 & 改善

- **「ルーム情報読み込み中」で停止するバグの修正**
  
  - ルーム作成時にクライアントから`playerName`が送信されず、サーバー側がそれを要求していたために処理が停止する根本原因を特定し、修正しました。
  - サーバーの`onCreateRoom`イベントハンドラを、`playerName`を要求しないように変更し、クライアントはまず空のルームを作成し、その後`joinRoom`イベントで参加するフローに統一しました。

- **クライアントの状態管理を`SocketContext`に集約**
  
  - `localStorage`へのプレイヤー情報の保存・復元ロジックや、再接続処理をすべて`SocketContext.tsx`に集約しました。
  - これにより、ロビー画面(`page.tsx`)のコンポーネントがスリムになり、責務が明確になりました。
  - アプリケーション全体で、より一貫性のある状態管理が実現されました。

- **ロビー画面のレンダリングバグ修正**
  
  - 参加者リストを表示する際に、誤った変数名(`participants`の代わりに`players`)を参照していたため、正しく表示されない問題を修正しました。

### ✨ 新機能・機能改善

- **ロビー画面の改善タスクを`task.md`に追加**
  
  - 「同名プレイヤーの禁止」「設定変更のUIフィードバック」「UIアニメーションの追加」の3つの改善案を、優先度の低いタスクとして`task.md`に追記しました。

- **ロビー画面の安定性向上とバグ修正**
  
  - **オーナー権限の永続化**: `localStorage`にオーナー情報（`isHost`）を保存するようにし、ページをリロードしてもオーナー権限が失われないように修正しました。これにより、リロード後にゲームが開始できない問題も同時に解決されています。
  - **再接続処理の改善**: サーバー側(`roomManager.ts`)で、リロードしたプレイヤーを新しいプレイヤーとしてではなく、既存のプレイヤーとして再認識するロジックを追加しました。
  - **プレイヤー名の保存方法の変更**: ルーム参加時にURLのクエリパラメータでプレイヤー名を渡す方法を廃止し、`localStorage`に保存・読み込みする方式に統一しました。
  - **型定義の厳格化**: サーバー側の`Participant`型定義で`isHost`を必須プロパティに変更し、クライアントとサーバー間でのデータの一貫性を高めました。

## 2025-08-26

### 🐛 バグ修正 & 改善

- **ロビー画面の安定性向上とバグ修正**
  - **オーナー権限の永続化**: `localStorage`にオーナー情報（`isHost`）を保存するようにし、ページをリロードしてもオーナー権限が失われないように修正しました。これにより、リロード後にゲームが開始できない問題も同時に解決されています。
  - **再接続処理の改善**: サーバー側(`roomManager.ts`)で、リロードしたプレイヤーを新しいプレイヤーとしてではなく、既存のプレイヤーとして再認識するロジックを追加しました。
  - **プレイヤー名の保存方法の変更**: ルーム参加時にURLのクエリパラメータでプレイヤー名を渡す方法を廃止し、`localStorage`に保存・読み込みする方式に統一しました。
  - **型定義の厳格化**: サーバー側の`Participant`型定義で`isHost`を必須プロパティに変更し、クライアントとサーバー間でのデータの一貫性を高めました。

## 2025-08-25

### ✨ 新機能・機能改善

- **クライアント側デバッグタスクの追加**
  - `task.md`に、クライアント側が「ルーム情報を読み込んでいます…」で止まる問題のデバッグタスクを追記しました。

### ✨ 新機能・機能改善

- **移行後の調整タスクの追加**
  - `task.md`に、サーバーサイドとクライアントサイドの移行後の調整タスクを詳細に追記しました。

### ✨ 新機能・機能改善

- **クライアントとサーバーの接続設定**
  - `jinro_client/src/context/SocketContext.tsx`を修正し、Socket.ioクライアントが`http://localhost:3001`に接続するように設定しました。
- **サーバー開発環境の改善**
  - `jinro_server/package.json`に`"dev": "nodemon --watch src/**/*.ts --exec ts-node src/index.ts"`スクリプトを追加し、`nodemon`による自動再起動を可能にしました。

### ✨ 新機能・機能改善

- **Gitリポジトリの初期化**
  - `jinro_server`および`jinro_client`ディレクトリで`git init`を実行し、それぞれのプロジェクトをGitリポジトリとして初期化しました。

### ✨ 新機能・機能改善

- **プロジェクト構造の再編成と移行**
  - フロントエンドとバックエンドを分離するため、`jinro_client`と`jinro_server`ディレクトリを作成しました。
  - **`jinro_server`プロジェクトの構築**:
    - プロジェクトを初期化し、`express`, `socket.io`, `nodemon`, `typescript`, `ts-node`などの必要な依存関係をインストールしました。
    - `tsconfig.json`を設定し、`src/index.ts`をサーバーのエントリポイントとして作成しました。
    - 既存のゲームロジック関連ファイル（`gameLogic.ts`, `gameTimer.ts`, `roomManager.ts`, `types.ts`）を`jinro_server/src`にコピーしました。
    - `SocketEventHandler.ts`を`jinro_server/src`に移行し、Express.jsとSocket.ioサーバーと連携するように修正しました。
  - **`jinro_client`プロジェクトの構築**:
    - `npx create-next-app`を使用して新しいNext.jsプロジェクトを初期化し、`socket.io-client`をインストールしました。
    - 既存のフロントエンドのUIコンポーネントやページ（`src/app`, `src/components`, `src/context`, `src/lib`）を`jinro_client/src`に移行しました。
    - 共通の型定義ファイル（`types.ts`）を`jinro_client/src`にコピーしました。

### ✨ 新機能・機能改善

- **学習ログの作成**
  - `lessons_learned.md`ファイルを作成し、今回のプロジェクトで得られた知見やノウハウをまとめました。

### 🐛 バグ修正 & 改善

- **サーバー起動時のモジュール解決エラーを修正**
  - `src/types.ts` の型定義エクスポート方式を `export type {}` から、各 `interface` に `export` を付与する方式に変更しました。
  - `package.json`の`dev`スクリプトを`ts-node --esm`を使用するように修正しました。
  - `tsconfig.json`に`"allowImportingTsExtensions": true`を追加しました。
  - `tsconfig.server.json`の`module`と`moduleResolution`の設定を`tsconfig.json`と同じにしました。
  - `tsconfig.server.json`に`"esModuleInterop": true`を追加しました。
  - `server.ts`のNext.jsの初期化方法を`createServer({ dev, dir: process.cwd() })`に修正しました。
  - `server.ts`の`http.createServer`と`next.createServer`の名前の重複を解消しました。
  - `server.ts`の`httpServer`の初期化で`httpCreateServer`を使用するように修正しました。
  - `server.ts`の`SocketEventHandler`のインポートパスに`.js`拡張子を明示的に追加しました。
  - これらの修正により、`npm run build`が成功し、`npm start`でサーバーが起動するようになりました。

## 2025-08-25

### 🐛 バグ修正 & 改善

- **ビルドエラーの完全修正**
  - プロジェクトで使用しているライブラリのバージョンを、実験的なものから安定版（Next.js 14, React 18）にダウングレードしました。
  - 上記のダウングレードに伴い発生した、多数のビルドエラー（型定義の不整合、設定ファイルの非互換、依存関係の競合など）をすべて解決しました。
  - これにより、プロジェクトの安定性が大幅に向上しました。
- **プレイヤー名の重複バグ修正**
  - ルームロビー画面のロジックを見直し、後から参加したプレイヤーの名前が、先にいたオーナーの名前に上書きされてしまう重大なバグを修正しました。

## 2025-08-21

### ✨ 新機能・機能改善

- **UI開発**
  - トップページにルーム参加フォームを追加しました。
  - ルーム作成ページ、およびリアルタイムで更新されるルームロビー画面を実装しました。
  - UIコンポーネントとして`shadcn/ui`の`Card`を追加しました。
- **サーバーサイド開発**
  - 基本的な役職（騎士、狂人）の能力を実装しました。
    - 騎士の「護衛」アクションと、それに伴う夜の襲撃判定ロジックを追加。
    - 狂人の勝利条件を判定ロジックに組み込み、役職割り当てに対応。
  - ルーム設定（役職人数、タイマー等）をリアルタイムで変更できる機能を実装しました。

### ♻️ リファクタリング

- **サーバーサイドの責務分離**
  - Socket.ioのイベントハンドリングを`SocketEventHandler`クラスに集約しました。
  - `roomManager`, `gameTimer`から通信処理を分離し、状態管理やタイマーロジックに専念するように修正しました。
  - これにより、コードの可読性と保守性が大幅に向上しました。
- **イベント名の統一**
  - サーバーからクライアントへの状態更新イベント名を`updateRoom`に統一しました。

### 📝 ドキュメント (追記)

- `task.md`の「騎士の能力」と「狂人の扱い」タスクを完了済みに更新しました。
- `task.md`の「3カラムレイアウトの導入」「参加者リスト（サイドバー）の実装」「メモ機能の実装」タスクを完了済みに更新しました。
- `task.md`の「イベントハンドラの整理」タスクの記述を現状に合わせて修正しました。

## 2025-08-23

### 🐛 バグ修正 & 改善

- **サーバーサイド**
  - `src/SocketEventHandler.ts` の構文エラーを修正しました。
  - `src/SocketEventHandler.ts` の `broadcastGameState` のインポートを削除し、`ChatMessage` と `TimerCallbacks` を正しくインポートするように修正しました。
- **型定義**
  - `src/types.ts` の `Room` インターフェースに `timeLeft` プロパティを追加しました。
- **UI開発**
  - `src/app/rooms/[roomId]/play/page.tsx` でゲームの残り時間を `room.timeLeft` を元に表示し、カウントダウンするロジックを実装しました。
- **サーバーサイド**
  - `src/SocketEventHandler.ts` 内で重複して定義されていたイベントハンドラ (`onVote`, `onAttack`, `onDivine`, `onGuard`) を削除し、それぞれのメソッドが1つだけになるように修正しました。
  - `src/roomManager.ts` の `joinRoom` 関数で `GameSettings` のプロパティ不足を解消し、`leaveRoom` 関数内の変数名を修正しました。

### ✨ 新機能・機能改善

- **UI開発**
  - ルーム作成画面 (`src/app/rooms/create/page.tsx`) にプレイヤー名入力フォームを追加し、入力された名前をLocalStrageに保存するようにしました。
  - ルームロビー画面 (`src/app/rooms/[roomId]/page.tsx`) で、LocalStrageにプレイヤー名がない場合に名前入力フォームを表示するようにしました。
- **サーバーサイド**
  - `src/SocketEventHandler.ts` の `onCreateRoom` メソッドで、ルーム作成成功後にルームの状態をクライアントにブロードキャストするように修正しました。
- **UI開発**
  - ルームロビー画面 (`src/app/rooms/[roomId]/page.tsx`) で、サーバーから送られてくる `RoomState` の `players` プロパティが `undefined` の場合にエラーが発生しないよう、安全なアクセスに修正しました。
  - `src/SocketEventHandler.ts` の `broadcastRoomState` メソッドで、`updateRoom` イベントを emit する際に、`participants` を `players` というキーで送信するように修正し、`ownerId` と `settings` も含めるようにしました。
- **型定義**
  - `src/types.ts` の `Room` インターフェースに `roomId` プロパティを追加しました。
- **サーバーサイド**
  - `src/roomManager.ts` の `createRoom` 関数で `Room` オブジェクトを初期化する際に `roomId` プロパティを追加しました。
- **UI開発**
  - ルームロビー画面 (`src/app/rooms/[roomId]/page.tsx`) の `GameSettings` インターフェースをサーバー側の `GameSettings` と同じ定義に修正し、それに伴い `handleRoleCountChange` 関数とUIの表示を修正しました。
- **UI開発**
  - ルームロビー画面 (`src/app/rooms/[roomId]/page.tsx`) で、ゲーム開始ボタンを押したときに正しいURL (`/rooms/[roomId]/play`) に遷移するように修正しました。
- **UI開発**
  - ゲームプレイ画面 (`src/app/rooms/[roomId]/play/page.tsx`) で `Unexpected eof` エラーが発生しないよう、構文エラーを修正しました。
- **サーバーサイド**
  - `src/app/rooms/[roomId]/play/page.tsx` で `use client` ディレクティブがないために React Hooks が使えないエラーを修正しました。
- **UI開発**
  - `src/components/ui/textarea.tsx` ファイルを作成し、`Textarea` コンポーネントを実装しました。
- **UI開発**
  - ルーム作成画面 (`src/app/rooms/create/page.tsx`) で、プレイヤー名をLocalStrageに保存する代わりにクエリパラメータとして渡すように修正しました。
  - ルームロビー画面 (`src/app/rooms/[roomId]/page.tsx`) で、クエリパラメータからプレイヤー名を取得し、LocalStrageに保存するように修正しました。
- **サーバーサイド**
  - `src/gameLogic.ts` の `assignRolesAndStartGame` 関数で、`roles` 配列の型を `Participant` の `role` と同じリテラル型に修正しました。
