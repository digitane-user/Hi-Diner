# Firebaseの設定手順

待ち時間ページと許可メール管理ページでは、Firebase AuthenticationとCloud Firestoreを使用します。HTTPSに対応したWebサーバーへ公開して使ってください。HTMLファイルを直接`file://`で開く方法には対応していません。

## Firebaseプロジェクトの作成と設定

1. Firebaseプロジェクトを作成し、ウェブアプリを登録します。
2. 「Firebase Authenticationの設定」の手順に沿ってGoogleログインを有効にし、公開先のドメインを承認済みドメインに追加します。
3. Cloud Firestoreデータベースを作成します。
4. ウェブアプリの設定から`apiKey`、`authDomain`、`projectId`、`appId`をコピーし、`firebase-config.js`に記入します。これらはFirebaseプロジェクトを識別するためのクライアント設定で、サーバー用の認証情報ではありません。
5. Firestoreの「ルール」画面に、`firestore.rules`の内容を貼り付けて公開します。
6. `index.html`、`admin.html`、`script.js`、`admin.js`、`firebase.js`、`firebase-config.js`、`style.css`、ロゴ画像をHTTPS対応のWebサーバーに配置します。

## Firebase Authenticationの設定

1. Firebase Consoleで対象のプロジェクトを開きます。
2. 左側の「構築」から「Authentication」を開き、「始める」または「Get started」を選択します（初回のみ）。
3. 「ログイン方法」または「Sign-in method」タブを開き、プロバイダ一覧から「Google」を選択します。
4. Googleログインを有効にし、求められた場合はプロジェクトのサポートメールアドレスを選択して保存します。
5. Authenticationの設定にある「承認済みドメイン」または「Authorized domains」を開き、サイトを公開するドメインを追加します。例：`example.com`。Firebase Hostingを使う場合は、利用する`web.app`または`firebaseapp.com`のドメインも確認してください。
6. HTTPSで公開したサイトを開き、「Googleでログイン」を選んで動作を確認します。Googleのログイン画面が表示され、認証後にサイトへ戻ればAuthenticationの設定は完了です。

このサイトはFirebase AuthenticationのGoogleプロバイダを使い、ブラウザー上のポップアップでログインします。Googleログインに使うメールアドレスは、Firestoreの`allowedEmails`コレクションに登録されている必要があります。管理機能を使う最初の管理者は、さらに`admins`にも登録してください（登録方法は「最初の管理者を登録する」を参照）。

最初の管理者にするメールアドレスがOutlookなどのアドレスの場合も、そのアドレスでGoogleアカウントを作成済みで、Googleログインできる必要があります。メールアドレスだけを入力してログインする仕組みではありません。

## 最初の管理者を登録する

Firestoreの「データ」画面で、次のドキュメントを手動で作成します。Googleログインに使うメールアドレスと完全に同じ、すべて小文字のメールアドレスを使用してください。

- コレクション：`admins`、ドキュメントID：`digitaneuser@outlook.com`。フィールドは任意です。例：`createdAt`（タイムスタンプ）。
- コレクション：`allowedEmails`、ドキュメントID：`digitaneuser@outlook.com`。次のフィールドを設定します。
  - `email`（文字列）：同じ小文字のメールアドレス
  - `addedBy`（文字列）：同じメールアドレス
  - `addedAt`（タイムスタンプ）

`admins`コレクションは、Webサイトから読み取り専用です。追加の管理者を登録する場合もFirebase Consoleから手動で登録してください。管理者は`admin.html`から、待ち人数の変更を許可する一般ユーザーのメールアドレスを追加・削除できます。

## 待ち人数と待ち時間

公開ページは`settings/waiting`を読み込みます。このドキュメントは、許可されたユーザーが最初に待ち人数を保存したときに作成されます。待ち人数は誰でも閲覧できますが、変更できるのはGoogleログイン済みで、許可メール一覧に登録されたアカウントだけです。待ち人数は0〜10,000人に制限され、待ち時間の目安は1人あたり10分で計算されます。

## セキュリティ上の注意

Firebase Web APIキーは公開される識別情報であり、パスワードではありません。アクセス制御はFirestoreのセキュリティルールで行います。ルールを「誰でも書き込み可能」に変更しないでください。また、サービスアカウントの認証情報をこのWebサイトに含めないでください。

最初の管理者として登録するメールアドレスは、Googleログインを完了できるGoogleアカウントである必要があります。
