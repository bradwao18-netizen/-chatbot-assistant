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
exports.workspaceFileAccessor = exports.InlineDebugAdapterFactory = exports.TxtDebugConfigurationProvider = void 0;
exports.debug = debug;
const vscode = __importStar(require("vscode"));
const common_1 = require("./common");
const debugAdapter_1 = require("./debugAdapter");
///
/// condor.debug functionality
///
async function debug() {
    const editor = vscode.window.activeTextEditor;
    if (editor) {
        const document = editor.document;
        const activeText = document.getText();
        // (prompt => code)
        const context = await (0, common_1.setupExecutionContext)(document.uri.fsPath);
        const executableText = context + "\n" + activeText;
        // TODO: Once re-enabled, pass the actual path here
        let executable = await (0, common_1.setupExecutable)(executableText, '');
        if (executable) {
            try {
                // show generated code in split view
                const generatedCode = await vscode.workspace.openTextDocument(executable);
                await vscode.window.showTextDocument(generatedCode, vscode.ViewColumn.Beside);
                // start debugging session in generated code
                const debugConfiguration = {
                    type: 'python', // Debugger type (Python)
                    request: 'launch', // Request to launch a new debug session
                    name: 'Launch Python Program', // Name of the configuration shown in VS Code UI
                    program: executable.path, // Path to the Python file to debug
                    stopOnEntry: true // Optionally stop on the first line
                };
                const success = await vscode.debug.startDebugging(vscode.workspace.workspaceFolders?.[0], // The workspace folder to debug in
                debugConfiguration // The configuration for debugging
                );
                if (success) {
                    vscode.window.showInformationMessage('condor: Debugging started!');
                }
                else {
                    vscode.window.showErrorMessage('condor: Failed to start debugging.');
                }
                // track changes made to the temporary generated code; regenerate the prompt (code => prompt)
                vscode.workspace.onDidChangeTextDocument((event) => {
                    if (generatedCode.uri === event.document.uri) {
                        event.contentChanges.forEach(change => {
                            console.log('Edit made:', change);
                            console.log('Range:', change.range); // The range of the edited text
                            console.log('Text inserted or replaced:', change.text); // The new text inserted
                            console.log('Range length:', change.rangeLength); // Length of the range that was replaced (if applicable)
                        });
                    }
                });
                // cleanup
                await (0, common_1.cleanup)(executable);
            }
            catch (error) {
                vscode.window.showErrorMessage("condor: Failed to show code in split window");
            }
        }
        else {
            vscode.window.showErrorMessage('condor: Failed to create executable');
        }
    }
    else {
        vscode.window.showInformationMessage("condor: No active editor available");
    }
}
class TxtDebugConfigurationProvider {
    resolveDebugConfiguration(folder, config, token) {
        // if launch.json is missing or empty
        if (!config.type && !config.request && !config.name) {
            const editor = vscode.window.activeTextEditor;
            if (editor && editor.document.languageId === 'plaintext') {
                config.type = 'txt-debug';
                config.name = 'Launch';
                config.request = 'launch';
                config.program = '${file}';
                config.stopOnEntry = true;
                config.trace = "verbose";
            }
        }
        if (!config.program) {
            vscode.window.showInformationMessage("Cannot find a program to debug");
            return undefined;
        }
        return config;
    }
    resolveDebugConfigurationWithSubstitutedVariables(folder, debugConfiguration, token) {
        return debugConfiguration;
    }
}
exports.TxtDebugConfigurationProvider = TxtDebugConfigurationProvider;
class InlineDebugAdapterFactory {
    extensionStoragePath;
    constructor(storagePath) {
        this.extensionStoragePath = storagePath;
    }
    createDebugAdapterDescriptor(_session) {
        return new vscode.DebugAdapterInlineImplementation(new debugAdapter_1.CondorDebugSession(exports.workspaceFileAccessor, this.extensionStoragePath));
    }
}
exports.InlineDebugAdapterFactory = InlineDebugAdapterFactory;
exports.workspaceFileAccessor = {
    isWindows: typeof process !== 'undefined' && process.platform === 'win32',
    async readFile(path) {
        let uri;
        try {
            uri = pathToUri(path);
        }
        catch (e) {
            vscode.window.showErrorMessage(`Cannot read '${path}'`);
            return new TextEncoder().encode(`Cannot read '${path}'`);
        }
        return await vscode.workspace.fs.readFile(uri);
    },
    async writeFile(path, contents) {
        await vscode.workspace.fs.writeFile(pathToUri(path), contents);
    }
};
function pathToUri(path) {
    try {
        return vscode.Uri.file(path);
    }
    catch (e) {
        vscode.window.showErrorMessage(`Cannot create a Uri.file for '${path}' with error: ${e}`);
        return vscode.Uri.parse(path);
    }
}
//# sourceMappingURL=debugger.js.map