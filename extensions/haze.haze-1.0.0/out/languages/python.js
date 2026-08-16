"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PYTHON_CONFIG = void 0;
/** Python exception patterns: Traceback, File "*.py", *Error */
const PYTHON_CONFIG = {
    id: 'python',
    workspacePatterns: ['**/requirements.txt', '**/pyproject.toml', '**/setup.py'],
    exceptionPatterns: [
        /Traceback\s*\(most recent call last\)/,
        /File\s+".*\.py",\s*line\s+\d+/,
        /\w+Error:/,
        /\w+Exception:/,
    ],
    stackFramePattern: /File\s+"([^"]+)",\s*line\s+(\d+)/,
};
exports.PYTHON_CONFIG = PYTHON_CONFIG;
//# sourceMappingURL=python.js.map