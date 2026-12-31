import { charWidth } from "./width.js";

// 禁則文字の定義。分類は Wikipedia「禁則処理」(JIS X 4051 に基づく)に従う。
// 全角・半角の両方の形を含める(例: ）と ))。

// 句読点(行頭禁則かつ、行頭に来る場合は前の行にぶら下げる)
const HANGING_PUNCTUATION = `、，,。．.`;

// 終わり括弧類
const CLOSING_BRACKETS = `)]}〕〉》」』】〙〗〟’”⦆»）］｝`;

// 行頭禁則和字(小書き仮名、長音、踊り字など)。ㇰ〜ㇿ(U+31F0〜U+31FF)は範囲で判定する
const SMALL_KANA = `ゝゞーァィゥェォッャュョヮヵヶぁぃぅぇぉっゃゅょゎゕゖ々〻`;

// ハイフン類
const HYPHENS = `‐゠–〜~～`;

// 区切り約物
const DELIMITERS = `?!‼⁇⁈⁉？！`;

// 中点類
const MIDDLE_DOTS = `・:;/：；／`;

// 始め括弧類(行末禁則)
const OPENING_BRACKETS = `([{〔〈《「『【〘〖〝‘“⦅«（［｛`;

const toSet = (...strings) => new Set(strings.flatMap((s) => [...s]));

const HANGING = toSet(HANGING_PUNCTUATION);
const CLOSING = toSet(CLOSING_BRACKETS);
const LINE_HEAD_PROHIBITED = toSet(
    HANGING_PUNCTUATION,
    CLOSING_BRACKETS,
    SMALL_KANA,
    HYPHENS,
    DELIMITERS,
    MIDDLE_DOTS,
);
const LINE_END_PROHIBITED = toSet(OPENING_BRACKETS);

/** 行頭に配置できない文字か */
export function isLineHeadProhibited(ch) {
    if (LINE_HEAD_PROHIBITED.has(ch)) return true;
    const cp = ch.codePointAt(0);
    return cp >= 0x31f0 && cp <= 0x31ff; // 小書きカタカナ(アイヌ語用拡張)
}

/** 行末に配置できない文字か */
export function isLineEndProhibited(ch) {
    return LINE_END_PROHIBITED.has(ch);
}

/** 終わり括弧類か */
export function isClosingBracket(ch) {
    return CLOSING.has(ch);
}

/** 始め括弧類か */
export function isOpeningBracket(ch) {
    return LINE_END_PROHIBITED.has(ch);
}

/** 行頭に来た場合に前の行へぶら下げる句読点か */
export function isHangingPunctuation(ch) {
    return HANGING.has(ch);
}

/** 文字列の先頭の文字(コードポイント単位) */
export function firstChar(text) {
    return [...text][0] ?? "";
}

/** 文字列の末尾の文字。末尾の幅0の文字(結合文字など)は除いて判定する */
export function lastChar(text) {
    const chars = [...text];
    for (let i = chars.length - 1; i >= 0; i--) {
        if (charWidth(chars[i].codePointAt(0)) > 0) return chars[i];
    }
    return chars[chars.length - 1] ?? "";
}
