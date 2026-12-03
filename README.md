# NOWHERE

Three.js によるリミナルスペース FPS。出撃ごとに生成される廃区画で物資を回収し、テレホンカードを手に入れて公衆電話から帰還する。回収品は拠点で売却・加工できる。区画で死亡すると持ち込んだ装備と今回の回収品を失う。

## 静かな回線

短編試遊 `still-line.html` は、目標画を先に決めて作った一場面。似た開口部が重なる暗い区画で、人影と電話の位置を確かめて帰還する。本編メニューから起動できる。

## ローカル起動

```sh
npm ci
npm run dev
```

Vite が表示する URL でゲームを開く。メニューの **Weapon Lab** または `weapon-lab.html` で、弾倉交換・残弾確認・ジャム・被弾表現を試せる。メニューの **Lighting Lab** または `lighting-lab.html` で照明・影・素材の比較画面を開く。部屋、廊下、床と壁の近接の固定視点があり、初期設定に戻して同じ条件を再現できる。Lab の「本編をテストプレイ」で VHS の設定を引き継いで出撃できる。プレイ中は Esc で休止し、VHS の切り替えと再開ができる。

`npm run build` でゲームと各Labを `dist/` に生成し、`npm exec -- vite preview` で確認できる。Vite を使わずにソースを配信する場合は `python -m http.server 8000` で起動できる。この場合は Three.js 0.175.0 の CDN への接続が必要。

開発ルールと実装履歴は AGENTS.md と docs/HANDOVER.md を参照。

公開先（Pages 設定済みの場合）: https://tar01m0.github.io/nowhere/
