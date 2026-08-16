"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatExceptionForPrompt = formatExceptionForPrompt;
exports.extractStackTraceFromDocument = extractStackTraceFromDocument;
const vscode = require("vscode");
const languages_1 = require("./languages");
/** Max document size (lines) to avoid parsing huge logs */
const MAX_DOC_LINES = 50_000;
/** .NET stack frame: at Method() in Path:line N */
const DOTNET_STACK_FRAME = /at\s+(.+?)\s+in\s+(.+?):line\s+(\d+)/;
/** .NET stack frame without file: at Method() */
const DOTNET_STACK_FRAME_NO_FILE = /at\s+(.+)/;
/** System.XXXException or generic exception type */
const EXCEPTION_TYPE = /(System\.\w+Exception|\w+Exception)/;
/** Python: File "path", line N */
const PYTHON_STACK_FRAME = /File\s+"([^"]+)",\s*line\s+(\d+)/;
/** Python: ValueError: message or Exception: message */
const PYTHON_EXCEPTION_TYPE = /(\w+Error|\w+Exception):\s*(.*)/;
/** Node: at function (path:line:col) or at path:line:col */
const NODE_STACK_FRAME = /at\s+(?:\S+\s+\()?(.+?):(\d+)(?::(\d+))?\)?/;
/** Node: TypeError: message */
const NODE_EXCEPTION_TYPE = /(\w+Error):\s*(.*)/;
/** PowerShell: At path.ps1:line char:col or At line:N char:M */
const POWERSHELL_AT_FILE = /At\s+(.+?\.ps1):(\d+)\s+char:\d+/;
/** PowerShell: Command : message or Exception calling "X" with "N" argument(s): "message" */
const POWERSHELL_ERROR_LINE = /^(.+?)\s*:\s*(.+)$/;
/** Java: at pkg.Class.method(File.java:line) */
const JAVA_STACK_FRAME = /at\s+\S+\.\S+\(([^)]+\.java):(\d+)\)/;
/** Java: java.lang.ExceptionType or Exception in thread */
const JAVA_EXCEPTION_TYPE = /(java\.lang\.\w+(?:Exception|Error))(?::\s*(.*))?/;
/**
 * Parse a .NET stack trace into structured fields.
 */
function parseDotNetException(text) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const result = { fullText: text };
    // First line often: "System.NullReferenceException: Object reference not set..."
    const firstLine = lines[0] || '';
    const typeMatch = firstLine.match(EXCEPTION_TYPE);
    if (typeMatch) {
        result.exceptionType = typeMatch[1];
        const colonIdx = firstLine.indexOf(':');
        if (colonIdx !== -1) {
            result.exceptionMessage = firstLine.slice(colonIdx + 1).trim();
        }
    }
    // Find first stack frame with file:line
    for (const line of lines) {
        const match = line.match(DOTNET_STACK_FRAME);
        if (match) {
            result.topStackFrame = line.trim();
            result.file = match[2];
            result.line = parseInt(match[3], 10);
            break;
        }
        // Fallback: frame without file
        const noFileMatch = line.match(DOTNET_STACK_FRAME_NO_FILE);
        if (noFileMatch && !result.topStackFrame) {
            result.topStackFrame = line.trim();
        }
    }
    return result;
}
/**
 * Parse a Python traceback into structured fields.
 */
function parsePythonException(text) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const result = { fullText: text };
    for (const line of lines) {
        const typeMatch = line.match(PYTHON_EXCEPTION_TYPE);
        if (typeMatch) {
            result.exceptionType = typeMatch[1];
            result.exceptionMessage = typeMatch[2]?.trim();
            break;
        }
    }
    for (const line of lines) {
        const match = line.match(PYTHON_STACK_FRAME);
        if (match) {
            result.topStackFrame = line.trim();
            result.file = match[1];
            result.line = parseInt(match[2], 10);
            break;
        }
    }
    return result;
}
/**
 * Parse a Node.js/JavaScript stack trace into structured fields.
 */
