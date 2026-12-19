# あれから何日（Webアプリ）

「最後に○○してから何日」をカードで表示するアプリです。通知機能はありません。
目安の日数に近づくとカードがオレンジ、到達・超過すると赤になります。

## GitHub で公開してiPhoneに入れる手順

1. GitHub で「New repository」→ 名前を `arekara`（なんでもOK）、**Public** にして作成
2. 「uploading an existing file」を開き、このフォルダの **ファイルをすべて**
   （index.html / app.js / style.css / sw.js / manifest.webmanifest / png 3枚）ドラッグして
   「Commit changes」
   ※ フォルダごとではなく、ファイルを直接入れてください
3. リポジトリの Settings → Pages → Branch を `main` / `(root)` にして Save
4. 1〜2分待つと `https://（ユーザー名）.github.io/arekara/` が表示されます
5. iPhone の **Safari** でそのURLを開く → 共有ボタン → 「ホーム画面に追加」

## 注意
- データは iPhone の中だけに保存されます（GitHub には送られません）
- ホーム画面に追加したアイコンから開いて使ってください（Safariで開く場合と保存場所が別です）
- 設定タブの「バックアップをコピーする」で、データを控えておけます
- 更新したいときは、GitHub 上でファイルを上書きアップロードします
