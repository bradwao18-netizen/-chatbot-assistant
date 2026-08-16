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
exports.CondorDebugSession = void 0;
const vscode_debugadapter_1 = require("vscode-debugadapter");
const path_browserify_1 = require("path-browserify");
const condorRuntime_1 = require("./condorRuntime");
const await_notify_1 = require("await-notify");
const base64 = __importStar(require("base64-js"));
class CondorDebugSession extends vscode_debugadapter_1.LoggingDebugSession {
    // we don't support multiple threads, so we can use a hardcoded ID for the default thread
    static threadID = 1;
    _runtime;
    _variableHandles = new vscode_debugadapter_1.Handles();
    _configurationDone = new await_notify_1.Subject();
    _cancellationTokens = new Map();
    _reportProgress = false;
    _progressId = 10000;
    _cancelledProgressId = undefined;
    _isProgressCancellable = true;
    _valuesInHex = false;
    _useInvalidatedEvent = false;
    _addressesInHex = true;
    _storagePath;
    constructor(fileAccessor, storagePath) {
        super("txt-debug.txt");
        this._storagePath = storagePath;
        // this debugger uses zero-based lines and columns
        this.setDebuggerLinesStartAt1(false);
        this.setDebuggerColumnsStartAt1(false);
        this._runtime = new condorRuntime_1.CondorRuntime(fileAccessor, this._storagePath);
        // setup event handlers
        // event handlers communicate runtime events to the VS Code frontend
        this._runtime.on('stopOnEntry', () => {
            this.sendEvent(new vscode_debugadapter_1.StoppedEvent('entry', CondorDebugSession.threadID));
        });
        this._runtime.on('stopOnStep', () => {
            this.sendEvent(new vscode_debugadapter_1.StoppedEvent('step', CondorDebugSession.threadID));
        });
        this._runtime.on('stopOnBreakpoint', () => {
            this.sendEvent(new vscode_debugadapter_1.StoppedEvent('breakpoint', CondorDebugSession.threadID));
        });
        this._runtime.on('stopOnDataBreakpoint', () => {
            this.sendEvent(new vscode_debugadapter_1.StoppedEvent('data breakpoint', CondorDebugSession.threadID));
        });
        this._runtime.on('stopOnInstructionBreakpoint', () => {
            this.sendEvent(new vscode_debugadapter_1.StoppedEvent('instruction breakpoint', CondorDebugSession.threadID));
        });
        this._runtime.on('stopOnException', (exception) => {
            if (exception) {
                this.sendEvent(new vscode_debugadapter_1.StoppedEvent(`exception(${exception})`, CondorDebugSession.threadID));
            }
            else {
                this.sendEvent(new vscode_debugadapter_1.StoppedEvent('exception', CondorDebugSession.threadID));
            }
        });
        this._runtime.on('breakpointValidated', (bp) => {
            this.sendEvent(new vscode_debugadapter_1.BreakpointEvent('changed', { verified: bp.verified, id: bp.id }));
        });
        this._runtime.on('output', (type, text, filePath, line, column) => {
            let category;
            switch (type) {
                case 'prio':
                    category = 'important';
                    break;
                case 'out':
                    category = 'stdout';
                    break;
                case 'err':
                    category = 'stderr';
                    break;
                default:
                    category = 'console';
                    break;
            }
            const e = new vscode_debugadapter_1.OutputEvent(`${text}\n`, category);
            e.body.source = this.createSource(filePath);
            e.body.line = this.convertDebuggerLineToClient(line);
            e.body.column = this.convertDebuggerColumnToClient(column);
            this.sendEvent(e);
        });
        this._runtime.on('end', () => {
            this.sendEvent(new vscode_debugadapter_1.TerminatedEvent());
        });
    }
    /**
    * The 'initialize' request is the first request called by the frontend
    * to interrogate the features the debug adapter provides.
    */
    initializeRequest(response, args) {
        if (args.supportsProgressReporting) {
            this._reportProgress = true;
        }
        if (args.supportsInvalidatedEvent) {
            this._useInvalidatedEvent = true;
        }
        // build and return the capabilities of this debug adapter:
        response.body = response.body || {};
        // the adapter implements the configurationDone request.
        response.body.supportsConfigurationDoneRequest = true;
        // make VS Code use 'evaluate' when hovering over source
        response.body.supportsEvaluateForHovers = true;
        // make VS Code show a 'step back' button
        response.body.supportsStepBack = true;
        // make VS Code support data breakpoints
        response.body.supportsDataBreakpoints = true;
        // make VS Code support completion in REPL
        response.body.supportsCompletionsRequest = true;
        response.body.completionTriggerCharacters = [".", "["];
        // make VS Code send cancel request
        response.body.supportsCancelRequest = true;
        // make VS Code send the breakpointLocations request
        response.body.supportsBreakpointLocationsRequest = true;
        // make VS Code provide "Step in Target" functionality
        response.body.supportsStepInTargetsRequest = true;
        // the adapter defines two exceptions filters, one with support for conditions.
        response.body.supportsExceptionFilterOptions = true;
        response.body.exceptionBreakpointFilters = [
            {
                filter: 'namedException',
                label: "Named Exception",
                description: `Break on named exceptions. Enter the exception's name as the Condition.`,
                default: false,
                supportsCondition: true,
                conditionDescription: `Enter the exception's name`
            },
            {
                filter: 'otherExceptions',
                label: "Other Exceptions",
                description: 'This is a other exception',
                default: true,
                supportsCondition: false
            }
        ];
        // make VS Code send exceptionInfo request
        response.body.supportsExceptionInfoRequest = true;
        // make VS Code send setVariable request
        response.body.supportsSetVariable = true;
        // make VS Code send setExpression request
        response.body.supportsSetExpression = true;
        // make VS Code send disassemble request
        response.body.supportsDisassembleRequest = true;
        response.body.supportsSteppingGranularity = true;
        response.body.supportsInstructionBreakpoints = true;
        // make VS Code able to read and write variable memory
        response.body.supportsReadMemoryRequest = true;
        response.body.supportsWriteMemoryRequest = true;
        response.body.supportSuspendDebuggee = true;
        response.body.supportTerminateDebuggee = true;
        response.body.supportsFunctionBreakpoints = true;
        response.body.supportsDelayedStackTraceLoading = true;
        this.sendResponse(response);
        // since this debug adapter can accept configuration requests like 'setBreakpoint' at any time,
        // we request them early by sending an 'initializeRequest' to the frontend.
        // The frontend will end the configuration sequence by calling 'configurationDone' request.
        this.sendEvent(new vscode_debugadapter_1.InitializedEvent());
    }
    /**
    * Called at the end of the configuration sequence.
    * Indicates that all breakpoints etc. have been sent to the DA and that the 'launch' can start.
    */
    configurationDoneRequest(response, args) {
        super.configurationDoneRequest(response, args);
        // notify the launchRequest that configuration has finished
        this._configurationDone.notify();
    }
    disconnectRequest(response, args, request) {
        console.log(`(disconnectRequest) suspend: ${args.suspendDebuggee}, terminate: ${args.terminateDebuggee}, restart: ${args.restart}`);
    }
    async attachRequest(response, args) {
        return this.launchRequest(response, args);
    }
    async launchRequest(response, args) {
        // wait for configuration done (breakpoints set, etc.) before runnning
        await this._configurationDone.wait(1000);
        // start the program in the runtime
        await this._runtime.start(args.program, !!args.stopOnEntry, !args.noDebug);
        this.sendResponse(response);
    }
    setFunctionBreakPointsRequest(response, args, request) {
        this.sendResponse(response);
    }
    async setBreakPointsRequest(response, args) {
        const path = args.source.path;
        const clientLines = args.lines || [];
        this._runtime.clearBreakpoints(path);
        // set and verify breakpoint locations
        const actualBreakpoints0 = clientLines.map(async (l) => {
            const { verified, line, id } = await this._runtime.setBreakPoint(path, this.convertClientLineToDebugger(l));
            const bp = new vscode_debugadapter_1.Breakpoint(verified, this.convertDebuggerLineToClient(line));
            bp.id = id;
            return bp;
        });
        const actualBreakpoints = await Promise.all(actualBreakpoints0);
        // send back the actual breakpoint positions
        response.body = {
            breakpoints: actualBreakpoints
        };
        this.sendResponse(response);
    }
    breakpointLocationsRequest(response, args, request) {
        if (args.source.path) {
            // only step at column 0 is supported
            const bps = [0];
            response.body = {
                breakpoints: bps.map(col => {
                    return {
                        line: args.line,
                        column: this.convertDebuggerColumnToClient(col)
                    };
                })
            };
        }
        else {
            response.body = {
                breakpoints: []
            };
        }
        this.sendResponse(response);
    }
    async setExceptionBreakPointsRequest(response, args) {
        let namedException = undefined;
        let otherExceptions = false;
        if (args.filterOptions) {
            for (const filterOption of args.filterOptions) {
                switch (filterOption.filterId) {
                    case 'namedException':
                        namedException = args.filterOptions[0].condition;
                        break;
                    case 'otherExceptions':
                        otherExceptions = true;
                        break;
                }
            }
        }
        if (args.filters) {
            if (args.filters.indexOf('otherExceptions') >= 0) {
                otherExceptions = true;
            }
        }
        this._runtime.setExceptionsFilters(namedException, otherExceptions);
        this.sendResponse(response);
    }
    exceptionInfoRequest(response, args) {
        response.body = {
            exceptionId: 'Exception ID',
            description: 'This is a descriptive description of the exception.',
            breakMode: 'always',
            details: {
                message: 'Message contained in the exception.',
                typeName: 'Short type name of the exception object',
                stackTrace: 'stack frame 1\nstack frame 2',
            }
        };
        this.sendResponse(response);
    }
    threadsRequest(response) {
        // TODO: Consider doing this using the runtime
        // runtime supports no threads so just return a default thread.
        response.body = {
            threads: [
                new vscode_debugadapter_1.Thread(CondorDebugSession.threadID, "thread 1"),
            ]
        };
        this.sendResponse(response);
    }
    stackTraceRequest(response, args) {
        const startFrame = typeof args.startFrame === 'number' ? args.startFrame : 0;
        const maxLevels = typeof args.levels === 'number' ? args.levels : 1000;
        const endFrame = startFrame + maxLevels;
        const stk = this._runtime.stack(startFrame, endFrame);
        response.body = {
            stackFrames: stk.frames.map((f, ix) => {
                const sf = new vscode_debugadapter_1.StackFrame(f.index, f.name, this.createSource(f.file), this.convertDebuggerLineToClient(f.line));
                if (typeof f.column === 'number') {
                    sf.column = this.convertDebuggerColumnToClient(f.column);
                }
                if (typeof f.instruction === 'number') {
                    const address = this.formatAddress(f.instruction);
                    sf.name = `${f.name} ${address}`;
                    sf.instructionPointerReference = address;
                }
                return sf;
            }),
            // 4 options for 'totalFrames':
            //omit totalFrames property: 	// VS Code has to probe/guess. Should result in a max. of two requests
            totalFrames: stk.count // stk.count is the correct size, should result in a max. of two requests
            //totalFrames: 1000000 			// not the correct size, should result in a max. of two requests
            //totalFrames: endFrame + 20 	// dynamically increases the size with every requested chunk, results in paging
        };
        this.sendResponse(response);
    }
    scopesRequest(response, args) {
        response.body = {
            scopes: [
                new vscode_debugadapter_1.Scope("Locals", this._variableHandles.create('locals'), false),
                new vscode_debugadapter_1.Scope("Globals", this._variableHandles.create('globals'), true),
                new vscode_debugadapter_1.Scope("Methods", this._variableHandles.create('methods'), false),
            ]
        };
        this.sendResponse(response);
    }
    async writeMemoryRequest(response, { data, memoryReference, offset = 0 }) {
        const variable = this._variableHandles.get(Number(memoryReference));
        if (typeof variable === 'object') {
            const decoded = base64.toByteArray(data);
            // variable.setMemory(decoded, offset);
            response.body = { bytesWritten: decoded.length };
        }
        else {
            response.body = { bytesWritten: 0 };
        }
        this.sendResponse(response);
        this.sendEvent(new vscode_debugadapter_1.InvalidatedEvent(['variables']));
    }
    async readMemoryRequest(response, { offset = 0, count, memoryReference }) {
        const variable = this._variableHandles.get(Number(memoryReference));
        // TODO
        /*if (typeof variable === 'object' && variable.memory) {
            const memory = variable.memory.subarray(
                Math.min(offset, variable.memory.length),
                Math.min(offset + count, variable.memory.length),
            );
            
            response.body = {
                address: offset.toString(),
                data: base64.fromByteArray(memory),
                unreadableBytes: count - memory.length
            };
        } else {
            response.body = {
                address: offset.toString(),
                data: '',
                unreadableBytes: count
            };
        }*/
        this.sendResponse(response);
    }
    async variablesRequest(response, args, request) {
        let vs = [];
        // TODO: here
        const v = this._variableHandles.get(args.variablesReference);
        if (v === 'locals') {
            vs = await this._runtime.getLocalVariables();
        }
        else if (v === 'globals') {
            vs = await this._runtime.getGlobalVariables();
        }
        else if (v === 'methods') {
            vs = await this._runtime.getMethods();
        }
        else if (v && Array.isArray(v.value)) {
            vs = v.value;
        }
        response.body = {
            variables: vs.map(v => this.convertFromRuntime(v))
        };
        this.sendResponse(response);
    }
    setVariableRequest(response, args) {
        const container = this._variableHandles.get(args.variablesReference);
        const rv = container === 'locals'
            ? this._runtime.getLocalVariable(args.name)
            : container instanceof condorRuntime_1.RuntimeVariable && container.value instanceof Array
                ? container.value.find(v => v.name === args.name)
                : undefined;
        if (rv) {
            rv.value = this.convertToRuntime(args.value);
            response.body = this.convertFromRuntime(rv);
        }
        this.sendResponse(response);
    }
    async continueRequest(response, args) {
        await this._runtime.continue(false);
        this.sendResponse(response);
    }
    async reverseContinueRequest(response, args) {
        await this._runtime.continue(true);
        this.sendResponse(response);
    }
    async nextRequest(response, args) {
        await this._runtime.step(args.granularity === 'instruction', false);
        this.sendResponse(response);
    }
    async stepBackRequest(response, args) {
        await this._runtime.step(args.granularity === 'instruction', true);
        this.sendResponse(response);
    }
    stepInTargetsRequest(response, args) {
        const targets = this._runtime.getStepInTargets(args.frameId);
        response.body = {
            targets: targets.map(t => {
                return { id: t.id, label: t.label };
            })
        };
        this.sendResponse(response);
    }
    stepInRequest(response, args) {
        this._runtime.stepIn(args.targetId);
        this.sendResponse(response);
    }
    stepOutRequest(response, args) {
        this._runtime.stepOut();
        this.sendResponse(response);
    }
    async evaluateRequest(response, args) {
        let reply;
        let rv;
        switch (args.context) {
            case 'repl':
                // handle some REPL commands:
                // 'evaluate' supports to create and delete breakpoints from the 'repl':
                const matches = /new +([0-9]+)/.exec(args.expression);
                if (matches && matches.length === 2) {
                    const mbp = await this._runtime.setBreakPoint(this._runtime.sourceFile, this.convertClientLineToDebugger(parseInt(matches[1])));
                    const bp = new vscode_debugadapter_1.Breakpoint(mbp.verified, this.convertDebuggerLineToClient(mbp.line), undefined, this.createSource(this._runtime.sourceFile));
                    bp.id = mbp.id;
                    this.sendEvent(new vscode_debugadapter_1.BreakpointEvent('new', bp));
                    reply = `breakpoint created`;
                }
                else {
                    const matches = /del +([0-9]+)/.exec(args.expression);
                    if (matches && matches.length === 2) {
                        const mbp = this._runtime.clearBreakPoint(this._runtime.sourceFile, this.convertClientLineToDebugger(parseInt(matches[1])));
                        if (mbp) {
                            const bp = new vscode_debugadapter_1.Breakpoint(false);
                            bp.id = mbp.id;
                            this.sendEvent(new vscode_debugadapter_1.BreakpointEvent('removed', bp));
                            reply = `breakpoint deleted`;
                        }
                    }
                    else {
                        const matches = /progress/.exec(args.expression);
                        if (matches && matches.length === 1) {
                            if (this._reportProgress) {
                                reply = `progress started`;
                                this.progressSequence();
                            }
                            else {
                                reply = `frontend doesn't support progress (capability 'supportsProgressReporting' not set)`;
                            }
                        }
                    }
                }
            // fall through
            default:
                if (args.expression.startsWith('$')) {
                    rv = this._runtime.getLocalVariable(args.expression.substr(1));
                }
                else {
                    rv = new condorRuntime_1.RuntimeVariable('eval', this.convertToRuntime(args.expression));
                }
                break;
        }
        if (rv) {
            const v = this.convertFromRuntime(rv);
            response.body = {
                result: v.value,
                type: v.type,
                variablesReference: v.variablesReference,
                presentationHint: v.presentationHint
            };
        }
        else {
            response.body = {
                result: reply ? reply : `evaluate(context: '${args.context}', '${args.expression}')`,
                variablesReference: 0
            };
        }
        this.sendResponse(response);
    }
    setExpressionRequest(response, args) {
        if (args.expression.startsWith('$')) {
            const rv = this._runtime.getLocalVariable(args.expression.substr(1));
            if (rv) {
                rv.value = this.convertToRuntime(args.value);
                response.body = this.convertFromRuntime(rv);
                this.sendResponse(response);
            }
            else {
                this.sendErrorResponse(response, {
                    id: 1002,
                    format: `variable '{lexpr}' not found`,
                    variables: { lexpr: args.expression },
                    showUser: true
                });
            }
        }
        else {
            this.sendErrorResponse(response, {
                id: 1003,
                format: `'{lexpr}' not an assignable expression`,
                variables: { lexpr: args.expression },
                showUser: true
            });
        }
    }
    async progressSequence() {
        const ID = '' + this._progressId++;
        await (0, condorRuntime_1.timeout)(100);
        const title = this._isProgressCancellable ? 'Cancellable operation' : 'Long running operation';
        const startEvent = new vscode_debugadapter_1.ProgressStartEvent(ID, title);
        startEvent.body.cancellable = this._isProgressCancellable;
        this._isProgressCancellable = !this._isProgressCancellable;
        this.sendEvent(startEvent);
        this.sendEvent(new vscode_debugadapter_1.OutputEvent(`start progress: ${ID}\n`));
        let endMessage = 'progress ended';
        for (let i = 0; i < 100; i++) {
            await (0, condorRuntime_1.timeout)(500);
            this.sendEvent(new vscode_debugadapter_1.ProgressUpdateEvent(ID, `progress: ${i}`));
            if (this._cancelledProgressId === ID) {
                endMessage = 'progress cancelled';
                this._cancelledProgressId = undefined;
                this.sendEvent(new vscode_debugadapter_1.OutputEvent(`cancel progress: ${ID}\n`));
                break;
            }
        }
        this.sendEvent(new vscode_debugadapter_1.ProgressEndEvent(ID, endMessage));
        this.sendEvent(new vscode_debugadapter_1.OutputEvent(`end progress: ${ID}\n`));
        this._cancelledProgressId = undefined;
    }
    dataBreakpointInfoRequest(response, args) {
        response.body = {
            dataId: null,
            description: "cannot break on data access",
            accessTypes: undefined,
            canPersist: false
        };
        if (args.variablesReference && args.name) {
            const v = this._variableHandles.get(args.variablesReference);
            if (v === 'globals') {
                response.body.dataId = args.name;
                response.body.description = args.name;
                response.body.accessTypes = ["write"];
                response.body.canPersist = true;
            }
            else {
                response.body.dataId = args.name;
                response.body.description = args.name;
                response.body.accessTypes = ["read", "write", "readWrite"];
                response.body.canPersist = true;
            }
        }
        this.sendResponse(response);
    }
    setDataBreakpointsRequest(response, args) {
        // clear all data breakpoints
        this._runtime.clearAllDataBreakpoints();
        response.body = {
            breakpoints: []
        };
        for (const dbp of args.breakpoints) {
            const ok = this._runtime.setDataBreakpoint(dbp.dataId, dbp.accessType || 'write');
            response.body.breakpoints.push({
                verified: ok
            });
        }
        this.sendResponse(response);
    }
    completionsRequest(response, args) {
        // TODO
        this.sendResponse(response);
    }
    cancelRequest(response, args) {
        if (args.requestId) {
            this._cancellationTokens.set(args.requestId, true);
        }
        if (args.progressId) {
            this._cancelledProgressId = args.progressId;
        }
    }
    disassembleRequest(response, args) {
        const memoryInt = args.memoryReference.slice(3);
        const baseAddress = parseInt(memoryInt);
        const offset = args.instructionOffset || 0;
        const count = args.instructionCount;
        const isHex = memoryInt.startsWith('0x');
        const pad = isHex ? memoryInt.length - 2 : memoryInt.length;
        const loc = this.createSource(this._runtime.sourceFile);
        let lastLine = -1;
        const instructions = this._runtime.disassemble(baseAddress + offset, count).map(instruction => {
            let address = Math.abs(instruction.address).toString(isHex ? 16 : 10).padStart(pad, '0');
            const sign = instruction.address < 0 ? '-' : '';
            const instr = {
                address: sign + (isHex ? `0x${address}` : `${address}`),
                instruction: instruction.instruction
            };
            // if instruction's source starts on a new line add the source to instruction
            if (instruction.line !== undefined && lastLine !== instruction.line) {
                lastLine = instruction.line;
                instr.location = loc;
                instr.line = this.convertDebuggerLineToClient(instruction.line);
            }
            return instr;
        });
        response.body = {
            instructions: instructions
        };
        this.sendResponse(response);
    }
    setInstructionBreakpointsRequest(response, args) {
        // clear all instruction breakpoints
        this._runtime.clearInstructionBreakpoints();
        // set instruction breakpoints
        const breakpoints = args.breakpoints.map(ibp => {
            const address = parseInt(ibp.instructionReference.slice(3));
            const offset = ibp.offset || 0;
            return {
                verified: this._runtime.setInstructionBreakpoint(address + offset)
            };
        });
        response.body = {
            breakpoints: breakpoints
        };
        this.sendResponse(response);
    }
    customRequest(command, response, args) {
        if (command === 'toggleFormatting') {
            this._valuesInHex = !this._valuesInHex;
            if (this._useInvalidatedEvent) {
                this.sendEvent(new vscode_debugadapter_1.InvalidatedEvent(['variables']));
            }
            this.sendResponse(response);
        }
        else {
            super.customRequest(command, response, args);
        }
    }
    //---- helpers
    convertToRuntime(value) {
        value = value.trim();
        if (value === 'true') {
            return true;
        }
        if (value === 'false') {
            return false;
        }
        if (value[0] === '\'' || value[0] === '"') {
            return value.substr(1, value.length - 2);
        }
        const n = parseFloat(value);
        if (!isNaN(n)) {
            return n;
        }
        return value;
    }
    convertFromRuntime(v) {
        let dapVariable = {
            name: v.name ?? '???',
            value: '???',
            type: typeof v.value,
            variablesReference: 0,
            evaluateName: '$' + v.name
        };
        if (Array.isArray(v.value)) {
            dapVariable.value = 'Object';
            v.reference ??= this._variableHandles.create(v);
            dapVariable.variablesReference = v.reference;
        }
        else {
            switch (typeof v.value) {
                case 'number':
                    if (Math.round(v.value) === v.value) {
                        dapVariable.value = this.formatNumber(v.value);
                        dapVariable.__vscodeVariableMenuContext = 'simple'; // enable context menu contribution
                        dapVariable.type = 'integer';
                    }
                    else {
                        dapVariable.value = v.value.toString();
                        dapVariable.type = 'float';
                    }
                    break;
                case 'string':
                    dapVariable.value = `"${v.value}"`;
                    break;
                case 'boolean':
                    dapVariable.value = v.value ? 'true' : 'false';
                    break;
                default:
                    dapVariable.value = typeof v.value;
                    break;
            }
        }
        return dapVariable;
    }
    formatAddress(x, pad = 8) {
        return 'mem' + (this._addressesInHex ? '0x' + x.toString(16).padStart(8, '0') : x.toString(10));
    }
    formatNumber(x) {
        return this._valuesInHex ? '0x' + x.toString(16) : x.toString(10);
    }
    createSource(filePath) {
        return new vscode_debugadapter_1.Source((0, path_browserify_1.basename)(filePath), this.convertDebuggerPathToClient(filePath), undefined, undefined, 'mock-adapter-data');
    }
}
exports.CondorDebugSession = CondorDebugSession;
//# sourceMappingURL=debugAdapter.js.map