function parseNodeException(text) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const result = { fullText: text };
    const firstLine = lines[0] || '';
    const typeMatch = firstLine.match(NODE_EXCEPTION_TYPE);
    if (typeMatch) {
        result.exceptionType = typeMatch[1];
        result.exceptionMessage = typeMatch[2]?.trim();
    }
    for (const line of lines) {
        const match = line.match(NODE_STACK_FRAME);
        if (match) {
            const path = match[1];
            if (path && (path.includes('.js') || path.includes('.ts') || path.includes('.jsx') || path.includes('.tsx') || path.includes(':'))) {
                result.topStackFrame = line.trim();
                result.file = path;
                result.line = parseInt(match[2], 10);
                break;
            }
        }
    }
    return result;
}
/**
 * Parse a PowerShell error into structured fields.
 */
function parsePowerShellException(text) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const result = { fullText: text };
    const firstLine = lines[0] || '';
    const errorMatch = firstLine.match(POWERSHELL_ERROR_LINE);
    if (errorMatch) {
        result.exceptionType = errorMatch[1].trim();
        result.exceptionMessage = errorMatch[2].trim();
    }
    if (/Exception calling\s+"/.test(firstLine)) {
        result.exceptionType = 'PowerShell Exception';
        result.exceptionMessage = firstLine;
    }
    for (const line of lines) {
        const match = line.match(POWERSHELL_AT_FILE);
        if (match) {
            result.topStackFrame = line.trim();
            result.file = match[1];
            result.line = parseInt(match[2], 10);
            break;
        }
        const lineMatch = line.match(/At\s+line:(\d+)\s+char:\d+/);
        if (lineMatch && !result.topStackFrame) {
            result.topStackFrame = line.trim();
            result.line = parseInt(lineMatch[1], 10);
        }
    }
    return result;
}
/**
 * Parse a Java stack trace into structured fields.
 */
function parseJavaException(text) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const result = { fullText: text };
    for (const line of lines) {
        const typeMatch = line.match(JAVA_EXCEPTION_TYPE);
        if (typeMatch) {
            result.exceptionType = typeMatch[1];
            if (typeMatch[2])
                result.exceptionMessage = typeMatch[2].trim();
            break;
        }
    }
    for (const line of lines) {
        const match = line.match(JAVA_STACK_FRAME);
        if (match) {
            result.topStackFrame = line.trim();
            result.file = match[1];
            result.line = parseInt(match[2], 10);
            break;
        }
    }
    return result;
}
/**
 * Parse a Go panic/error into structured fields.
 */
function parseGoException(text) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const result = { fullText: text };
    const panicMatch = text.match(/panic:\s*(.+?)(?:\s+goroutine|\s*$)/s);
    if (panicMatch) {
        result.exceptionType = 'panic';
        result.exceptionMessage = panicMatch[1].trim();
    }
    for (const line of lines) {
        const match = line.match(/^\s*(.+\.go):(\d+)/);
        if (match) {
            result.topStackFrame = line.trim();
            result.file = match[1].trim();
            result.line = parseInt(match[2], 10);
            break;
        }
    }
    return result;
}
/**
 * Detect project type from workspace (ASP.NET Core, Console, etc.).
 */
async function detectDotNetProjectType() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length)
        return '';
    const patterns = [
        { pattern: '**/Startup.cs', type: 'ASP.NET Core' },
        { pattern: '**/Controllers/**/*.cs', type: 'ASP.NET Core' },
        { pattern: '**/Program.cs', type: 'Console' },
    ];
    for (const { pattern, type } of patterns) {
        const files = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], pattern), null, 1);
        if (files.length > 0)
            return type;
    }
    return 'Console'; // default
}
/**
 * Extract TargetFramework from .csproj files.
 */
