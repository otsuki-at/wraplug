import { charWidth, stringWidth } from "./width.js";
import {
    firstChar,
    lastChar,
    isLineHeadProhibited,
    isLineEndProhibited,
    isHangingPunctuation,
    isClosingBracket,
} from "./kinsoku.js";

const DEFAULT_LINE_LENGTH = 40;

// 空白とみなす文字: 半角スペース、タブ、全角スペース
const TRAILING_SPACE = /[ \t\u3000]+$/;
const LEADING_SPACE = /^[ \t\u3000]*/;
const isSpace = (ch) => ch === " " || ch === "\t" || ch === "\u3000";

function isBlank(line) {
    for (const ch of line) {
        if (!isSpace(ch)) return false;
    }
    return true;
}

export function resolveLineLength(options = {}) {
    const lineLength = options.lineLength ?? DEFAULT_LINE_LENGTH;
    if (!Number.isInteger(lineLength) || lineLength < 1) {
        throw new RangeError(`lineLength は1以上の整数で指定してください: ${lineLength}`);
    }
    return lineLength;
}

/** 改行コード(CRLF / CR / LF)を LF に統一し、行の配列にする */
function splitLines(text) {
    return text.replace(/\r\n?/g, "\n").split("\n");
}

/**
 * 折り返し可能な単位(トークン)に分割する。
 *  - space: 連続する空白
 *  - word : 全角でない文字の連続(英単語など)。途中では折り返さない
 *  - wide : 全角文字1文字。文字ごとに折り返し可能
 * 幅0の文字(結合文字・異体字セレクタなど)は直前のトークンに含める。
 */
function tokenize(text) {
    const tokens = [];
    for (const ch of text) {
        const width = charWidth(ch.codePointAt(0));
        const last = tokens[tokens.length - 1];

        if (isSpace(ch)) {
            const w = stringWidth(ch);
            if (last && last.type === "space") {
                last.text += ch;
                last.width += w;
            } else {
                tokens.push({ type: "space", text: ch, width: w });
            }
        } else if (width === 0 && last && last.type !== "space") {
            last.text += ch;
        } else if (width === 2) {
            tokens.push({ type: "wide", text: ch, width });
        } else if (last && last.type === "word") {
            last.text += ch;
            last.width += width;
        } else {
            tokens.push({ type: "word", text: ch, width });
        }
    }
    return tokens;
}

/**
 * 英単語など(word)の先頭にある終わり括弧を、別のトークンに切り離す。
 * 例: `}helloworld` → `}` と `helloworld`。
 * 終わり括弧は直前の文字に付くものなので、後ろの語から離して前の行に残せるようにする。
 *
 * 末尾の始め括弧は切り離さない。`main(` のような関数呼び出し風の表記で、
 * 語と括弧の間で折り返さないため。行末に括弧が来る場合は `main(` ごと次の行に送る。
 */
function splitBracketEdges(token) {
    if (token.type !== "word") return [token];
    const chars = [...token.text];
    let head = 0;
    while (head < chars.length && isClosingBracket(chars[head])) head++;
    if (head === 0) return [token];

    const make = (parts) => {
        const text = parts.join("");
        return { type: "word", text, width: stringWidth(text) };
    };
    return [
        ...chars.slice(0, head).map((c) => make([c])),
        ...(head < chars.length ? [make(chars.slice(head))] : []),
    ];
}

/**
 * トークン列を、折り返しの判定に使う項目に変換する。
 * 空白は、直前の空白トークンを次の項目の gap として保持する(行頭・行末では出力しない)。
 */
function toItems(tokens) {
    const items = [];
    let gap = null;
    for (const token of tokens.flatMap(splitBracketEdges)) {
        if (token.type === "space") {
            gap = token;
            continue;
        }
        items.push({
            text: token.text,
            width: token.width,
            gapText: gap ? gap.text : "",
            gapWidth: gap ? gap.width : 0,
            noLineHead: isLineHeadProhibited(firstChar(token.text)),
            noLineEnd: isLineEndProhibited(lastChar(token.text)),
            hanging: [...token.text].every(isHangingPunctuation),
        });
        gap = null;
    }
    return items;
}

