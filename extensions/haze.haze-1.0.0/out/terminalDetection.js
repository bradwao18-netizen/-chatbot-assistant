"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TerminalExceptionDetector = void 0;
const vscode = require("vscode");
const languages_1 = require("./languages");
/** Max lines to buffer from terminal output */
const BUFFER_MAX_LINES = 200;
/** Debounce delay (ms) after last matching write before treating as complete */
const DEBOUNCE_MS = 500;
/** Min time between notifications for same exception (ms) */
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
/** Stack frame patterns for .NET, Python, Node, PowerShell, Java, Go */
const STACK_FRAME_PATTERNS = [
    /at\s+.+\s+in\s+.+:line\s+\d+/, // .NET
    /File\s+".*\.py",\s*line\s+\d+/, // Python
    /at\s+.+\(.+\.(js|ts|jsx|tsx):\d+/, // Node
    /At\s+.*\.ps1:\d+\s+char:\d+/, // PowerShell
    /At\s+line:\d+\s+char:\d+/, // PowerShell (inline)
    /at\s+\S+\(.+\.java:\d+\)/, // Java
    /.+\.go:\d+/, // Go
];
/** Check if terminal output API is available (proposed API or future stable) */
function hasTerminalWriteApi() {
    return typeof vscode.window.onDidWriteTerminalData === 'function';
}
class TerminalExceptionDetector {
    context;
    subscriptions = new Map();
    lastNotificationFingerprint = null;
    lastNotificationTime = 0;
    patterns = [];
    globalListener;
    constructor(context) {
        this.context = context;
        if (!hasTerminalWriteApi()) {
            // Terminal output API is proposed; not available in published extensions yet.
            return;
        }
        this.setupGlobalListener();
        context.subscriptions.push(vscode.window.onDidOpenTerminal(() => this.setupGlobalListener()), vscode.window.onDidCloseTerminal((t) => this.detachFromTerminal(t)));
    }
    setupGlobalListener() {
        const onDidWrite = vscode.window.onDidWriteTerminalData;
        if (!onDidWrite)
            return;
        this.globalListener?.dispose();
        this.globalListener = onDidWrite((e) => {
            const terminal = e.terminal;
            const id = terminal._id ?? terminal.name;
            let sub = this.subscriptions.get(String(id));
            if (!sub) {
                sub = {
                    terminal,
                    buffer: [],
                    listener: { dispose: () => { } },
                };
                this.subscriptions.set(String(id), sub);
            }
            this.handleTerminalWrite(String(id), e.data, sub.buffer, sub);
        });
        this.context.subscriptions.push(this.globalListener);
    }
    detachFromTerminal(terminal) {
        const id = terminal._id ?? terminal.name;
        const sub = this.subscriptions.get(String(id));
        if (sub) {
            if (sub.debounceTimer)
                clearTimeout(sub.debounceTimer);
            this.subscriptions.delete(String(id));
        }
    }
    async handleTerminalWrite(terminalId, data, buffer, subscription) {
        const supported = await (0, languages_1.hasSupportedWorkspace)();
        if (!supported)
            return;
        if (this.patterns.length === 0) {
            this.patterns = await (0, languages_1.getExceptionPatternsForWorkspace)();
        }
        if (this.patterns.length === 0)
            return;
        // Append to buffer (split by newlines)
        const lines = data.split(/\r?\n/);
        buffer.push(...lines);
        while (buffer.length > BUFFER_MAX_LINES)
            buffer.shift();
        const text = buffer.join('\n');
        const hasMatch = this.patterns.some((p) => p.test(text)) || STACK_FRAME_PATTERNS.some((p) => p.test(text));
        if (!hasMatch)
            return;
        // Debounce: wait for output to settle
        if (subscription.debounceTimer)
            clearTimeout(subscription.debounceTimer);
        subscription.debounceTimer = setTimeout(() => {
            subscription.debounceTimer = undefined;
            this.checkAndNotify(buffer);
        }, DEBOUNCE_MS);
    }
    checkAndNotify(buffer) {
        const text = buffer.join('\n');
        const trace = this.extractStackTrace(text);
        if (!trace || trace.length < 10)
            return;
        const fingerprint = this.getFingerprint(trace);
        const now = Date.now();
        if (fingerprint === this.lastNotificationFingerprint && now - this.lastNotificationTime < DUPLICATE_WINDOW_MS) {
            return;
        }
        this.lastNotificationFingerprint = fingerprint;
        this.lastNotificationTime = now;
        vscode.window
            .showInformationMessage('Exception detected — Explain with Haze?', 'Explain', 'Dismiss')
            .then((choice) => {
            if (choice === 'Explain') {
                vscode.commands.executeCommand('haze.explain', {
                    __source: 'terminal',
                    text: trace,
                });
            }
        });
    }
    extractStackTrace(text) {
        const lines = text.split(/\r?\n/);
        let start = -1;
        const exceptionPatterns = [
            /(Unhandled\s+exception|System\.\w+Exception)/i,
            /Traceback\s*\(most recent call last\)/,
            /File\s+".*\.py",\s*line\s+\d+/,
            /\w+Error:/,
            /\w+Exception:/,
            /At\s+.*\.ps1:\d+\s+char:/,
            /\+\s*CategoryInfo\s*:/,
            /Exception calling\s+"/,
            /Exception in thread|java\.lang\.|Caused by:/,
            /panic:|goroutine\s+\d+\[/,
        ];
        for (let i = 0; i < lines.length; i++) {
            if (exceptionPatterns.some((p) => p.test(lines[i]))) {
                start = i;
                break;
            }
        }
        if (start === -1) {
            const stackIdx = lines.findIndex((l) => STACK_FRAME_PATTERNS.some((p) => p.test(l)));
            if (stackIdx >= 0)
                start = Math.max(0, stackIdx - 3);
        }
        if (start === -1)
            return '';
        const end = Math.min(start + 100, lines.length);
        return lines.slice(start, end).join('\n').trim();
    }
    getFingerprint(trace) {
        const normalized = trace.replace(/\s+/g, ' ').slice(0, 500);
        return normalized;
    }
    dispose() {
        this.globalListener?.dispose();
        this.globalListener = undefined;
        for (const sub of this.subscriptions.values()) {
            if (sub.debounceTimer)
                clearTimeout(sub.debounceTimer);
        }
        this.subscriptions.clear();
    }
}
exports.TerminalExceptionDetector = TerminalExceptionDetector;
//# sourceMappingURL=terminalDetection.js.map