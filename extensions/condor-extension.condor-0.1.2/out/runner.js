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
exports.run = run;
const vscode = __importStar(require("vscode"));
const common_1 = require("./common");
///
/// condor.run functionality
///
async function run() {
    const editor = vscode.window.activeTextEditor;
    if (editor) {
        const document = editor.document;
        const activeText = document.getText();
        // (prompt => code)
        const context = await (0, common_1.setupExecutionContext)(document.uri.path);
        const executableText = context + "\n" + activeText;
        // TODO: Once re-enabled, pass the actual path here
        let executable = await (0, common_1.setupExecutable)(executableText, '');
        if (executable) {
            let output = await (0, common_1.execute)(executable);
            if (output) {
                showOutput(output);
            }
            // cleanup
            await (0, common_1.cleanup)(executable);
        }
        else {
            vscode.window.showErrorMessage('condor: Failed to create executable');
        }
    }
    else {
        vscode.window.showInformationMessage('condor: No active editor available');
    }
}
//
// Shows the output in the Output tab of VSCode 
//
function showOutput(output) {
    const outputChannel = vscode.window.createOutputChannel('condor output');
    outputChannel.appendLine(output);
    outputChannel.show();
}
//# sourceMappingURL=runner.js.map