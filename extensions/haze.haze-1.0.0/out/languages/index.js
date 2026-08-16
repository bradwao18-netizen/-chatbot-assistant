"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidateLanguageCache = invalidateLanguageCache;
exports.getDetectedLanguages = getDetectedLanguages;
exports.isDotNetWorkspace = isDotNetWorkspace;
exports.hasSupportedWorkspace = hasSupportedWorkspace;
exports.getExceptionPatternsForWorkspace = getExceptionPatternsForWorkspace;
exports.getLanguageConfig = getLanguageConfig;
const vscode = require("vscode");
const dotnet_1 = require("./dotnet");
const python_1 = require("./python");
const node_1 = require("./node");
const powershell_1 = require("./powershell");
const java_1 = require("./java");
const go_1 = require("./go");
/** All language configs */
const LANGUAGE_CONFIGS = [
    dotnet_1.DOTNET_CONFIG,
    python_1.PYTHON_CONFIG,
    node_1.NODE_CONFIG,
    powershell_1.POWERSHELL_CONFIG,
    java_1.JAVA_CONFIG,
    go_1.GO_CONFIG,
];
/** Cached result for workspace detection to avoid repeated findFiles */
let detectionCache = null;
const CACHE_TTL_MS = 30_000;
/** Invalidate cache when workspace changes */
function invalidateLanguageCache() {
    detectionCache = null;
}
/**
 * Detect which languages apply to the current workspace.
 * Returns empty array for non-matching workspaces (use generic/raw flow).
 */
async function getDetectedLanguages() {
    const now = Date.now();
    if (detectionCache && now - detectionCache.timestamp < CACHE_TTL_MS) {
        return detectionCache.languages;
    }
    const folders = vscode.workspace.workspaceFolders;
    if (!folders?.length) {
        detectionCache = { languages: [], timestamp: now };
        return [];
    }
    const detected = [];
    for (const config of LANGUAGE_CONFIGS) {
        let found = false;
        for (const pattern of config.workspacePatterns) {
            const files = await vscode.workspace.findFiles(new vscode.RelativePattern(folders[0], pattern), null, 1);
            if (files.length > 0) {
                found = true;
                break;
            }
        }
        if (found) {
            detected.push(config.id);
        }
    }
    detectionCache = { languages: detected, timestamp: now };
    return detected;
}
/**
 * Check if workspace is a .NET project (for gating CodeLens, terminal, structured prompt).
 */
async function isDotNetWorkspace() {
    const langs = await getDetectedLanguages();
    return langs.includes('dotnet');
}
/**
 * Check if workspace has any supported language (Python, Node, .NET).
 * Used to gate CodeLens and terminal detection.
 */
async function hasSupportedWorkspace() {
    const langs = await getDetectedLanguages();
    return langs.length > 0;
}
/**
 * Get exception patterns for the detected workspace languages.
 * Used by CodeLens and terminal detection.
 */
async function getExceptionPatternsForWorkspace() {
    const langs = await getDetectedLanguages();
    const patterns = [];
    for (const langId of langs) {
        const config = LANGUAGE_CONFIGS.find((c) => c.id === langId);
        if (config) {
            patterns.push(...config.exceptionPatterns);
        }
    }
    return patterns;
}
/**
 * Get the language config for a given language (e.g. for parsing).
 */
function getLanguageConfig(langId) {
    return LANGUAGE_CONFIGS.find((c) => c.id === langId);
}
//# sourceMappingURL=index.js.map