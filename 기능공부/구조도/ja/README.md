# 図で振り返る Study-Board の仕組み

[한국어판](../README.md) · [編集用の draw.io ファイル](study-board-ja.drawio) · [AWS 構成図](01-aws.png) · [画面と API](02-requests.png) · [ログイン](03-login.png) · [投稿と添付ファイル](04-story.png) · [データの関係](05-data.png)

チャンネルで投稿を読み、ログインして写真付きの投稿を作成するまでの流れを追ってみましょう。AWS の構成を確認するなら第 1 章から、アプリのコードを読み始めるなら第 2 章からがおすすめです。

## 1. AWS 上の通信経路

![ウェブアクセス、管理者の SSH 接続、バックエンドからの外向き通信を示す AWS 構成図](01-aws.png)

- 上段の青い矢印は、ユーザーからのリクエストが届く経路です。Front EC2 と Backend EC2 は VPC 内で通信します。
- 中段の紫の点線は、管理者がサーバーに SSH 接続する経路です。サイトの管理画面を開くときは、上段のウェブアクセスと同じ経路を使います。
- 下段のオレンジ色の矢印は右から左にたどります。バックエンドが添付ファイルを S3 にアップロードするときの経路です。

[既存の日本語版](../../../park-board-aws-architecture-portfolio-ja.drawio) · [韓国語版](../../../park-board-aws-architecture-portfolio-ko.drawio) · [韓国語の改訂版](../../../park-board-aws-architecture-portfolio-ko-readable.drawio) · [詳細構成図](../../../park-board-aws-architecture-refined.drawio) · [AWS 学習ノート](../../../AWS_ARCHITECTURE_STUDY_NOTES.md)

既存の 4 つの構成図に共通する、Front EC2 を入口とする設計を採用しました。[ALB を使う構成](../../../AWS_ARCHITECTURE_DIAGRAM.md)は別のデプロイ案です。実際の AWS リソースの稼働状況とプロキシ設定は未確認です。

## 2. チャンネルの初期表示、投稿の詳細、チャット

![Next.js サーバーからのリクエストと、ブラウザーからの HTTP 通信および Socket.IO 接続](02-requests.png)

| 操作 | フロントエンドの呼び出し元 | バックエンドの処理 |
| --- | --- | --- |
| チャンネルを開く | [サーバーコンポーネントの getChannelData](../../../front/src/app/%28noLogin%29/channels/%5Bslug%5D/page.tsx) | [ChannelsController](../../../back/src/channels/channels.controller.ts) |
| 投稿の詳細を見る | [投稿詳細画面の useQuery](../../../front/src/app/%28noLogin%29/channels/%5Bslug%5D/detail/story/%5Bid%5D/page.tsx) | [StoryController](../../../back/src/story/story.controller.ts) |
| チャットで送信する | [Socket.IO の接続とイベント](../../../front/src/app/utils/websocket.ts) | [参加確認と配信](../../../back/src/channel-chat/channel-chat.gateway.ts) · [配信前のメッセージ保存](../../../back/src/channel-chat/channel-chat.service.ts) |

**チャンネルは開けるのに、投稿の詳細やチャットが表示されないとき**は、サーバーとブラウザーがそれぞれ参照する URL を確認してください。Next.js サーバーは内部 URL を使えますが、ブラウザーには外部からアクセスできる URL が必要です。[Next.js の rewrites](../../../front/next.config.mjs) にはアップロードファイル用のパスが 5 つあります。API と Socket.IO の転送設定はデプロイ環境で別途確認してください。

## 3. ログイン状態の表示と API 認証

![ログイン画面、NextAuth、NestJS 間のリクエストとレスポンスの順序](03-login.png)

- ニックネームを画面に表示するまでの処理は、[ログイン画面](../../../front/src/app/%28beforeLogin%29/login/page.tsx)と [NextAuth の authorize および session](../../../front/src/pages/api/auth/%5B...nextauth%5D.ts) からたどれます。
- 投稿時に 401 が返る場合は、[Cookie の発行](../../../back/src/auth/auth.controller.ts)と [JWT の検証](../../../back/src/auth/jwt.strategy.ts)を確認してください。[共通の Axios インスタンス](../../../front/src/app/api/axios.ts)によるトークンの自動更新は、そのインスタンスを使うリクエストにだけ適用されます。

## 4. ファイルを添付して投稿する

![添付ファイル本体、投稿本文、ファイル URL の保存先と処理順序](04-story.png)

[投稿画面](../../../front/src/app/%28afterLogin%29/write/story/page.tsx) → [リクエストの受付](../../../back/src/story/story.controller.ts) → [アップロード設定](../../../back/src/story/story.module.ts) → [環境ごとのファイル保存先](../../../back/src/common/utils/multer.options.ts) → [StoryService.create](../../../back/src/story/story.service.ts)

画像も動画も `images` フィールドに入れて送信します。サーバーがファイルの種類を判別します。本文に写真が表示されないときは、実際の保存先とデータベースに記録された `link` を照らし合わせてください。

## 5. 各機能に関係するデータを探す

![チャンネル、投稿、コメント、購読、チャット、通知の主な関係](05-data.png)

[Channels](../../../back/src/entities/Channels.entity.ts) → [Story](../../../back/src/entities/Story.entity.ts) → [Comments](../../../back/src/entities/Comments.entity.ts) の順にたどると、投稿とコメントの関係が分かります。チャットはチャンネルに、添付ファイルは投稿に紐付きます。定義の一覧は[エンティティのディレクトリ](../../../back/src/entities/)にあります。

投稿機能を変更するときは [story モジュール](../../../back/src/story/)から確認してください。[board モジュール](../../../back/src/board/)は別の構成で実装されています。