async function getDotNetTargetFramework() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length)
        return '';
    const files = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], '**/*.csproj'), null, 5);
    for (const uri of files) {
        try {
            const bytes = await vscode.workspace.fs.readFile(uri);
            const content = new TextDecoder().decode(bytes);
            const tfMatch = content.match(/<TargetFramework>(.*?)<\/TargetFramework>/s);
            if (tfMatch)
                return tfMatch[1].trim();
            const tfsMatch = content.match(/<TargetFrameworks>(.*?)<\/TargetFrameworks>/s);
            if (tfsMatch)
                return tfsMatch[1].trim().split(';')[0].trim();
        }
        catch {
            // ignore read errors
        }
    }
    return '';
}
/** Detect Python framework from workspace (Django, Flask, FastAPI). */
async function detectPythonFramework() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length)
        return '';
    const managePy = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], '**/manage.py'), null, 1);
    if (managePy.length > 0)
        return 'Django';
    const depFiles = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], '**/{requirements.txt,pyproject.toml}'), null, 5);
    for (const uri of depFiles) {
        try {
            const bytes = await vscode.workspace.fs.readFile(uri);
            const content = new TextDecoder().decode(bytes).toLowerCase();
            if (content.includes('fastapi'))
                return 'FastAPI';
            if (content.includes('flask'))
                return 'Flask';
            if (content.includes('django'))
                return 'Django';
        }
        catch {
            // ignore
        }
    }
    return 'Python';
}
/** Detect Node framework from package.json dependencies. */
async function detectNodeFramework() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length)
        return '';
    const files = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], '**/package.json'), null, 3);
    for (const uri of files) {
        try {
            const bytes = await vscode.workspace.fs.readFile(uri);
            const content = new TextDecoder().decode(bytes);
            const json = JSON.parse(content);
            const deps = { ...json.dependencies, ...json.devDependencies };
            if (deps?.react || deps?.['react-dom'])
                return 'React';
            if (deps?.express)
                return 'Express';
            if (deps?.next)
                return 'Next.js';
            if (deps?.vue)
                return 'Vue';
        }
        catch {
            // ignore
        }
    }
    return 'Node.js';
}
/** Detect Java framework from pom.xml or build.gradle. */
async function detectJavaFramework() {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length)
        return '';
    const files = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], '**/{pom.xml,build.gradle,build.gradle.kts}'), null, 5);
    for (const uri of files) {
        try {
            const bytes = await vscode.workspace.fs.readFile(uri);
            const content = new TextDecoder().decode(bytes).toLowerCase();
            if (content.includes('spring-boot') || content.includes('springframework'))
                return 'Spring Boot';
            if (content.includes('android'))
                return 'Android';
        }
        catch {
            // ignore
        }
    }
    return 'Java';
}
/** Infer exception language from text content. */
function inferExceptionLanguage(text) {
    if (/panic:|goroutine\s+\d+|\.go:\d+/.test(text))
        return 'go';
    if (/Exception in thread|java\.lang\.\w+|at\s+\S+\(.+\.java:\d+\)/.test(text))
        return 'java';
    if (/At\s+.*\.ps1:\d+\s+char|\+\s*CategoryInfo\s*:|Exception calling\s+"/.test(text))
        return 'powershell';
    if (/Traceback\s*\(|File\s+".*\.py",\s*line/.test(text))
        return 'python';
    if (/System\.\w+Exception|Unhandled\s+exception|at\s+.+\s+in\s+.+:line\s+\d+/.test(text))
        return 'dotnet';
    if (/TypeError|ReferenceError|SyntaxError|at\s+.+\(.+\.(js|ts|jsx|tsx):\d+/.test(text))
        return 'node';
    return null;
}
/**
 * Format exception text for the AI API. In supported workspaces, builds structured sections.
 * In unsupported workspace or on parse failure, returns raw text.
 */
async function formatExceptionForPrompt(text) {
    const langs = await (0, languages_1.getDetectedLanguages)();
    const inferred = inferExceptionLanguage(text) ?? (langs[0] ?? null);
    if (!inferred)
        return text;
    try {
        let parsed;
        const result = [];
        if (inferred === 'dotnet') {
            parsed = parseDotNetException(text);
            const [projectType, targetFramework] = await Promise.all([
                detectDotNetProjectType(),
                getDotNetTargetFramework(),
            ]);
            if (projectType)
                result.push('## Project type\n' + projectType);
            if (targetFramework)
                result.push('## .NET target framework\n' + targetFramework);
        }
        else if (inferred === 'python') {
            parsed = parsePythonException(text);
            const framework = await detectPythonFramework();
            if (framework)
                result.push('## Framework\n' + framework);
        }
        else if (inferred === 'node') {
            parsed = parseNodeException(text);
            const framework = await detectNodeFramework();
            if (framework)
                result.push('## Framework\n' + framework);
        }
        else if (inferred === 'powershell') {
            parsed = parsePowerShellException(text);
            result.push('## Framework\nPowerShell');
        }
        else if (inferred === 'java') {
            parsed = parseJavaException(text);
            const framework = await detectJavaFramework();
            if (framework)
                result.push('## Framework\n' + framework);
        }
        else if (inferred === 'go') {
            parsed = parseGoException(text);
            result.push('## Framework\nGo');
        }
        else {
            return text;
        }
        if (parsed.exceptionType)
            result.unshift('## Exception type\n' + parsed.exceptionType);
        if (parsed.exceptionMessage)
            result.unshift('## Exception message\n' + parsed.exceptionMessage);
        if (parsed.topStackFrame)
            result.push('## Top stack frame\n' + parsed.topStackFrame);
        if (parsed.file && parsed.line !== undefined) {
            result.push(`## File and line\n${parsed.file}:${parsed.line}`);
        }
        result.push('## Full stack trace\n' + text);
        return result.join('\n\n');
    }
    catch {
        return text;
    }
}
/** Combined exception start patterns for all supported languages */
const EXCEPTION_START_PATTERNS = [
    /(Unhandled\s+exception|System\.\w+Exception)/i,
    /Traceback\s*\(most recent call last\)/,
    /File\s+".*\.py",\s*line\s+\d+/,
    /\w+Error:/,
    /\w+Exception:/,
    /At\s+.*\.ps1:\d+\s+char:/,
    /At\s+line:\d+\s+char:/,
    /\+\s*CategoryInfo\s*:/,
    /Exception calling\s+"/,
    /Exception in thread|java\.lang\.\w+|Caused by:/,
    /panic:|goroutine\s+\d+\[/,
    /\.go:\d+/,
];
/** Stack frame patterns for all supported languages */
const STACK_FRAME_PATTERNS = [
    /^\s*at\s+/,
    /^\s*File\s+"/,
    /^\s+at\s+/,
    /^\s*At\s+/,
    /^\s*at\s+\S+\(.+\.java:\d+\)/,
    /\.go:\d+/,
];
/**
 * Extract the full stack trace block surrounding a given line index.
 * Scans upward for exception header, downward for stack frames.
 */
function extractStackTraceFromDocument(document, matchLineIndex) {
    const lineCount = document.lineCount;
    if (lineCount > MAX_DOC_LINES)
        return document.lineAt(matchLineIndex).text;
    const lines = [];
    let start = matchLineIndex;
    for (let i = matchLineIndex; i >= 0; i--) {
        const lineText = document.lineAt(i).text;
        if (EXCEPTION_START_PATTERNS.some((p) => p.test(lineText))) {
            start = i;
            break;
        }
        if (matchLineIndex - i > 5)
            break;
    }
    for (let i = start; i < lineCount; i++) {
        const lineText = document.lineAt(i).text;
        lines.push(lineText);
        const isStackFrame = STACK_FRAME_PATTERNS.some((p) => p.test(lineText));
        const isExceptionLine = EXCEPTION_START_PATTERNS.some((p) => p.test(lineText)) ||
            /\w+Error:|\w+Exception:|java\.lang\.|panic:|Caused by:/.test(lineText);
        if (lines.length > 1 && !isStackFrame && !isExceptionLine && lineText.trim() === '') {
            break;
        }
        if (lines.length >= 100)
            break;
    }
    return lines.join('\n').trim();
}
//# sourceMappingURL=exceptionParser.js.map