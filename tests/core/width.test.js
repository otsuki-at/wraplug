import { test } from "node:test";
import assert from "node:assert/strict";
import { stringWidth } from "../../core/width.js";

test("半角文字は幅1", () => {
    assert.equal(stringWidth("abc123!"), 7);
});

test("全角文字は幅2", () => {
    assert.equal(stringWidth("日本語"), 6);
    assert.equal(stringWidth("ひらがなカタカナ"), 16);
    assert.equal(stringWidth("、。「」"), 8);
    assert.equal(stringWidth("ＡＢ"), 4);
    assert.equal(stringWidth("\u3000"), 2);
});

test("半角・全角が混在した文字列", () => {
    assert.equal(stringWidth("Wraplugは"), 9);
});

test("結合文字・異体字セレクタは幅0", () => {
    assert.equal(stringWidth("e\u0301"), 1);
    assert.equal(stringWidth("葛\u{E0101}"), 2);
    assert.equal(stringWidth("か\u3099"), 2);
});

test("半角カナは幅1", () => {
    assert.equal(stringWidth("ｱｲｳ"), 3);
});

test("Ambiguous の記号は幅2(日本語環境の表示に合わせる)", () => {
    assert.equal(stringWidth("○★…―①※"), 12);
    assert.equal(stringWidth("×÷°"), 6);
});

test("タブは暫定で幅2", () => {
    assert.equal(stringWidth("\t"), 2);
});
