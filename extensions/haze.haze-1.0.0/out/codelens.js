"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HazeCodeLensProvider = void 0;
const vscode = require("vscode");
const languages_1 = require("./languages");
const exceptionParser_1 = require("./exceptionParser");
/** Max lines per document to scan (performance) */
const MAX_DOC_LINES = 50_000;
/** Max CodeLens items per document */
const MAX_CODELENS_ITEMS = 20;
/**
 * CodeLens provider for Python, Node, and .NET exceptions. Shows "💡 Explain with Haze" above matching lines.
 * Only active in supported workspaces when haze.codelens.enabled is true.
 */
class HazeCodeLensProvider {
    context;
    _onDidChangeCodeLenses = new vscode.EventEmitter();
    onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;
    constructor(context) {
        this.context = context;
        // Invalidate cache when workspace changes so we re-detect languages
        context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => {
            (0, languages_1.invalidateLanguageCache)();
            this._onDidChangeCodeLenses.fire();
        }));
    }
    provideCodeLenses(document, token) {
        // Quick size check
        if (document.lineCount > MAX_DOC_LINES)
            return [];
        const config = vscode.workspace.getConfiguration('haze');
        if (!config.get('codelens.enabled', true))
            return [];
        // Async check: must be supported workspace (Python, Node, .NET)
        return this.provideCodeLensesAsync(document, token);
    }
    async provideCodeLensesAsync(document, token) {
        const supported = await (0, languages_1.hasSupportedWorkspace)();
        if (!supported)
            return [];
        const patterns = await (0, languages_1.getExceptionPatternsForWorkspace)();
        if (patterns.length === 0)
            return [];
        const lenses = [];
        const lineCount = Math.min(document.lineCount, MAX_DOC_LINES);
        for (let i = 0; i < lineCount && lenses.length < MAX_CODELENS_ITEMS; i++) {
            if (token.isCancellationRequested)
                return lenses;
            const line = document.lineAt(i);
            const text = line.text;
            const matches = patterns.some((p) => p.test(text));
            if (matches) {
                const stackTrace = (0, exceptionParser_1.extractStackTraceFromDocument)(document, i);
                const range = new vscode.Range(line.range.start, line.range.end);
                lenses.push(new vscode.CodeLens(range, {
                    title: '💡 Explain with Haze',
                    command: 'haze.explain',
                    arguments: [{ __source: 'codelens', text: stackTrace }],
                }));
            }
        }
        return lenses;
    }
}
exports.HazeCodeLensProvider = HazeCodeLensProvider;
//# sourceMappingURL=codelens.js.map