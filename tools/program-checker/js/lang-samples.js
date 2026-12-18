/* Java／JavaScript／SQL／CSS サンプル集（Ver.20261218-01）
   学習テーマに合わせて、このツール用に新しく書いたオリジナル例題。
   名前・場面・数値・出力文はすべて独自に作成している。 */
'use strict';

var GENGO_JAVA_SAMPLES = [
{ name: 'Javaであいさつ', code:
`public class Main {
    public static void main(String[] args) {
        System.out.println("こんにちは、Javaの世界へ");
        System.out.println("今日から少しずつ覚えます");
    }
}
` },
{ name: 'Javaの変数と型', code:
`public class Main {
    public static void main(String[] args) {
        String town = "大田原";
        int population = 68000;
        double area = 354.36;
        boolean isCity = true;
        System.out.println(town + " 人口の目安 " + population);
        System.out.println("面積 " + area + " / 市ですか " + isCity);
    }
}
` },
{ name: '割り算と余り（Java）', code:
`public class Main {
    public static void main(String[] args) {
        int apples = 47;
        int boxes = 6;
        System.out.println("1箱あたり " + (apples / boxes) + " 個");
        System.out.println("余り " + (apples % boxes) + " 個");
        System.out.println("正確な割り算 " + ((double) apples / boxes));
    }
}
` },
{ name: 'ifで料金を分ける', code:
`public class Main {
    public static void main(String[] args) {
        int age = 15;
        int fee;
        if (age < 6) {
            fee = 0;
        } else if (age < 18) {
            fee = 400;
        } else {
            fee = 800;
        }
        System.out.println("料金は " + fee + " 円です");
    }
}
` },
{ name: 'switchで曜日名', code:
`public class Main {
    public static void main(String[] args) {
        int day = 3;
        String name = switch (day) {
            case 1 -> "月曜日";
            case 2 -> "火曜日";
            case 3 -> "水曜日";
            case 4 -> "木曜日";
            case 5 -> "金曜日";
            default -> "週末";
        };
        System.out.println(name);
    }
}
` },
{ name: 'forで合計', code:
`public class Main {
    public static void main(String[] args) {
        int total = 0;
        for (int i = 1; i <= 20; i++) {
            total += i;
        }
        System.out.println("1から20までの合計は " + total);
    }
}
` },
{ name: 'whileで半分にしていく', code:
`public class Main {
    public static void main(String[] args) {
        int value = 640;
        int count = 0;
        while (value > 1) {
            value = value / 2;
            count++;
        }
        System.out.println(count + " 回で " + value + " になりました");
    }
}
` },
{ name: '配列と拡張for', code:
`public class Main {
    public static void main(String[] args) {
        int[] scores = {72, 88, 95, 61, 84};
        int sum = 0;
        for (int score : scores) {
            sum += score;
        }
        System.out.println("平均は " + ((double) sum / scores.length));
    }
}
` },
{ name: 'メソッドを作る', code:
`public class Main {
    static int rectangleArea(int width, int height) {
        return width * height;
    }

    public static void main(String[] args) {
        System.out.println("面積は " + rectangleArea(12, 7));
    }
}
` },
{ name: 'クラスとコンストラクタ', code:
`class Book {
    String title;
    int pages;

    Book(String title, int pages) {
        this.title = title;
        this.pages = pages;
    }

    void show() {
        System.out.println(title + "（" + pages + "ページ）");
    }
}

public class Main {
    public static void main(String[] args) {
        Book book = new Book("山の記録", 248);
        book.show();
    }
}
` },
{ name: '継承と上書き', code:
`class Animal {
    String sound() {
        return "……";
    }
}

class Cat extends Animal {
    @Override
    String sound() {
        return "にゃあ";
    }
}

public class Main {
    public static void main(String[] args) {
        Animal animal = new Cat();
        System.out.println(animal.sound());
    }
}
` },
{ name: 'インターフェースで約束', code:
`interface Greeter {
    String message();
}

class Morning implements Greeter {
    public String message() {
        return "おはようございます";
    }
}

public class Main {
    public static void main(String[] args) {
        Greeter greeter = new Morning();
        System.out.println(greeter.message());
    }
}
` },
{ name: 'ArrayListで買い物メモ', code:
`import java.util.ArrayList;

public class Main {
    public static void main(String[] args) {
        ArrayList<String> items = new ArrayList<>();
        items.add("牛乳");
        items.add("卵");
        items.add("ほうれん草");
        items.remove("卵");
        for (String item : items) {
            System.out.println("買うもの: " + item);
        }
    }
}
` },
{ name: 'HashMapで在庫数', code:
`import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        HashMap<String, Integer> stock = new HashMap<>();
        stock.put("りんご", 14);
        stock.put("みかん", 9);
        stock.put("りんご", stock.get("りんご") - 3);
        System.out.println("りんごは " + stock.get("りんご") + " 個");
    }
}
` },
{ name: '文字列の加工', code:
`public class Main {
    public static void main(String[] args) {
        String text = "  Sakura,Apple,Mikan  ";
        String[] parts = text.trim().toLowerCase().split(",");
        for (String part : parts) {
            System.out.println(part + " / " + part.length() + "文字");
        }
    }
}
` },
{ name: '例外を捕まえる', code:
`public class Main {
    public static void main(String[] args) {
        String input = "12a";
        try {
            int number = Integer.parseInt(input);
            System.out.println("数値は " + number);
        } catch (NumberFormatException e) {
            System.out.println("数値として読めませんでした");
        } finally {
            System.out.println("確認を終えます");
        }
    }
}
` },
{ name: 'enumで信号', code:
`enum Signal {
    RED, YELLOW, GREEN
}

public class Main {
    public static void main(String[] args) {
        Signal signal = Signal.GREEN;
        String action = switch (signal) {
            case RED -> "止まる";
            case YELLOW -> "注意する";
            case GREEN -> "進む";
        };
        System.out.println(action);
    }
}
` },
{ name: 'ジェネリクス入門', code:
`class Box<T> {
    private T value;

    void put(T value) {
        this.value = value;
    }

    T get() {
        return value;
    }
}

public class Main {
    public static void main(String[] args) {
        Box<String> box = new Box<>();
        box.put("大切な手紙");
        System.out.println(box.get());
    }
}
` },
{ name: 'ラムダ式とStream', code:
`import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(3, 8, 5, 12, 7, 20);
        int total = numbers.stream()
            .filter(n -> n % 2 == 0)
            .mapToInt(n -> n * 10)
            .sum();
        System.out.println("偶数を10倍した合計は " + total);
    }
}
` },
{ name: '日付を扱う', code:
`import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public class Main {
    public static void main(String[] args) {
        LocalDate start = LocalDate.of(2026, 12, 18);
        LocalDate nextWeek = start.plusWeeks(1);
        DateTimeFormatter format = DateTimeFormatter.ofPattern("yyyy年M月d日");
        System.out.println("開始: " + start.format(format));
        System.out.println("1週間後: " + nextWeek.format(format));
    }
}
` },
{ name: '再帰呼び出しで階乗', code:
`public class Main {
    static long factorial(int n) {
        if (n <= 1) {
            return 1;
        }
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        System.out.println("6の階乗は " + factorial(6));
    }
}
` },
{ name: '記録を並べ替え', code:
`import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] times = {42, 18, 35, 27, 51};
        Arrays.sort(times);
        System.out.println(Arrays.toString(times));
        System.out.println("一番速い記録は " + times[0]);
    }
}
` },
{ name: 'recordで地点', code:
`record Point(int x, int y) {
    double distanceFromOrigin() {
        return Math.hypot(x, y);
    }
}

public class Main {
    public static void main(String[] args) {
        Point point = new Point(3, 4);
        System.out.println(point);
        System.out.println("原点からの距離は " + point.distanceFromOrigin());
    }
}
` },
{ name: 'StringBuilderで組み立てる', code:
`public class Main {
    public static void main(String[] args) {
        StringBuilder builder = new StringBuilder();
        for (int i = 1; i <= 5; i++) {
            if (i > 1) {
                builder.append("-");
            }
            builder.append(i * i);
        }
        System.out.println(builder.toString());
    }
}
` }
];

