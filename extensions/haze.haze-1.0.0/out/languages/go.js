"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GO_CONFIG = void 0;
/** Go panic/error patterns: panic:, goroutine, file.go:line */
const GO_CONFIG = {
    id: 'go',
    workspacePatterns: ['**/go.mod', '**/go.sum'],
    exceptionPatterns: [
        /panic:/,
        /goroutine\s+\d+\s+\[/,
        /runtime error:/,
        /.+\.go:\d+(?:\s+\+\d+x)?/,
    ],
    stackFramePattern: /^\s*(.+\.go):(\d+)(?:\s+\+\d+x)?/,
};
exports.GO_CONFIG = GO_CONFIG;
//# sourceMappingURL=go.js.map