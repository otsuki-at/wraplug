import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { formatDocument, formatSelection } from "../../core/index.js";
import {
    isLineHeadProhibited,
    isLineEndProhibited,
    isHangingPunctuation,
} from "../../core/kinsoku.js";

const opt = (lineLength) => ({ lineLength });

describe("禁則文字の判定", () => {
    test("行頭禁則文字(全分類、全角・半角)", () => {
        for (const ch of "、。，．,.)]}」』】）］｝》〉〕’”»ゝゞーぁっゃゅょゎゕゖァッャュョヮヵヶ々〻ㇰㇿ‐゠–〜~？！?!‼⁇⁈⁉・：；／:;/") {
            assert.ok(isLineHeadProhibited(ch), `${ch} は行頭禁則`);
        }
    });

    test("行頭に置ける文字は禁則ではない", () => {
        for (const ch of "あア漢aA1「（([{ ") {
            assert.ok(!isLineHeadProhibited(ch), `${ch} は行頭禁則ではない`);
        }
    });

    test("行末禁則文字(全角・半角の始め括弧)", () => {
        for (const ch of "([{〔〈《「『【〘〖〝‘“⦅«（［｛") {
            assert.ok(isLineEndProhibited(ch), `${ch} は行末禁則`);
        }
        for (const ch of "あa)」、") {
            assert.ok(!isLineEndProhibited(ch), `${ch} は行末禁則ではない`);
        }
    });

    test("ぶら下げ対象は句読点のみ", () => {
        for (const ch of "、。，．,.") assert.ok(isHangingPunctuation(ch));
        for (const ch of "」ー？・") assert.ok(!isHangingPunctuation(ch));
    });
});

describe("行頭禁則: 句読点のぶら下げ", () => {
    test("句点は前の行にぶら下がり、幅を超えてよい", () => {
        assert.equal(formatDocument("あいうえお。かき", opt(10)), "あいうえお。\nかき");
    });

    test("読点・連続する句読点もぶら下がる", () => {
        assert.equal(formatDocument("あいうえお、。か", opt(10)), "あいうえお、。\nか");
    });

    test("半角の句読点もぶら下がる", () => {
        assert.equal(formatDocument("あいうえ,お", opt(8)), "あいうえ,\nお");
        assert.equal(formatDocument("あいうえ.お", opt(8)), "あいうえ.\nお");
    });
});

describe("行頭禁則: 追い出し", () => {
    test("閉じ括弧は行頭に来ない(前の文字を次の行へ送る)", () => {
        assert.equal(formatDocument("あいうえ」おか", opt(8)), "あいう\nえ」おか");
    });

    test("ぶら下げ対象外の禁則文字は追い出される", () => {
        for (const ch of "ーゃ々・？！：；／〜‐") {
            assert.equal(formatDocument(`あいうえ${ch}お`, opt(8)), `あいう\nえ${ch}お`, `${ch}`);
        }
    });

    test("禁則文字が連続する場合はまとめて送る", () => {
        assert.equal(formatDocument("あいう」。え", opt(6)), "あい\nう」。\nえ");
    });

    test("半角の閉じ括弧も行頭に来ない", () => {
        assert.equal(formatDocument("(日本)語", opt(5)), "(日\n本)語");
    });

    test("半角の記号で始まる語も行頭に来ない", () => {
        assert.equal(formatDocument("foo bar /usr", opt(8)), "foo\nbar /usr");
    });
});

describe("行末禁則: 追い出し", () => {
    test("開き括弧は行末に来ない", () => {
        assert.equal(formatDocument("あい「うえ", opt(6)), "あい\n「うえ");
    });

    test("半角の開き括弧も行末に来ない", () => {
        assert.equal(formatDocument("ab (日本", opt(4)), "ab\n(日\n本");
    });

    test("括弧が行頭に来る場合はそのまま折り返す", () => {
        assert.equal(formatDocument("あいう「えお", opt(6)), "あいう\n「えお");
    });
});

describe("英単語の扱い", () => {
    test("単語に付いた記号は切り離さない", () => {
        assert.equal(formatDocument("Hello, world", opt(6)), "Hello,\nworld");
    });

    test("英単語と括弧の混在でも単語の途中で折り返さない", () => {
        assert.equal(formatDocument("あいう (日本語)", opt(7)), "あいう\n(日本\n語)");
    });
});

describe("追い出しで解決できない場合は、幅を超えても禁則を優先する", () => {
    test("閉じ括弧が行頭に来る場合は行を伸ばす", () => {
        assert.equal(formatDocument("あ」", opt(2)), "あ」");
    });

    test("開き括弧が行末に来る場合は行を伸ばす", () => {
        assert.equal(formatDocument("あ「い", opt(2)), "あ\n「い");
    });

    test("幅より長い括弧付きの語は分割しない", () => {
        assert.equal(formatDocument("(averylongword)", opt(5)), "(averylongword)");
    });
});

describe("語の先頭・末尾の括弧", () => {
    test("先頭の閉じ括弧は語から切り離され、行頭に来ない", () => {
        assert.equal(formatDocument("あああああ}helloworld", opt(10)), "ああああ\nあ}\nhelloworld");
        assert.equal(formatDocument("あいうえお)abc", opt(10)), "あいうえ\nお)abc");
    });

    test("関数呼び出し風の main( は語と括弧の間で折り返さず、行末にも来ない", () => {
        assert.equal(formatDocument("あいmain(日本語)", opt(10)), "あい\nmain(日本\n語)");
        assert.equal(formatDocument("foo(日", opt(5)), "foo(日");
        assert.equal(formatDocument("call main(argc) now", opt(10)), "call\nmain(argc)\nnow");
    });

    test("括弧で囲まれた語は途中で折り返さない", () => {
        assert.equal(formatDocument("あい(abc)う", opt(6)), "あい\n(abc)\nう");
    });
});

describe("formatSelection との組み合わせ", () => {
    test("結合後の折り返しにも禁則処理が適用される", () => {
        assert.equal(formatSelection("あいうえ\n」おか", opt(8)), "あいう\nえ」おか");
    });
});