var GENGO_JS_SAMPLES = [
{ name: 'コンソールへ出力', code:
`console.log("こんにちは、JavaScript");
console.log("計算結果は", 12 + 30);
` },
{ name: 'letとconst', code:
`const shopName = "さくら商店";
let stock = 18;
stock = stock - 5;
console.log(shopName + "の在庫は" + stock + "個です");
` },
{ name: '文字列に値を埋め込む', code:
`const name = "あかり";
const score = 92;
console.log(\`\${name}さんの点数は\${score}点です\`);
console.log(\`あと\${100 - score}点で満点です\`);
` },
{ name: 'ifで入場料', code:
`const age = 16;
let fee;
if (age < 6) {
  fee = 0;
} else if (age < 18) {
  fee = 400;
} else {
  fee = 800;
}
console.log("入場料は" + fee + "円です");
` },
{ name: 'switchで天気の案内', code:
`const weather = "rain";
switch (weather) {
  case "sunny":
    console.log("洗濯日和です");
    break;
  case "rain":
    console.log("傘を持ちましょう");
    break;
  default:
    console.log("空の様子を見ましょう");
}
` },
{ name: 'forで星を並べる', code:
`for (let i = 1; i <= 5; i++) {
  console.log("★".repeat(i));
}
` },
{ name: 'whileで貯金', code:
`let money = 0;
let weeks = 0;
while (money < 5000) {
  money += 700;
  weeks++;
}
console.log(weeks + "週間で" + money + "円になりました");
` },
{ name: '配列のmap・filter・reduce', code:
`const prices = [120, 450, 80, 980, 300];
const expensive = prices.filter(price => price >= 300);
const withTax = expensive.map(price => Math.floor(price * 1.1));
const total = withTax.reduce((sum, price) => sum + price, 0);
console.log(withTax);
console.log("合計は" + total + "円です");
` },
{ name: 'オブジェクトの読み書き', code:
`const book = {
  title: "川辺の散歩",
  pages: 186,
  finished: false
};
book.finished = true;
console.log(book.title, book.pages + "ページ", book.finished);
` },
{ name: '関数とアロー関数', code:
`function circleArea(radius) {
  return Math.PI * radius * radius;
}
const double = value => value * 2;
console.log("面積は" + circleArea(5).toFixed(1));
console.log("2倍は" + double(21));
` },
{ name: 'クラスとメソッド（JavaScript）', code:
`class Timer {
  constructor(name) {
    this.name = name;
    this.seconds = 0;
  }
  tick() {
    this.seconds++;
    return this.name + ": " + this.seconds + "秒";
  }
}
const timer = new Timer("作業");
console.log(timer.tick());
console.log(timer.tick());
` },
{ name: 'ボタンクリック（DOM）', code:
`const button = document.createElement("button");
button.textContent = "押してください";
let count = 0;
button.addEventListener("click", () => {
  count++;
  button.textContent = count + "回押されました";
});
document.body.appendChild(button);
` },
{ name: '要素を作って並べる（DOM）', code:
`const fruits = ["りんご", "みかん", "ぶどう"];
const list = document.createElement("ul");
for (const fruit of fruits) {
  const item = document.createElement("li");
  item.textContent = fruit;
  list.appendChild(item);
}
document.body.appendChild(list);
` },
{ name: '入力に反応する（DOM）', code:
`const input = document.createElement("input");
input.placeholder = "名前を入力";
const message = document.createElement("p");
input.addEventListener("input", () => {
  message.textContent = input.value
    ? "こんにちは、" + input.value + "さん"
    : "名前を待っています";
});
document.body.append(input, message);
` },
{ name: 'Promiseとasync', code:
`function waitMessage() {
  return new Promise(resolve => {
    setTimeout(() => resolve("準備ができました"), 300);
  });
}
async function start() {
  console.log("待っています");
  const message = await waitMessage();
  console.log(message);
}
start();
` },
{ name: 'JSONの変換', code:
`const data = { town: "黒羽", event: "桜まつり", visitors: 1200 };
const text = JSON.stringify(data);
console.log(text);
const restored = JSON.parse(text);
console.log(restored.event, restored.visitors);
` },
{ name: '日付の表示', code:
`const date = new Date(2026, 11, 18);
const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
console.log(
  date.getFullYear() + "年" + (date.getMonth() + 1) + "月" +
  date.getDate() + "日（" + weekdays[date.getDay()] + "）"
);
` },
{ name: 'さいころを振る', code:
`function rollDice() {
  return Math.floor(Math.random() * 6) + 1;
}
for (let i = 0; i < 5; i++) {
  console.log((i + 1) + "回目: " + rollDice());
}
` },
{ name: 'Canvasに円を描く', code:
`const canvas = document.createElement("canvas");
canvas.width = 320;
canvas.height = 200;
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#eaf4ff";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = "#e88bb0";
ctx.beginPath();
ctx.arc(160, 100, 55, 0, Math.PI * 2);
ctx.fill();
document.body.appendChild(canvas);
` },
{ name: 'localStorageに保存', code:
`localStorage.setItem("memo", "明日の持ち物を確認する");
const memo = localStorage.getItem("memo");
console.log("保存したメモ:", memo);
` },
{ name: 'フォームの確認', code:
`function checkPassword(password) {
  if (password.length < 8) {
    return "8文字以上にしてください";
  }
  if (!/[0-9]/.test(password)) {
    return "数字も入れてください";
  }
  return "使えます";
}
console.log(checkPassword("sakura2026"));
` },
{ name: '並べ替えと検索', code:
`const runners = [
  { name: "葵", time: 13.2 },
  { name: "蓮", time: 12.8 },
  { name: "楓", time: 13.9 }
];
runners.sort((a, b) => a.time - b.time);
console.log("1位は" + runners[0].name + "さん");
console.log(runners.find(runner => runner.name === "楓"));
` },
{ name: 'SetとMap', code:
`const tags = new Set(["桜", "散歩", "桜", "写真"]);
console.log("タグの種類は" + tags.size);
const prices = new Map([
  ["りんご", 150],
  ["みかん", 90]
]);
console.log("りんごは" + prices.get("りんご") + "円");
` },
{ name: '分割代入とスプレッド', code:
`const user = { name: "ゆき", city: "大田原", age: 17 };
const { name, city } = user;
const updated = { ...user, age: user.age + 1 };
console.log(name, city);
console.log(updated);
` },
{ name: '正規表現で郵便番号', code:
`const pattern = /^[0-9]{3}-[0-9]{4}$/;
const candidates = ["324-0244", "3240244", "32-40244"];
for (const candidate of candidates) {
  console.log(candidate, pattern.test(candidate) ? "形式OK" : "形式NG");
}
` }
];

