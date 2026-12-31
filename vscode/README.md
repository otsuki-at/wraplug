# Wraplug(VS Code 拡張機能)

日本語の文章を禁則処理を考慮しながら指定した幅で折り返して整形します．
プロジェクト全体の説明と整形の仕様は，ルートの README を参照してください．

## コマンド

コマンドパレット(`Ctrl/Cmd+Shift+P`)から実行します．

| コマンド | 動作 | ショートカット(Windows/Linux) | ショートカット(macOS) |
|---|---|---|---|
| `Wraplug: Format Selection` | 選択範囲を一つの文章として改行を結合してから折り返す | `Ctrl+Alt+W` | `Cmd+Alt+W` |
| `Wraplug: Format Document` | 既存の改行を維持してファイル全体の各行を折り返す | `Ctrl+Alt+Shift+W` | `Cmd+Alt+Shift+W` |

- `Format Selection` で何も選択していない場合は通知が表示され，何も変更されません
- 複数の範囲を選択している場合は，それぞれを独立して整形します

### ショートカットの変更

`Ctrl+K Ctrl+S`(macOS は `Cmd+K Cmd+S`)でキーボードショートカットを開き，「wraplug」で検索して変更します．
`keybindings.json` で変更する場合は，初期のキーを無効にしてから，新しいキーを割り当てます．

```json
[
  { "key": "ctrl+alt+w", "command": "-wraplug.formatSelection" },
  {
    "key": "ctrl+alt+j",
    "command": "wraplug.formatSelection",
    "when": "editorTextFocus"
  }
]
```

## 設定

| 設定名 | 型 | 初期値 | 説明 |
|---|---|---|---|
| `wraplug.lineLength` | 整数(1以上) | 70 | 折り返し幅．半角を1，全角を2として数えた表示幅(70 は全角35文字分) |

設定画面で「wraplug」を検索するか，`settings.json` に次のように書きます．
変更は，次にコマンドを実行したときから反映されます(再起動は不要です)．

```json
"wraplug.lineLength": 30
```

## ビルドとインストール

`.vsix`(拡張機能のインストール用ファイル)をソースから作成します．Node.js 20 以上が必要です．

```bash
git clone git@github.com:otsuki-at/wraplug.git
cd wraplug
cd vscode
npm install
npm run package          # wraplug-0.1.0.vsix ができる
code --install-extension wraplug-0.1.0.vsix
```

- インストール後は，VS Code の再読み込み(コマンドパレットの `Developer: Reload Window`)が必要な場合があります．
- ソースを変更して作り直したときは，`code --install-extension wraplug-0.1.0.vsix --force` で上書きします．
- 画面からは，拡張機能ビューの「…」メニュー →「VSIX からインストール…」でも入れられます．

`npm run package` は，`../core/` を含めて1ファイル(`dist/extension.cjs`)にまとめてから `.vsix` にします．
そのため，リポジトリの `core/` が `vscode/` の外にあっても，配布物に含まれます．

### アンインストール

```bash
code --uninstall-extension wraplug.wraplug
```

画面からは，拡張機能ビューで「Wraplug」を選び，歯車アイコン →「アンインストール」を選びます．
`settings.json` の `wraplug.lineLength` と，`keybindings.json` に書いた設定は残るので，不要であれば手で消してください．
