"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const explain_1 = require("./explain");
const codelens_1 = require("./codelens");
const terminalDetection_1 = require("./terminalDetection");
const languages_1 = require("./languages");
function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand('haze.openApiKeySettings', () => {
        vscode.commands.executeCommand('workbench.action.openSettings', 'haze.apiKey');
    }));
    // Register explain command: accepts optional { __source, text } for CodeLens/terminal
    const explainDisposable = vscode.commands.registerCommand('haze.explain', async (arg) => {
        if (arg?.__source && typeof arg?.text === 'string') {
            await (0, explain_1.explainException)(arg.text, arg.__source, context);
            return;
        }
        // Selection / clipboard flow (backwards compatible)
        let text = '';
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const selection = editor.selection;
            text = selection.isEmpty
                ? editor.document.getText()
                : editor.document.getText(selection);
        }
        if (!text || !text.trim()) {
            const clipboard = await vscode.env.clipboard.readText();
            if (clipboard && clipboard.trim()) {
                text = clipboard.trim();
            }
        }
        await (0, explain_1.explainException)(text, 'selection', context);
    });
    context.subscriptions.push(explainDisposable);
    // CodeLens for Python, Node, .NET exceptions (gated by config)
    const codelensProvider = new codelens_1.HazeCodeLensProvider(context);
    context.subscriptions.push(vscode.languages.registerCodeLensProvider([
        { language: 'csharp' },
        { language: 'python' },
        { language: 'javascript' },
        { language: 'typescript' },
        { language: 'javascriptreact' },
        { language: 'typescriptreact' },
        { language: 'powershell' },
        { language: 'java' },
        { language: 'go' },
        { language: 'log' },
        { language: 'plaintext' },
    ], codelensProvider));
    // Terminal exception detection (uses proposed API when available)
    const terminalDetector = new terminalDetection_1.TerminalExceptionDetector(context);
    context.subscriptions.push(terminalDetector);
    // Invalidate language cache when workspace files change
    const watchPatterns = [
        '**/*.csproj',
        '**/package.json',
        '**/pyproject.toml',
        '**/requirements.txt',
        '**/*.ps1',
        '**/pom.xml',
        '**/build.gradle',
        '**/go.mod',
    ];
    for (const pattern of watchPatterns) {
        const watcher = vscode.workspace.createFileSystemWatcher(pattern);
        watcher.onDidCreate(() => (0, languages_1.invalidateLanguageCache)());
        watcher.onDidDelete(() => (0, languages_1.invalidateLanguageCache)());
        context.subscriptions.push(watcher);
    }
    // One-time welcome notification for new installs
    const WELCOME_KEY = 'haze.welcomeShown';
    if (!context.globalState.get(WELCOME_KEY)) {
        context.globalState.update(WELCOME_KEY, true);
        vscode.window.showInformationMessage('Haze is ready! Hover over exceptions or click 💡 CodeLens links to explain stack traces instantly.');
    }
}
function deactivate() { }
//# sourceMappingURL=extension.js.map