/**
 * 1行(改行を含まない文字列)を指定幅で折り返し、行の配列を返す。
 *  - 行頭の空白は残す(最初の行のみ。折り返し後の行には引き継がない)
 *  - 行末の空白は削除する
 *  - 折り返し位置の空白は削除する
 *  - 幅を超える英単語は分割せず、はみ出したまま1行に置く
 *  - 禁則処理:
 *      行頭禁則の句読点は前の行にぶら下げる(指定幅を超えてもよい)。
 *      それ以外の行頭禁則文字・行末禁則文字は、折り返し位置を前にずらして追い出す。
 *      追い出しても禁則を避けられない場合(行に1項目しか残らない場合)は、
 *      折り返し位置を後ろにずらして行を伸ばし、指定幅を超えても禁則を守る。
 */
export function wrapLine(line, lineLength) {
    const text = line.replace(TRAILING_SPACE, "");
    if (text === "") return [""];

    const indent = text.match(LEADING_SPACE)[0];
    const indentWidth = stringWidth(indent);
    const items = toItems(tokenize(text.slice(indent.length)));
    const n = items.length;

    const lines = [];
    let start = 0;
    while (start < n) {
        // 1. 幅に収まる範囲で貪欲に詰める(各行に最低1項目は置く)
        let width = (start === 0 ? indentWidth : 0) + items[start].width;
        let end = start + 1;
        while (end < n) {
            const next = width + items[end].gapWidth + items[end].width;
            if (next > lineLength) break;
            width = next;
            end++;
        }

        if (end < n) {
            // 2. ぶら下げ: 行頭に来る句読点は前の行に入れる
            while (end < n && items[end].hanging) end++;

            // 3. 追い出し: 行頭禁則・行末禁則に当たる間、折り返し位置を前にずらす
            while (end < n && end > start + 1 && (items[end].noLineHead || items[end - 1].noLineEnd)) {
                end--;
            }

            // 4. 追い出しで解決できなかった場合は、指定幅を超えても禁則を優先して行を伸ばす
            while (end < n && (items[end].noLineHead || items[end - 1].noLineEnd)) end++;
        }

        let result = start === 0 ? indent : "";
        for (let i = start; i < end; i++) {
            result += (i === start ? "" : items[i].gapText) + items[i].text;
        }
        lines.push(result);
        start = end;
    }
    return lines;
}

/**
 * 選択範囲用: 空行で区切られた段落ごとに、改行を結合してから折り返す。
 * 結合時は、段落の最初の行の行頭空白のみ残し、2行目以降の行頭空白と各行の行末空白は削除する。
 * それ以外の文字(空白)の挿入・削除は行わない。
 */
export function formatSelection(text, options = {}) {
    const lineLength = resolveLineLength(options);
    const out = [];
    let paragraph = [];

    const flush = () => {
        if (paragraph.length === 0) return;
        const joined = paragraph
            .map((l, i) => {
                const trimmed = l.replace(TRAILING_SPACE, "");
                return i === 0 ? trimmed : trimmed.replace(LEADING_SPACE, "");
            })
            .join("");
        out.push(...wrapLine(joined, lineLength));
        paragraph = [];
    };

    for (const line of splitLines(text)) {
        if (isBlank(line)) {
            flush();
            out.push("");
        } else {
            paragraph.push(line);
        }
    }
    flush();

    return out.join("\n");
}

/**
 * ファイル全体用: 既存の改行を維持し、各行を独立して折り返す。
 */
export function formatDocument(text, options = {}) {
    const lineLength = resolveLineLength(options);
    return splitLines(text)
        .flatMap((line) => wrapLine(line, lineLength))
        .join("\n");
}
