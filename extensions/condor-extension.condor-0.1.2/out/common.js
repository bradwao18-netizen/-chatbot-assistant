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
exports.setupModel = setupModel;
exports.generateCode = generateCode;
exports.setupExecutable = setupExecutable;
exports.createExecutable = createExecutable;
exports.setupExecutionContext = setupExecutionContext;
exports.execute = execute;
exports.executeCode = executeCode;
exports.cleanup = cleanup;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs/promises"));
const util_1 = require("util");
const childprocess = __importStar(require("child_process"));
let modelLoaded = null;
//
// Setup model for code generation
//
async function setupModel() {
    // get a model
    if (modelLoaded) {
        console.log("Model already loaded, returning it.");
        return modelLoaded;
    }
    const [model] = await vscode.lm.selectChatModels({
        vendor: 'copilot', family: 'gpt-4o'
    });
    if (model) {
        modelLoaded = model;
        return model;
    }
    else {
        console.log("Failed to load a model");
        return null;
    }
}
async function generateCode(text) {
    // get a model and execute user prompt file
    const modelInput = prepareCodeGenerationInput(text);
    const model = await setupModel();
    if (model) {
        let modelResponse = await model.sendRequest([modelInput], {}, new vscode.CancellationTokenSource().token);
        let response = await parseModelResponse(modelResponse);
        console.log("generated code: \n" + response);
        return response;
    }
    else {
        console.log("Failed to generate code");
        return null;
    }
}
//
// Setup code executable from raw text prompt
//
async function setupExecutable(text, storagePath) {
    const code = await generateCode(text);
    if (code) {
        let codeFile = await createExecutable(code, storagePath);
        console.log("Executable setup complete at", codeFile?.path);
        return codeFile;
    }
    else {
        console.log("Failed to setup executable");
        return null;
    }
}
//
// Prepares input to LLM to generate code for user text
//
function prepareCodeGenerationInput(text) {
    let modelInput = vscode.LanguageModelChatMessage.User("Return just the Python code as plain text, no python prefix," +
        "no explanation and no string characters decoration, for the following request: " + text);
    return modelInput;
}
//
// Processes LLM output and returns executable code
//
async function parseModelResponse(chatResponse) {
    let accumulatedResponse = '';
    for await (const fragment of chatResponse.text) {
        accumulatedResponse += fragment;
    }
    return accumulatedResponse;
}
//
// Store code to file
//
async function createExecutable(code, storagePath) {
    const tempFilePath = path.join(storagePath, 'condor-temp-generated.py');
    if (!tempFilePath) {
        vscode.window.showErrorMessage('Folders not found to save temporary file.');
        return null;
    }
    // Convert Python code to a Buffer for writing
    const encoder = new TextEncoder();
    const data = encoder.encode(code);
    try {
        // Write the file using vscode.workspace.fs
        await fs.writeFile(tempFilePath, data);
        console.log(`temporary Python file at ${tempFilePath}`);
        return vscode.Uri.file(tempFilePath);
    }
    catch (error) {
        vscode.window.showErrorMessage('Error creating temporary code file with error: ' + error);
        return null;
    }
}
//
// Parse the workspace .txt files and combine prompts/instructions into a common execution context
// Allows for "import/reusable" code snippets
//
async function setupExecutionContext(filePath) {
    const directory = path.dirname(filePath);
    let files = await vscode.workspace.findFiles(new vscode.RelativePattern(directory, '**/*.txt'));
    // remove current file from list
    files = files.filter(file => file.path !== filePath);
    let executionContext = '';
    console.log("Setting up execution context");
    // iterate through all text files in the workspace
    for (const file of files) {
        const doc = await vscode.workspace.openTextDocument(file);
        const text = doc.getText();
        let isPrompt = await isPromptFile(text);
        // consider only those files that are prompt
        if (isPrompt) {
            console.log("\tPrompt file: ", file.path);
            // add text to execution context
            executionContext += text + '\n';
        }
    }
    return executionContext;
}
//
// Execute code
//
async function execute(codePath) {
    const command = `python ${codePath.fsPath}`;
    const exec = (0, util_1.promisify)(childprocess.exec);
    let result = await exec(command);
    if (result.stderr) {
        vscode.window.showErrorMessage(`condor: Error executing ${result.stderr}`);
        return;
    }
    console.log(result.stdout);
    return result.stdout;
}
async function executeCode(code) {
    const command = `python -c "${code}"`;
    const exec = (0, util_1.promisify)(childprocess.exec);
    try {
        // Await the result of exec
        const { stdout, stderr } = await exec(command);
        if (stderr) {
            throw new Error(`Python Error: ${stderr}`);
        }
        return stdout;
    }
    catch (error) {
        throw new Error(`Execution Error: ${error}`);
    }
}
//
// Check if a file is a prompt file, code.
//
async function isPromptFile(text) {
    const model = await setupModel();
    const modelInput = prepareIsPromptFileCheckInput(text);
    if (model) {
        let modelResponse = await model.sendRequest([modelInput], {}, new vscode.CancellationTokenSource().token);
        let response = await parseModelResponse(modelResponse);
        console.log("\tisPromptFile response: ", response);
        // parse the boolean from response
        if (response.trim().toLowerCase() === 'true') {
            return true;
        }
        else {
            return false;
        }
    }
    else {
        return false;
    }
}
//
// Create a prompt file to check with the LLM whether the file contents are prompts worth considering.
//
function prepareIsPromptFileCheckInput(text) {
    // use only the first 100 characters of the text
    let textInput = text.substring(0, 100);
    let modelInput = vscode.LanguageModelChatMessage.User("Return only a boolean True or False, nothing else, about whether the text shown below is a prompt or part of a prompt:" + textInput);
    return modelInput;
}
//
// Cleanup intermediate assets
//
async function cleanup(file) {
    // TODO: Sleep before deleting file
    await sleep(2000);
    await vscode.workspace.fs.delete(file);
}
//
// sleep call
//
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
//# sourceMappingURL=common.js.map