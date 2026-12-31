import * as vscode from "vscode";
import { formatSelection, formatDocument } from "../../core/index.js";

function getOptions() {
    const lineLength = vscode.workspace.getConfiguration("wraplug").get("lineLength", 70);
    return { lineLength };
}

async function runFormatSelection() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const targets = editor.selections.filter((s) => !s.isEmpty);
    if (targets.length === 0) {
        vscode.window.showInformationMessage("Wraplug: 範囲が選択されていません。");
        return;
    }

    const options = getOptions();
    // 複数選択も含め、1回の edit() にまとめて Undo を1操作にする
    await editor.edit((builder) => {
        for (const selection of targets) {
            const text = editor.document.getText(selection);
            builder.replace(selection, formatSelection(text, options));
        }
    });
}

async function runFormatDocument() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const document = editor.document;
    const text = document.getText();
    const fullRange = new vscode.Range(document.positionAt(0), document.positionAt(text.length));

    await editor.edit((builder) => {
        builder.replace(fullRange, formatDocument(text, getOptions()));
    });
}

function safe(fn) {
    return async () => {
        try {
            await fn();
        } catch (error) {
            vscode.window.showErrorMessage(`Wraplug: ${error.message}`);
        }
    };
}

export function activate(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand("wraplug.formatSelection", safe(runFormatSelection)),
        vscode.commands.registerCommand("wraplug.formatDocument", safe(runFormatDocument)),
    );
}

export function deactivate() {}
