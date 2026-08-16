"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NODE_CONFIG = void 0;
/** Node.js/JavaScript exception patterns: Error:, TypeError, at .* (file.js:line) */
const NODE_CONFIG = {
    id: 'node',
    workspacePatterns: ['**/package.json'],
    exceptionPatterns: [
        /Error:/,
        /TypeError:/,
        /ReferenceError:/,
        /SyntaxError:/,
        /at\s+.+\(.+\.(js|ts|jsx|tsx):\d+/,
    ],
    stackFramePattern: /at\s+(?:\S+\s+\()?(.+?):(\d+)(?::(\d+))?\)?/,
};
exports.NODE_CONFIG = NODE_CONFIG;
//# sourceMappingURL=node.js.map