var GENGO_SQL_SAMPLES = [
{ name: '表を作る', code:
`CREATE TABLE books (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT,
    pages INTEGER,
    published_year INTEGER
);
` },
{ name: '行を追加する', code:
`INSERT INTO books (id, title, author, pages, published_year)
VALUES
    (1, '山の記録', '高原 葵', 248, 2021),
    (2, '川辺の散歩', '水野 蓮', 186, 2023),
    (3, '星空の案内', '夜空 凛', 320, 2020);
` },
{ name: '全部取り出す', code:
`SELECT id, title, author
FROM books;
` },
{ name: '条件で絞る', code:
`SELECT title, pages
FROM books
WHERE pages >= 200
  AND published_year >= 2021;
` },
{ name: '並べ替えて上位だけ', code:
`SELECT title, pages
FROM books
ORDER BY pages DESC
LIMIT 2;
` },
{ name: '件数と平均', code:
`SELECT
    COUNT(*) AS book_count,
    AVG(pages) AS average_pages,
    MAX(pages) AS longest
FROM books;
` },
{ name: 'グループごとに集計', code:
`SELECT published_year, COUNT(*) AS book_count
FROM books
GROUP BY published_year
ORDER BY published_year;
` },
{ name: 'HAVINGで集計後に絞る', code:
`SELECT author, COUNT(*) AS book_count
FROM books
GROUP BY author
HAVING COUNT(*) >= 2;
` },
{ name: '表を結合する', code:
`CREATE TABLE loans (
    id INTEGER PRIMARY KEY,
    book_id INTEGER,
    borrower TEXT,
    loan_date TEXT
);

SELECT loans.borrower, books.title, loans.loan_date
FROM loans
JOIN books ON books.id = loans.book_id;
` },
{ name: '貸出のない本も出す', code:
`SELECT books.title, loans.borrower
FROM books
LEFT JOIN loans ON loans.book_id = books.id
ORDER BY books.id;
` },
{ name: '副問い合わせ', code:
`SELECT title, pages
FROM books
WHERE pages > (
    SELECT AVG(pages)
    FROM books
);
` },
{ name: 'CASEで区分する', code:
`SELECT
    title,
    CASE
        WHEN pages < 180 THEN '短め'
        WHEN pages < 280 THEN '標準'
        ELSE '長め'
    END AS length_kind
FROM books;
` },
{ name: '重複を除く', code:
`SELECT DISTINCT published_year
FROM books
ORDER BY published_year;
` },
{ name: '範囲と候補で探す', code:
`SELECT title, published_year
FROM books
WHERE published_year BETWEEN 2020 AND 2022
   OR author IN ('高原 葵', '夜空 凛');
` },
{ name: 'あいまい検索', code:
`SELECT title, author
FROM books
WHERE title LIKE '%山%'
   OR author LIKE '水野%';
` },
{ name: '行を更新する', code:
`UPDATE books
SET pages = 252,
    published_year = 2022
WHERE id = 1;
` },
{ name: '行を削除する', code:
`DELETE FROM books
WHERE published_year < 2015;
` },
{ name: '列を追加する', code:
`ALTER TABLE books
ADD COLUMN genre TEXT DEFAULT '未分類';
` },
{ name: '索引を作る', code:
`CREATE INDEX idx_books_author
ON books (author);

CREATE INDEX idx_books_year_pages
ON books (published_year, pages);
` },
{ name: 'ビューで絞り込み表示', code:
`CREATE VIEW recent_books AS
SELECT id, title, author, published_year
FROM books
WHERE published_year >= 2021;

SELECT *
FROM recent_books
ORDER BY published_year DESC;
` },
{ name: 'トランザクション', code:
`BEGIN TRANSACTION;

UPDATE accounts
SET balance = balance - 3000
WHERE id = 1;

UPDATE accounts
SET balance = balance + 3000
WHERE id = 2;

COMMIT;
` },
{ name: 'UNIONで合わせる', code:
`SELECT title AS name, '本' AS kind
FROM books
UNION ALL
SELECT borrower AS name, '借りた人' AS kind
FROM loans
ORDER BY kind, name;
` },
{ name: 'ページ分けして読む', code:
`SELECT id, title
FROM books
ORDER BY id
LIMIT 10 OFFSET 20;
` },
{ name: '主キーと外部キー', code:
`CREATE TABLE members (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE reservations (
    id INTEGER PRIMARY KEY,
    member_id INTEGER NOT NULL,
    book_id INTEGER NOT NULL,
    reserved_on TEXT NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members (id),
    FOREIGN KEY (book_id) REFERENCES books (id)
);
` },
{ name: 'NULLの扱い', code:
`SELECT
    title,
    COALESCE(author, '作者不明') AS author_name
FROM books
WHERE author IS NULL
   OR author IS NOT NULL;
` }
];

