# 💑 家族めも

夫婦・家族で共有できる、**リアルタイム同期メモアプリ**です。
片方が書いたメモがもう片方の画面にすぐ反映され、相手の追加は通知で知らせます。落ち着いたテラコッタ系の配色の PWA（ホーム画面に追加可能）です。

🔗 公開URL: [memo0901-7138a.web.app](https://memo0901-7138a.web.app)
📦 リポジトリ: [github.com/junia2009/family-memo](https://github.com/junia2009/family-memo)

---

## ✨ 主な機能

### メモ管理

- 📝 **作成・編集・削除** … タイトル・本文を記録（チェック項目だけでも可）。一覧のメモをタップすると詳細を表示
- ☑️ **チェックリスト** … メモに項目を追加し、詳細画面でタップしてチェック。編集画面では、左のつまみ（≡）を長押しして順番を入れ替え可能。ふたりが同時にチェックしても両方反映
- 🛒 **買い物リストの受け取り** … [わが家の料理帖](https://github.com/junia2009/my_cook_book)などから、材料を受け取り。買い残しのある買い物リストがあればそこに追加し、なければ新しく作成。名前と単位が同じ材料は合計して1行で表示
- 📌 **ピン留め** … 大事なメモを一覧の上部に固定表示
- 🎨 **カラーラベル** … 6色（ピンク/レッド/オレンジ/グリーン/ブルー/なし）で色分け
- 📷 **画像添付** … 1つのメモに複数の写真を添付可能（元ファイルは1枚5MBまで）。アップロード前にブラウザ側で自動圧縮（最大1280px / JPEG品質75%）

### 表示・絞り込み・並び替え

- 🔍 **検索** … タイトル・本文・チェック項目をキーワードで絞り込み
- 🎨 **カラーフィルター** … 色ごとに表示/非表示をトグル。「なし」（色未設定）も対象。検索と併用可。「全色解除」「すべて表示」で一括切替
- ↕️ **並び替え** … 次の3種類。どのモードでもピン留めメモが上に表示されます
  - 🕐 **作成順** … タップで新しい順 ↔ 古い順を切替
  - 🎨 **カラー別** … 色ごとにまとめて表示（同じ色の中では新しい順）
  - ✋ **手動** … メモを長押ししながらドラッグして並べ替え。並び順は保存され、ふたりで共有。検索・絞り込み中は並べ替え不可で、ピン留めと通常のメモをまたぐ移動もできません

検索・フィルター・並び替えモードの選択は保存されず、アプリを開き直すと初期状態（全色表示・新しい順）に戻ります。

### ふたりで使うための機能

- 🔄 **リアルタイム同期** … Firestore の購読で、相手の変更が即座に反映
- 🔔 **通知** … 相手がメモや買い物リストの材料を追加すると通知。一覧の案内から「オンにする」を押すと、アプリを閉じていても届く（iPhone はホーム画面に追加したアプリのみ対応）
- ✅ **既読管理** … 相手のメモを**開くと既読**になります（詳細表示・編集のどちらでも）。未読のメモにはドット、ヘッダーには未読件数を表示。ふたりとも既読で ✅ を表示
- 👩👨 **投稿者表示** … 「あや」「りょう」をアイコン付きで識別

### その他

- 🔑 **Google ログイン** … 許可リストに登録したアカウントだけが利用可能
- 📱 **PWA対応** … ホーム画面に追加してアプリのように起動。アプリ本体（画面）はキャッシュされますが、メモの閲覧・同期には通信が必要
- 🎀 **演出** … 背景の浮遊アニメーション、空状態のアニメーションなど

---

## 🛠 技術構成

| 区分 | 使用技術 |
| --- | --- |
| フロントエンド | React 18 + Vite 5 |
| バックエンド | Firebase（Firestore / Authentication / Storage） |
| ホスティング | Firebase Hosting |
| 並べ替え（ドラッグ） | dnd-kit |
| PWA | vite-plugin-pwa + Workbox |

### ディレクトリ構成

```
family-memo/
├── public/                     … PWA / ホーム画面用アイコン
├── src/
│   ├── main.jsx                … エントリーポイント
│   ├── App.jsx                 … 認証状態の管理・画面の出し分け
│   ├── firebase.js             … Firebase 初期化
│   ├── imageUtils.js           … メモの画像URL取得（新旧データ形式の差を吸収）
│   ├── checklist.js            … チェックリストの読み書き
│   ├── sharedList.js           … 他のアプリから買い物リストを受け取る
│   ├── memoUtils.js            … 未読の判定
│   ├── mergeItems.js           … 買い物リストの同じ材料を合計
│   ├── device.js               … 端末の識別
│   ├── notify.js               … アプリを開いている間の通知
│   ├── push.js                 … 閉じていても届く通知の登録と送信依頼
│   ├── version.js              … 画面に表示するバージョン
│   ├── index.css               … 全体共通のスタイル
│   ├── sw.js                   … Service Worker（PWA / キャッシュ）
│   └── components/             … 各画面（同名の .css を併置）
│       ├── Login.jsx           … ログイン画面（Google）
│       ├── UserSelect.jsx      … あや / りょう の選択
│       ├── MemoList.jsx        … メモ一覧・リアルタイム購読・通知・既読・並び替え（中核）
│       ├── MemoItem.jsx        … 一覧の各メモカード
│       ├── PushBanner.jsx      … 通知をオンにする案内
│       ├── SharedListDialog.jsx … 届いた買い物リストの確認
│       ├── ChecklistEditor.jsx … チェック項目の入力と並べ替え
│       ├── MemoForm.jsx        … メモ作成・編集フォーム（画像圧縮含む）
│       └── MemoDetail.jsx      … メモ詳細表示
├── .github/workflows/deploy.yml … 自動デプロイ
├── supabase/functions/push/    … 通知の送信役（Supabase Edge Function）
├── .env.example                … 環境変数のサンプル
├── .env.production             … 公開してよい本番設定（通知の送信役の URL）
├── .firebaserc                 … デプロイ先の Firebase プロジェクト
├── generate-icons.mjs          … アイコン生成（sharp 使用）
├── generate-icons.cjs          … 旧デザインのアイコン生成（実行すると古い絵に戻る）
├── firebase.json               … Hosting / Firestore / Storage の設定
├── firestore.rules             … Firestore セキュリティルール
├── storage.rules               … Storage セキュリティルール
└── vite.config.js              … Vite + PWA 設定
```

### 画面フロー

```
Google ログイン（許可リストにないアカウントは拒否）
   ↓
ユーザー選択（あや / りょう）   ※初回のみ。以降は記憶
   ↓
メモ一覧（作成・編集・検索・並び替え・リアルタイム同期）
   ↓ メモをタップ
メモ詳細 → 編集
```

選んだ名前は Firestore の `userProfiles` に保存され、ログアウト後も、別の端末でも引き継がれます。

### データモデル（Firestore）

- `memos/{memoId}` … メモ本体
  - `title`, `content`, `pinned`, `color`, `imageUrls`（添付画像URLの配列）
  - `items`（チェックリスト。`{ 項目ID: { text, done, order, from } }` のマップ。`from` は材料の元のレシピ）
  - `shopping`（買い物リストなら `true`）
  - `order`（手動並び替え用の表示順。未設定のメモは末尾に新しい順で並ぶ）
  - `author`（投稿者名）, `deviceId`（通知の自己判定用）
  - `readBy`（既読ユーザー名の配列）
  - `createdAt`, `updatedAt`
- `allowedUsers/{メールアドレス}` … 利用を許可する Google アカウント（ドキュメントの有無だけで判定。アプリからは変更不可）
- `pushSubscriptions/{deviceId}` … 通知を受け取る端末（`author`, `endpoint`, `p256dh`, `auth`, `updatedAt`）
- `userProfiles/{uid}` … Google ログインユーザーのプロフィール
  - `userName`（「あや」または「りょう」）

画像は Storage の `memos/{memoId}/images/{imageId}` に保存されます（1メモに複数枚添付可能）。
旧形式の単一画像（`imageUrl` フィールド / `memos/{memoId}/image`）も表示時に自動で読み込まれます。

### 他のアプリからの買い物リスト連携

料理帖は、本人の Google アカウントで Firestore に直接書き込みます。許可リストに登録した人だけが使えます。利用するには Firebase Console の Authentication → ログイン方法 → Google で、「外部プロジェクトのクライアント ID」に料理帖の OAuth クライアント ID を追加します。

追加先は、未チェックの項目が残っている買い物メモのうち最新のものです。`shopping` が `true` のメモのほか、題名に「買い物」「買うもの」などが入った手書きのメモも対象です（チェック項目がないメモは、買い終えたか判断できないため対象外）。なければ新しいメモを作ります。

直接書き込めないときは、次の形のリンクで受け取ります。開くと確認画面が出て、保存を押すまで登録されません。

```
https://memo0901-7138a.web.app/#shopping=<URLエンコードした JSON>
```

```json
{ "v": 1, "title": "肉じゃが 4人分の買い物", "items": ["玉ねぎ 2個", "牛肉 300g"] }
```

- 項目は100件まで、タイトルと各項目は100文字までです。超えた分は切り捨てます。
- `#` より後ろはサーバーに送信されません。受け取った後は URL から消えます。

---

## 🚀 セットアップ

### 必要なもの

- Node.js 18.17 以上の 18 系、または 20.3 以上
- Firebase CLI（デプロイ時のみ。`npm install -g firebase-tools`）

### 1. Firebase プロジェクトを準備

1. [Firebase Console](https://console.firebase.google.com/) でプロジェクトを作成
2. **Firestore Database** を有効化（本番モード / asia-northeast1 推奨）
3. **Authentication** で「Google」を有効化（「匿名」は不要なので無効のまま）
4. **Storage** を有効化（画像添付に必要）
5. 「プロジェクトの設定」→ Webアプリを追加し、`firebaseConfig` の値を控える

### 2. 環境変数を設定

`.env.example` を `.env.local` にコピーして値を入力します。

```bash
cp .env.example .env.local     # macOS / Linux
copy .env.example .env.local   # Windows
```

```
VITE_FIREBASE_API_KEY=xxxxxxxxxxxxxxx
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:xxxxxxxxx
```

> `.env.local` は `.gitignore` で除外されており、リポジトリにはコミットされません。

### 3. 利用するアカウントを許可リストに登録

Firebase Console の Firestore Database で、利用者ごとにドキュメントを作成します。

- コレクションID: `allowedUsers`
- ドキュメントID: Google アカウントのメールアドレス（**すべて小文字**）
- フィールド: 不要（空のままでよい）

登録したアカウントだけがログインできます。利用をやめる人は、ドキュメントを削除すればアクセスできなくなります。どちらも再デプロイは不要です。

### 4. 依存をインストールして起動

```bash
npm install
npm run dev
```

新しい Firebase プロジェクトを使う場合は、先に「ビルドとデプロイ」の手順で Firestore / Storage のルールを反映してください。

ブラウザで [localhost:5173](http://localhost:5173) を開くと使えます。

---

## 📦 ビルドとデプロイ

初回は Firebase にログインし、デプロイ先を確認します。

```bash
firebase login
firebase use          # 現在のデプロイ先を表示
```

> ⚠️ `.firebaserc` のデプロイ先は公開中のプロジェクト（`memo0901-7138a`）です。別のプロジェクトを使う場合は、デプロイ前に `default` を書き換えてください。

```bash
# 1. 本番用にビルド（src/ → dist/）
npm run build

# 2. Firebase へデプロイ（Hosting + Firestore/Storage ルール）
firebase deploy
```

Storage のルールは Firestore の許可リストを参照します。初回デプロイ時に、Storage から Firestore へのアクセス権限の付与を求められたら許可してください。

デプロイ後の URL（例: `https://your-project.web.app`）を開けば、どの端末からでも利用できます。

### 自動デプロイ（GitHub Actions）

`master` に push すると、`.github/workflows/deploy.yml` がビルドとデプロイ（Hosting + Firestore / Storage ルール）を行います。`.md` だけの変更では動きません。GitHub の Actions 画面から手動でも実行できます。

最初に一度だけ、次の設定が必要です。

1. `allowedUsers` に利用者を登録する（「セットアップ」の手順3）
2. Firebase Console の Storage →「ルール」に `storage.rules` の内容を貼り付けて公開し、Firestore へのアクセス権限を求められたら許可する（自動デプロイではこの許可が付与されず、**ないと画像を読み書きできません**）
3. Google Cloud Console で、デプロイ専用のサービスアカウントを作成し、「Firebase 管理者」（`roles/firebase.admin`）と「API キー閲覧者」（`roles/serviceusage.apiKeysViewer`）のロールを付ける
4. そのサービスアカウントの JSON 鍵を作成し、中身全体を GitHub の Actions Secret `FIREBASE_SERVICE_ACCOUNT` に登録する

> ⚠️ JSON 鍵はプロジェクトを操作できる秘密情報です。リポジトリにコミットせず、登録後は手元のファイルを削除してください。

Firebase の設定値（`VITE_FIREBASE_*`）は自動取得するため、登録は不要です。Web アプリが複数ある場合だけ、使うアプリIDを Actions の変数 `FIREBASE_APP_ID` に設定します。

### 通知の送信役（Supabase Edge Function）

閉じている端末への通知は、わが家の料理帖と同じ Supabase プロジェクトに置いた関数 `push` が送ります。自動デプロイの対象外なので、`supabase/functions/push/index.ts` を変更したら手動で反映します。

1. Edge Functions のシークレットに `PUSH_SECRET`（32文字以上のランダムな文字列）を登録する
2. 関数を作成し、`index.ts` の内容を貼り付けてデプロイする。URL の末尾（slug）は作成時に決まり、表示名を変えても変わらない。現在の slug は `bright-responder` で、変える場合は `.env.production` の `VITE_PUSH_URL` と、料理帖の `src/family.ts` を合わせる
3. 関数の設定で「Verify JWT」を無効にする（呼び出した人の確認は、関数が Firebase のトークンと Firestore のルールで行う）

関数が動いていない間は、アプリに通知の案内が出ません。`PUSH_SECRET` を変えると、各端末は次にアプリを開いたときに登録し直します。

### 一部だけ反映したい場合

```bash
firebase deploy --only hosting     # アプリ本体だけ
firebase deploy --only firestore   # Firestore ルールだけ
firebase deploy --only storage     # Storage ルールだけ
```

---

## 🔐 セキュリティについて

- メモと画像を読み書きできるのは、**許可リスト（`allowedUsers`）に登録した Google アカウントだけ**です。Firestore / Storage のセキュリティルールがサーバー側で判定します。
- 許可リストはアプリから変更できません。登録・削除は Firebase Console で行います。
- 許可された全員で1つのメモ空間を共有します。メモごとの公開範囲は設定できません。
- 画像のダウンロードURLには閲覧用トークンが含まれ、**URLを知っている人はログインなしで画像を開けます**。画像のURLは他人に共有しないでください。
- 通知の送信先（`pushSubscriptions`）は、許可された人どうしで読み書きできます。通知の本文は暗号化され、ブラウザ各社の通知サーバーを経由します。

---

## 💻 スクリプト

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー起動（ホットリロード） |
| `npm run build` | 本番ビルド（`dist/` を生成） |
| `npm run preview` | ビルド結果をローカルで確認 |
| `node generate-icons.mjs` | `public/` のアイコンを再生成（上書き） |
| `firebase deploy` | Firebase へデプロイ |
