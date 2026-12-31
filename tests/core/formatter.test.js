import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { formatSelection, formatDocument } from "../../core/index.js";

const opt = (lineLength) => ({ lineLength });

describe("折り返し(formatDocument)", () => {
    test("全角文字を幅2として折り返す", () => {
        assert.equal(formatDocument("あいうえおかきくけこ", opt(10)), "あいうえお\nかきくけこ");
    });

    test("ちょうど幅に収まる場合は折り返さない", () => {
        assert.equal(formatDocument("あいうえお", opt(10)), "あいうえお");
    });

    test("半角と全角の混在", () => {
        assert.equal(formatDocument("abc あいう", opt(8)), "abc あい\nう");
    });

    test("英単語の途中では折り返さない", () => {
        assert.equal(formatDocument("hello world foo", opt(11)), "hello world\nfoo");
    });

    test("折り返し位置の空白は削除される", () => {
        assert.equal(formatDocument("aaaa bbbb", opt(5)), "aaaa\nbbbb");
    });

    test("幅を超える長い単語は分割せずはみ出す", () => {
        assert.equal(formatDocument("abcdefghijkl mno", opt(5)), "abcdefghijkl\nmno");
    });

    test("英単語と全角文字の境界では折り返せる", () => {
        assert.equal(formatDocument("Wraplugは", opt(8)), "Wraplug\nは");
    });

    test("1文字が幅より大きい場合でも無限ループしない", () => {
        assert.equal(formatDocument("あい", opt(1)), "あ\nい");
    });

    test("既存の改行と空行を維持する", () => {
        const input = "山田太郎\n研究活動\n\nあいうえおかきくけこ";
        assert.equal(formatDocument(input, opt(10)), "山田太郎\n研究活動\n\nあいうえお\nかきくけこ");
    });

    test("行頭の空白は残し、折り返し後の行には引き継がない", () => {
        assert.equal(formatDocument("  あいうえお", opt(8)), "  あいう\nえお");
    });

    test("行末の空白は削除する", () => {
        assert.equal(formatDocument("abc  \ndef\t", opt(10)), "abc\ndef");
    });

    test("空白のみの行は空行になる", () => {
        assert.equal(formatDocument("a\n   \nb", opt(10)), "a\n\nb");
    });

    test("末尾の改行を維持する", () => {
        assert.equal(formatDocument("abc\n", opt(10)), "abc\n");
    });

    test("空文字列", () => {
        assert.equal(formatDocument("", opt(10)), "");
    });
});

describe("改行コード", () => {
    test("CRLF と CR を LF に変換する", () => {
        assert.equal(formatDocument("a\r\nb\rc\nd", opt(10)), "a\nb\nc\nd");
        assert.equal(formatSelection("a\r\n\r\nb", opt(10)), "a\n\nb");
    });
});

describe("選択範囲の整形(formatSelection)", () => {
    test("通常の改行を結合する(文字は挿入・削除しない)", () => {
        assert.equal(formatSelection("あい\nうえ", opt(100)), "あいうえ");
        assert.equal(formatSelection("foo\nbar", opt(100)), "foobar");
    });

    test("空行は段落の区切りとして維持する", () => {
        assert.equal(formatSelection("あい\nうえ\n\nかき\nくけ", opt(100)), "あいうえ\n\nかきくけ");
    });

    test("連続する空行も維持する", () => {
        assert.equal(formatSelection("あ\n\n\nい", opt(100)), "あ\n\n\nい");
    });

    test("結合後に折り返す", () => {
        assert.equal(formatSelection("あいう\nえおか\nきくけこ", opt(10)), "あいうえお\nかきくけこ");
    });

    test("各行の行末空白と、2行目以降の行頭空白は削除する", () => {
        assert.equal(formatSelection("ab  \n  cd", opt(100)), "abcd");
    });

    test("段落の最初の行の行頭空白は残す", () => {
        assert.equal(formatSelection("  ab\n  cd\n\n  ef\n gh", opt(100)), "  abcd\n\n  efgh");
    });

    test("末尾の改行を維持する", () => {
        assert.equal(formatSelection("あ\nい\n", opt(100)), "あい\n");
    });

    test("設計書の例", () => {
        const input = "Wraplugは、日本語の文章を\n読みやすく整形するための\nツールです。\n\n禁則処理にも対応します。";
        const out = formatSelection(input, opt(40));
        assert.equal(out.split("\n\n")[1], "禁則処理にも対応します。");
        for (const line of out.split("\n")) {
            assert.ok(line.length <= 40);
        }
        assert.equal(out.replace(/\n/g, ""), input.replace(/\n/g, ""));
    });
});

describe("オプション", () => {
    test("lineLength 省略時は40", () => {
        const text = "あ".repeat(21);
        assert.equal(formatDocument(text), "あ".repeat(20) + "\nあ");
    });

    test("不正な lineLength はエラー", () => {
        assert.throws(() => formatDocument("a", opt(0)), RangeError);
        assert.throws(() => formatSelection("a", opt(1.5)), RangeError);
        assert.throws(() => formatDocument("a", opt("40")), RangeError);
    });
});