var GENGO_CSS_SAMPLES = [
{ name: '文字と色の基本', code:
`body {
  color: #243447;
  background: #f7f9fc;
  font-family: sans-serif;
  line-height: 1.7;
}

h1 {
  color: #1565c0;
  font-size: 2rem;
}
` },
{ name: '余白と枠の箱', code:
`.notice {
  width: min(560px, 90%);
  margin: 24px auto;
  padding: 18px 22px;
  border: 2px solid #90caf9;
  border-radius: 12px;
  box-sizing: border-box;
}
` },
{ name: 'Flexで横並び', code:
`.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.toolbar nav {
  display: flex;
  gap: 12px;
}
` },
{ name: 'Gridでカード一覧', code:
`.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 18px;
}

.card {
  background: white;
  padding: 18px;
  border-radius: 14px;
}
` },
{ name: '画面幅で切り替える', code:
`.layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 24px;
}

@media (max-width: 720px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
` },
{ name: 'ホバーでふわり', code:
`.button {
  display: inline-block;
  padding: 10px 18px;
  color: white;
  background: #1976d2;
  border-radius: 999px;
  transition: transform 0.2s ease, background 0.2s ease;
}

.button:hover {
  background: #0d47a1;
  transform: translateY(-2px);
}
` },
{ name: 'アニメーション', code:
`@keyframes floaty {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.badge {
  display: inline-block;
  animation: floaty 2.4s ease-in-out infinite;
}
` },
{ name: '上に貼り付く見出し', code:
`.page-header {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
}
` },
{ name: '影のあるカード', code:
`.profile-card {
  max-width: 360px;
  padding: 24px;
  background: white;
  border-radius: 18px;
  box-shadow: 0 12px 32px rgba(21, 101, 192, 0.18);
}

.profile-card img {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  object-fit: cover;
}
` },
{ name: '表を見やすく', code:
`table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 10px 12px;
  border-bottom: 1px solid #d7e3f2;
  text-align: left;
}

tbody tr:nth-child(even) {
  background: #eef5fd;
}
` },
{ name: '入力欄のフォーカス', code:
`input, textarea, select {
  width: 100%;
  padding: 10px 12px;
  border: 1.5px solid #9db8d2;
  border-radius: 8px;
  box-sizing: border-box;
}

input:focus, textarea:focus, select:focus {
  border-color: #1565c0;
  outline: 3px solid rgba(21, 101, 192, 0.2);
}
` },
{ name: 'CSS変数で色を管理', code:
`:root {
  --main: #1565c0;
  --accent: #e88bb0;
  --paper: #ffffff;
  --ink: #243447;
}

.title {
  color: var(--main);
  border-bottom: 4px solid var(--accent);
}
` },
{ name: 'ダークモード対応', code:
`body {
  background: #ffffff;
  color: #243447;
}

@media (prefers-color-scheme: dark) {
  body {
    background: #101820;
    color: #e8eef7;
  }
}
` },
{ name: '疑似要素で飾る', code:
`.quote {
  position: relative;
  padding-left: 28px;
}

.quote::before {
  content: "“";
  position: absolute;
  left: 0;
  top: -8px;
  font-size: 2rem;
  color: #e88bb0;
}
` },
{ name: '順番で色を変える', code:
`.steps li {
  padding: 10px 14px;
  border-left: 6px solid #90caf9;
}

.steps li:nth-child(3n + 2) {
  border-left-color: #a5d6a7;
}

.steps li:nth-child(3n) {
  border-left-color: #ffcc80;
}
` },
{ name: 'あふれたらスクロール', code:
`.log {
  max-height: 240px;
  overflow-y: auto;
  padding: 14px;
  background: #10233b;
  color: #d9ecff;
  border-radius: 10px;
  font-family: monospace;
}
` },
{ name: '回転と拡大', code:
`.photo {
  transition: transform 0.25s ease;
}

.photo:hover {
  transform: rotate(-2deg) scale(1.04);
}
` },
{ name: 'グラデーション背景', code:
`.hero {
  padding: 56px 24px;
  color: white;
  text-align: center;
  background: linear-gradient(135deg, #0d47a1, #42a5f5 55%, #f8bbd0);
}
` },
{ name: 'サイドバー付き配置', code:
`.app {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  min-height: 100vh;
}

.sidebar {
  padding: 20px;
  background: #0a1220;
  color: white;
}

.main {
  padding: 24px;
}
` },
{ name: '印刷用に整える', code:
`@media print {
  .toolbar, .sidebar, button {
    display: none;
  }

  body {
    color: black;
    background: white;
    font-size: 11pt;
  }

  a {
    color: black;
    text-decoration: none;
  }
}
` },
{ name: 'キーボード操作を見せる', code:
`a:focus-visible,
button:focus-visible {
  outline: 3px solid #ff9800;
  outline-offset: 3px;
}
` },
{ name: 'コンテナ幅で変える', code:
`.panel-wrap {
  container-type: inline-size;
}

.panel {
  display: grid;
  gap: 16px;
}

@container (min-width: 640px) {
  .panel {
    grid-template-columns: 1fr 1fr;
  }
}
` },
{ name: '画像を枠に合わせる', code:
`.gallery img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 12px;
}
` },
{ name: '中央に置く', code:
`.center-box {
  min-height: 320px;
  display: grid;
  place-items: center;
  text-align: center;
}
` }
];
