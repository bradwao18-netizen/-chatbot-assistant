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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const debugger_1 = require("./debugger");
const fs = __importStar(require("fs"));
// import { CondorTextEditorProvider } from './editor';
//
// activate() is entry point for condor
//
function activate(context) {
    console.log('condor extension running');
    // condor.run; must match package.json
    // const runnerDisposable = vscode.commands.registerCommand('condor.run', run);
    // const debuggerDisposable = vscode.commands.registerCommand('condor.debug', debug);
    // Extension making sure workspace storage folder is created
    // Ensure the directory exists (you may need to create it)
    const globalStoragePath = context.globalStorageUri.fsPath;
    if (!fs.existsSync(globalStoragePath)) {
        const dirCreated = fs.mkdirSync(globalStoragePath, { recursive: true });
        if (dirCreated) {
            console.log('created global storage directory:', globalStoragePath);
        }
        else {
            vscode.window.showErrorMessage('Failed to create global storage directory');
        }
    }
    const debugProvider = vscode.debug.registerDebugConfigurationProvider('txt-debug', new debugger_1.TxtDebugConfigurationProvider());
    const debugAdapterFactory = vscode.debug.registerDebugAdapterDescriptorFactory('txt-debug', new debugger_1.InlineDebugAdapterFactory(globalStoragePath));
    // context.subscriptions.push(runnerDisposable);
    // context.subscriptions.push(debuggerDisposable);
    context.subscriptions.push(debugProvider);
    context.subscriptions.push(debugAdapterFactory);
    // const customEditorProvider = vscode.window.registerCustomEditorProvider('condor.editor', new CondorTextEditorProvider(context));
    // context.subscriptions.push(customEditorProvider);
}
//
// cleanup after condor gets deactivated
//
function deactivate() { }
//# sourceMappingURL=extension.js.map