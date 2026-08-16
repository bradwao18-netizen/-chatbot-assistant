"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CondorTextEditorProvider = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
class CondorTextEditorProvider {
    context;
    constructor(context) {
        this.context = context;
    }
    lastCursorPos = { nodeText: '', offset: 0 };
    async resolveCustomTextEditor(document, webviewPanel, token) {
        const webview = webviewPanel.webview;
        webview.options = {
            enableScripts: true,
        };
        // Get HTMl setup for the webview
        webview.html = this.getHtmlForWebview(webview);
        // Initial update of the webview with document content
        this.updateWebview(webview, document);
        // Listen to document changes and update the webview accordingly
        const documentChangeSubscription = vscode.workspace.onDidChangeTextDocument(e => {
            if (e.document.uri.toString() === document.uri.toString()) {
                this.updateWebview(webview, e.document);
            }
        });
        // Handle messages from the webview
        webview.onDidReceiveMessage(message => {
            switch (message.type) {
                case 'edit':
                    this.updateDocument(message.text, document);
                    return;
                case 'cursorUpdate':
                    this.lastCursorPos = { nodeText: message.nodeText, offset: message.offset };
                    return;
                case 'saveHtmlContent':
                    this.saveHtlmContent(message.content, document);
                    return;
            }
        });
        // Dispose the subscription when the webview is closed
        webviewPanel.onDidDispose(() => {
            documentChangeSubscription.dispose();
        });
    }
    // Load the html, css, and js files for the webview
    getHtmlForWebview(webview) {
        const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'main.js'));
        const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'style.css'));
        const htmlPath = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'editor.html'));
        let htmlContent = fs.readFileSync(htmlPath.fsPath, 'utf8');
        // Replace any resource URLs with the proper webview URIs
        htmlContent = htmlContent.replace(/\${scriptUri}/g, scriptUri.toString());
        htmlContent = htmlContent.replace(/\${styleUri}/g, styleUri.toString());
        return htmlContent;
    }
    // Updates the webview with the content of the document
    updateWebview(webview, document) {
        const content = document.getText();
        webview.postMessage({
            type: 'setContent',
            text: content,
            nodeText: this.lastCursorPos.nodeText,
            offset: this.lastCursorPos.offset
        });
        document.save().then((success) => {
            if (success) {
                console.log("Doc saved successfully.");
            }
            else {
                console.log("Save failed.");
            }
        });
    }
    // Updates the VSCode document when edits happen in the webview
    updateDocument(text, document) {
        const editor = vscode.window.activeTextEditor;
        if (document) {
            // const document = editor.document;
            const edit = new vscode.WorkspaceEdit();
            const fullRange = new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length));
            edit.replace(document.uri, fullRange, text);
            vscode.workspace.applyEdit(edit).then(success => {
                if (success) {
                    console.log("Edit applied successfully.");
                }
                else {
                    console.log("Edit failed.");
                }
            });
        }
        else {
            console.log("No active editor found.");
        }
    }
    saveHtlmContent(content, document) {
        if (document) {
            const edit = new vscode.WorkspaceEdit();
            const fullRange = new vscode.Range(0, 0, document.lineCount, 0);
            edit.replace(document.uri, fullRange, content);
            vscode.workspace.applyEdit(edit).then(success => {
                if (success) {
                    console.log("HTML edit applied successfully.");
                }
                else {
                    console.log("HTML edit failed.");
                }
            });
        }
    }
}
exports.CondorTextEditorProvider = CondorTextEditorProvider;
//# sourceMappingURL=editor.js.map