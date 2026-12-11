# Room to Request の画面設計

## 要件

- 見る人は英語で審査する人、職場で更年期の影響がある女性、授業で変更を頼みたい生徒。
- 私用メモから、相手に頼む具体的な変更だけを取り出せると分かる。
- 最初に入る三つは「Ask for what helps.」、架空の見本のボタン、私用メモと依頼文の二面。
- 次の行動は **Try a fictional sample** を押し、チェックを一つ外して依頼文が変わるところを見る。

## 名前

使い手の動作の語は `ask`、`request`、`note`、`adjustment`、`seat`。避けたい連想は、医療機関の問診、申請の承認や法的な認定、会計の帳票。

2026-12-11 に名前の完全一致を中心に、app・software・既存作品を加えて軽く検索した。表は検索で見えた範囲。

| 候補 | 型 | 同名・近い名前を見た結果 |
| --- | --- | --- |
| Adjustment Note | 説明 | 既存会計ソフトで調整伝票の呼び方に使われている。 [会計製品の用語集](https://vyaparapp.in/glossaries/invoicing/what-is-adjustment-note) |
| Workroom Note | 説明 | 完全一致のアプリは検索結果で確認できず。Workroom と Noted が同じ検索に出る。 [Digital Workroom の Noted](https://www.digitalworkroom.co.uk/works/noted) |
| Seatnote | 造語 | 同じ語を含む座席札アプリがある。 [Seatnote Offline](https://tolodora.com/software/seatnote-offline) |
| Askframe | 造語 | 同じ語で始まる学習アプリがある。 [Askframe Academy](https://play.google.com/store/apps/details?id=com.daadigitalsketch.learntodrawcolorbysteps) |
| Meeting Margin | たとえ | 完全一致のアプリは検索結果で確認できず。会議時間の管理法に近い名称がある。 [The Meeting Margin Method](https://calnewport.com/schedule-meeting-margins/) |
| Room to Request | たとえ | GitHub・アプリストアを含む検索結果で完全一致のアプリや作品を確認できず。 |

**採用名は Room to Request。** 依頼を書く動作と、本人が参加する空間に余地を作る目的が短い言葉でつながり、職場と学校の両方に使える。

## 白黒の構図

[mocks/layouts.png](mocks/layouts.png) に A と B を並べた。絵の中の仮文は画面の面積を比較するためのもの。

| 案 | 主役・順序・操作 | 洗練させる箇所と削った要素 |
| --- | --- | --- |
| A の二面 | 導入の次に左の私用メモ、右の依頼文を同時表示する。中央は左右の変化、見本の操作は導入部、コピーは依頼文の手元。 | 作業の前後が水平に揃うようにし、手順をたどるナビゲーションを削った。 |
| B の手順 | 左の大きな一面で入力と依頼文を切り替え、右の縦レールに操作を並べる。中央は現在の作業、続行は作業面の下。 | 一度に読む範囲を絞り、私用メモと依頼文の同時表示を削った。 |

**A を採用。** クリック一回で前後が同じ画面に入り、審査員が依頼文と除外箇所を 30 秒以内に見比べられる。

## 配色

三案は同じ構図に当てた。 [配色ボード](mocks/palettes.png)

| 案 | 意味と審査画面での判断 | 洗練させる箇所と削った要素 |
| --- | --- | --- |
| Lilac & ink | 暖白の高明度と暗い紫で紙面を作り、薄紫の依頼用紙と赤みの除外タグを区別。白に対する主色のコントラストは 10.94:1。 | 主操作と手紙にだけ紫を効かせ、装飾写真と色面の大きいヘッダーを削った。 |
| Forest & linen | 生成りと暗緑の対比は 8.80:1。生活になじむ色で紙面に温かみを出せる。除外の赤と緑を意味の対で使う場面では、線とラベルも必要。 | 色数を緑と生成りに絞り、小見出しごとに色を変える案を削った。 |
| Cobalt & cloud | 淡い青灰に濃青で 6.77:1。押せる領域が映える一方、手書きの依頼文より管理画面の印象が強い。 | 文字と操作に青を集中させ、強い青の面を背景に敷く案を削った。 |

**Lilac & ink を採用。** 印刷物に近い穏やかな紙面で、見本ボタン、共有できる領域、除外された語に視線を分けられる。

## 実装仕様

| 要素 | 指定 |
| --- | --- |
| 色 | 地 `#f6f7f9`、ヘッダー `#fff`、本文 `#201d2d`、補足 `#5d5768`、主操作 `#43336a`、紙 `#fff`、依頼用紙 `#f1edf8`、境界 `#ddd9e4`、除外 `#852e31` on `#faeeed`。補足と地は 6.47:1、除外語とタグ背景は 7.61:1。 |
| 文字の段 | 題は Georgia 系の端末内セリフで 54–86 px、携帯は 44 px から。カードの題は 32 px、手紙の題は 26 px。本文・操作は端末内サンセリフで 13–16 px、補足 11–13 px。 |
| 格子と余白 | 最大 1,168 px の中央寄せ。左右同幅、間 20 px、カード内 24 px。760 px 以下は 1 列にし、見本を選ぶと共有用の面に移動する。 |
| 部品と密度 | カード半径 16 px、入力と手紙は 10 px、ボタンは 9 px。設定の Work／School は文字と選択面、除外タグは赤と取り消し線とラベル、選択項目はネイティブのチェックボックスで示す。プライバシー、モード、コピー、消去はその操作に近いところに置く。 |

## 画像生成の記録

内蔵 imagegen で 3 枚を作成した。アプリに表示する架空の回答には、Qwen3 を CPU で動かした出力を使った。

### mocks/layouts.png

```text
Use case: ui-mockup. Create a single 1536x1024 grayscale design board with A and B side-by-side showing two meaningfully different desktop browser wireframe concepts for “Adjustment Note”, a private English writing tool for work and school adjustment requests. A: centered left-aligned editorial intro above an even two-column worksheet, the left card shows a private note and Work/School switch, the right card shows a shareable draft with an inset letter; dark “Try the fictional sample” button high on the intro, inline results directly visible. B: compact right-hand numbered step rail with actions at each step, left section dominated by a large single central note-to-letter stage switching views in place; actions along bottom of stage. Use grayscale and white only, crisp flat UX wireframes with hierarchy, realistic rounded controls, no ornaments or photos, lots of clear room, label A and B discreetly outside viewport frames. Use type like system sans and a contemporary editorial serif for the hero in A, a clean sans in B. Explicitly show Sample mode and a privacy line in both. Front-on orthographic capture no perspective.
```

### mocks/palettes.png

```text
Use case: ui-mockup. One wide landscape image, a 3-up high fidelity color study of the SAME product web UI (three complete small desktop snapshots on one neat design board), branded Room to Request, a private writing tool for women navigating menopause at work and students asking for changes in class. Each snapshot contains exactly the same two-column selected compositional wireframe: compact brand and Sample mode badge, left-aligned elegant serif headline “Ask for what helps.”, short supporting line, prominent “Try a fictional sample” button, then two paper worksheet cards labeled “Private note” and “Shareable draft”, first with Work and School field choices and a lightly ruled textarea, second with an inset letter sheet. Show a single quiet checklist with checkboxes and a restrained rust red chip “perimenopause” as a removed term below the private note. No photos, no fictitious web addresses, no emblems, no extra content, no gradients. Variation 1 “Lilac & ink”: light cool-gray field #f6f7f9, dark ink #201d2d, deep plum #43336a primary, light lilac #eee9f7 output wash, subtle lavender grid and warm rust for redaction. Variation 2 “Forest & linen”: light cool-gray field #eef0f3, deep green #234b3a, gray sage #e5eee5. Variation 3 “Cobalt & cloud”: clear cool #f3f6fa, deep cobalt #244dbc, pale #e9effc. Below each viewport draw 4 small square swatches matching its listed palette and concise palette title. Tasteful editorial utility, clean borders, comfortable information density, flat straight-on layout. Use local-style serif headline and humanist sans body.
```

### mocks/selected.png

```text
Use case: ui-mockup. Create a clean, sharply rendered 1440x1000 desktop screenshot design target for the real static app Room to Request. Use light cool-gray background #f6f7f9, deep almost-black plum #201d2d, dark aubergine #43336a, subtle pale lilac #eee9f7, muted copper-red redaction. A finely crafted stationery-inspired editorial interface with no pictures. Narrow white top bar with tiny document icon and Room to Request at left, pale-lilac Sample mode badge and thin outlined Enable local AI button at right. Center a max-width 1152px region. At top left use an elegant Georgia-like 70px serif title 'Ask for what helps.' followed by body line about women navigating menopause at work and students who need a change in class. To its right, a plum button 'Try a fictional sample' with a little southeast arrow and a small padlock privacy line 'Your text stays on this device. Free to use.' Under the hero a fine horizontal rule, then a 2-column worksheet of two white cards with quiet hairline bordering and 16px corners. Left card title ‘Private note’, real Work and School segmented control, inset note textarea with an original fictional situation of requesting a seat near the door, using a fan and speaking earlier, then an annotation 'Left out of the draft' alongside a small struck-through muted red 'perimenopause' chip and a compact checklist of three chosen requests. Right card title ‘Shareable draft’, simple outlined 'Copy draft' action, inset pale-lilac letter panel with 'TO YOUR MANAGER', clear dark serif subject, and a short plain-text request containing only practical changes. At the footer of the draft a quiet 'Fictional sample · generated on CPU' line. Make all surfaces flat. Give the interface realistic spacious typographic rhythm, simple icons, polished restraint and accessible contrast. No browser chrome, no web address, no shadows beyond near-invisible, no kicker or numbering.
```

## 選んだ見本と実画面の差

[mocks/selected.png](mocks/selected.png) と [職場サンプルの実画面](screens/02-work.png) を照合した。[初期画面](screens/01-start.png)、[学校版](screens/03-school.png)、[携帯幅](screens/04-mobile.png) も撮影した。

| 番号 | 見本と実画面の差 | 対応と理由 |
| --- | --- | --- |
| 1 | 見本の横いっぱいの配置に対し、実画面は最大幅を決め、本文とボタンを少し離した。 | 直した。導入・見本ボタン・カードが 1,440 × 900 の中で収まり、読み進める起点が明確になるよう調整した。 |
| 2 | 見本では設定切替が見出しの下。実画面は同じ行の右側に置き、採用中の設定を濃い紫で示す。 | 直した。縦方向を節約し、左の除外タグとチェック項目を最初の画面に収めた。狭い幅では切替の最小幅とメモ欄の高さを確保した。 |
| 3 | 見本のセリフ主体に対し、実画面では題と小見出しにセリフ、操作と本文にサンセリフを使う。 | 直した。撮影環境でも本文のサンセリフが実際に選ばれるよう、端末内フォントの指定順を調整した。 |
| 4 | 見本の手紙は段落。実画面は個々の調整を箇条書きにし、CPU 生成の出所は用紙の下に置いた。 | 直さない。左のチェックと右の行が対応し、コピーの対象が分かりやすい。 |
| 5 | 見本にない **Clear note** を、実画面の入力側に置いた。 | 直さない。私用メモ、除外表示、依頼文を一度に消せる。 |
| 6 | 見本はデスクトップの二面。携帯幅の実画面は縦一列になる。 | 直さない。見本を押すと共有用の面へ移動し、横スクロールせずに変化を確認できる。 |
