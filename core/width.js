// 文字の表示幅を計算する(近似)。
// 判定基準: East Asian Width の W / F を幅2、結合文字などを幅0、それ以外を幅1とする。
// East Asian Width の Ambiguous(○ ★ … ― ① など)は、日本語環境での表示に合わせて幅2とする。
// Ambiguous の範囲はブロック単位の近似であり、厳密な一覧ではない。

const ZERO_WIDTH_RANGES = [
    [0x0300, 0x036f], // 結合文字(ダイアクリティカルマーク)
    [0x200b, 0x200f], // ZWSP, ZWNJ, ZWJ, LRM, RLM
    [0x2060, 0x2060], // WORD JOINER
    [0x3099, 0x309a], // 結合用濁点・半濁点
    [0xfe00, 0xfe0f], // 異体字セレクタ
    [0xfe20, 0xfe2f], // 結合半記号
    [0xfeff, 0xfeff], // BOM / ZWNBSP
    [0xe0100, 0xe01ef], // 異体字セレクタ補助
];

const WIDE_RANGES = [
    [0x1100, 0x115f], // ハングル字母
    [0x2329, 0x232a],
    [0x2e80, 0x303e], // CJK部首、句読点、全角スペースなど
    [0x3041, 0x33ff], // ひらがな、カタカナ、CJK記号
    [0x3400, 0x4dbf], // CJK統合漢字拡張A
    [0x4e00, 0xa4cf], // CJK統合漢字ほか
    [0xa960, 0xa97f],
    [0xac00, 0xd7a3], // ハングル音節
    [0xf900, 0xfaff], // CJK互換漢字
    [0xfe10, 0xfe19],
    [0xfe30, 0xfe6f], // CJK互換形、小字形
    [0xff00, 0xff60], // 全角英数・記号
    [0xffe0, 0xffe6], // 全角記号
    [0x1f300, 0x1f64f], // 絵文字
    [0x1f900, 0x1f9ff], // 絵文字
    [0x20000, 0x3fffd], // CJK統合漢字拡張B以降
];

// Ambiguous のうち、日本語環境で全角表示される文字(幅2として扱う)
const AMBIGUOUS_WIDE_RANGES = [
    [0x00a7, 0x00a8], // § ¨
    [0x00b0, 0x00b1], // ° ±
    [0x00b4, 0x00b4], // ´
    [0x00b6, 0x00b6], // ¶
    [0x00d7, 0x00d7], // ×
    [0x00f7, 0x00f7], // ÷
    [0x0391, 0x03a9], // ギリシャ大文字
    [0x03b1, 0x03c9], // ギリシャ小文字
    [0x0401, 0x0401], // キリル文字
    [0x0410, 0x044f],
    [0x0451, 0x0451],
    [0x2010, 0x2027], // 一般句読点(‐ ― ‘ ’ “ ” † ‥ … など)
    [0x2030, 0x203e], // ‰ ′ ″ ※ など
    [0x2103, 0x2103], // ℃
    [0x2109, 0x2109], // ℉
    [0x2116, 0x2116], // №
    [0x2121, 0x2122], // ℡ ™
    [0x2126, 0x2126], // Ω
    [0x212b, 0x212b], // Å
    [0x2160, 0x216b], // ローマ数字
    [0x2170, 0x2179],
    [0x2190, 0x21ff], // 矢印
    [0x2200, 0x22ff], // 数学記号
    [0x2460, 0x24ff], // 丸数字など
    [0x2500, 0x257f], // 罫線
    [0x2580, 0x259f], // ブロック要素
    [0x25a0, 0x25ff], // 幾何学図形(■ □ ○ ● ◎ など)
    [0x2600, 0x266f], // その他の記号(★ ☆ ♂ ♀ ♪ など)
];

function inRanges(codePoint, ranges) {
    for (const [start, end] of ranges) {
        if (codePoint >= start && codePoint <= end) return true;
    }
    return false;
}

/**
 * 1つのコードポイントの表示幅を返す。
 * @param {number} codePoint
 * @returns {0 | 1 | 2}
 */
export function charWidth(codePoint) {
    if (codePoint === 0x09) return 2; // タブ: 暫定で幅2
    if (codePoint < 0x20 || (codePoint >= 0x7f && codePoint < 0xa0)) return 0; // 制御文字
    if (inRanges(codePoint, ZERO_WIDTH_RANGES)) return 0;
    if (inRanges(codePoint, WIDE_RANGES)) return 2;
    if (inRanges(codePoint, AMBIGUOUS_WIDE_RANGES)) return 2;
    return 1;
}

/**
 * 文字列の表示幅を返す。
 * @param {string} text
 * @returns {number}
 */
export function stringWidth(text) {
    let width = 0;
    for (const ch of text) {
        width += charWidth(ch.codePointAt(0));
    }
    return width;
}
