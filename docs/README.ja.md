<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**今月、お金は何に消えた？** 速くて、プライベートで、オフラインでも使える支出管理アプリ。スマホでもブラウザでも使えます。

[**アプリを開く**](https://expense-bill.vercel.app) · [不具合を報告](https://github.com/Ssuppanut/My-Expense/issues) · [プライバシー](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Bahasa Indonesia](README.id.md) · **日本語** · [한국어](README.ko.md) · [Português](README.pt.md) · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="月ごとのサマリー" width="19%" />
  <img src="screenshots/quick-add.png" alt="電卓付きのクイック入力" width="19%" />
  <img src="screenshots/transactions.png" alt="日ごとにまとめた一覧" width="19%" />
  <img src="screenshots/bills.png" alt="請求とサブスク" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="ダークテーマ" width="19%" />
</p>

## どんなアプリ？

My Expense は、表計算ソフトもアカウントも広告もなしで、お金の行き先を知りたい人のための小さなアプリです。金額を入力してカテゴリをタップするだけで記録できます。サマリーで月の様子がひと目でわかります。

データはすべて**お使いの端末**に保存されます。登録は不要で、データを預かるサーバーもありません。バックアップは任意で、あなたが管理します。

## 機能

- **数秒で支出を記録。** 専用キーパッドで金額を入力し、カテゴリを1回タップすれば保存されます。キーパッドは電卓にもなり（`+ - × ÷`）、`65 + 35 × 2` のような計算ができます。任意の品名には、過去の名前とカテゴリが候補に出ます。
- **月ごとのサマリー。** 中央に月の合計を表示したドーナツグラフ、先月との差、金額順のカテゴリ一覧、支出ペースのグラフ、ハイライト、最近の項目。矢印で月を切り替えられます。
- **項目一覧。** 日ごとにまとめ、検索、カテゴリの絞り込み、編集、元に戻せる削除、元に戻せる「今月を消去」に対応します。
- **請求とサブスク。** 毎月または毎年、終了日の指定（任意）、一時停止と再開、支払日の一覧、固定費のまとめ。請求は支払日に自動で支出として記録され、「過去の請求を補完」で古い月の抜けを埋められます。
- **自分のカテゴリ。** 初期カテゴリを編集したり、アイコンと色つきで新しく追加したりできます。
- **バックアップと引っ越し。** JSON バックアップの書き出しと読み込み（スマホでは共有シートが開きます）、CSV の読み込みと書き出し、30日後のやさしいリマインド。**Google Drive** をつなぐと、このアプリだけが読める非表示フォルダにコピーを保存できます。
- **世界中で使える。** 10言語と20通貨の表示。標準では端末の設定に従います。ライト、ダーク、自動のテーマ、スマホではボトムシート、デスクトップではメニューと大きなカレンダー。
- **オフラインで動く。** PWA なので、最初に開けばその後は接続なしで使え、通常のアプリのようにインストールできます。

## 使い方

### ブラウザで

**<https://expense-bill.vercel.app>** を開きます。まず試したいときは、空のサマリーで「サンプルデータを読み込む」をタップしてください。

### スマホやパソコンにインストール

- **iPhone / iPad（Safari）:** 共有から **ホーム画面に追加**
- **Android（Chrome）:** メニューから **アプリをインストール**（または **ホーム画面に追加**）
- **デスクトップ（Chrome / Edge）:** アドレスバーのインストールアイコン

### 自分用のコピーを動かす

clone してすぐ使えます。Node.js 20.19+ または 22.12+ と npm が必要です。

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

<http://localhost:5173> を開きます。公開するには `npm run build` を実行し、`dist/` フォルダを静的ホスティング（Vercel、Netlify、Cloudflare Pages、GitHub Pages など）にアップロードします。Vercel の `vercel.json` のように、すべてのパスを `index.html` に戻す設定にしてください。

### 自分のドメインで Google Drive を使う

Google ログインは Google Cloud に登録したアドレスに結び付いています。そのため別のドメインで Drive ボタンを使うには、自分の client ID が必要です。それ以外の機能は不要でも動きます。

1. Google Cloud で **Google Drive API** を有効にし、種類「ウェブ アプリケーション」の **OAuth クライアント ID** を作成します。
2. **承認済みの JavaScript 生成元** に、サイトのアドレス（開発用に `http://localhost:5173` も）を追加します。
3. 同意画面でスコープ `https://www.googleapis.com/auth/drive.appdata` を追加します。
4. client ID を `.env.local` に書きます: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## データとプライバシー

- データはこの端末のブラウザの IndexedDB にあります。ブラウザのデータを消したり機種変更したりすると失われるので、バックアップを取ってください。
- アプリには分析も広告もアカウントもありません。Google Drive を自分でつながない限り、何も送信されません。
- Drive を使うときに求める権限は `drive.appdata` だけです。非表示フォルダにバックアップファイルを1つ置くだけで、ほかの Drive ファイルは見えません。接続はいつでも解除できます。
- データはアドレスごとに保存されます。別のドメインのコピーは、バックアップを復元するまで空のままです。

全文は [/privacy](https://expense-bill.vercel.app/privacy) にあります。

## 開発者向け

コード構成、データモデル、スクリプト、テスト、言語の追加方法は[英語の README](../README.md#for-developers)と [DECISIONS.md](../DECISIONS.md) にあります。

## 翻訳

アプリとこのページは10言語で提供しています。翻訳はすべて AI アシスタントが作成したもので、ネイティブによる確認が必要です。翻訳を改善する pull request を歓迎します。
