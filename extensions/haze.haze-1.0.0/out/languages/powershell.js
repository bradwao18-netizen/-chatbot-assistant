"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POWERSHELL_CONFIG = void 0;
/** PowerShell exception patterns: At file.ps1:line, CategoryInfo, Exception calling */
const POWERSHELL_CONFIG = {
    id: 'powershell',
    workspacePatterns: ['**/*.ps1', '**/*.psm1'],
    exceptionPatterns: [
        /At\s+.*\.ps1:\d+\s+char:\d+/,
        /At\s+line:\d+\s+char:\d+/,
        /\+\s*CategoryInfo\s*:/,
        /Exception calling\s+"/,
    ],
    stackFramePattern: /At\s+(.+?\.ps1):(\d+)\s+char:\d+/,
};
exports.POWERSHELL_CONFIG = POWERSHELL_CONFIG;
//# sourceMappingURL=powershell.js.map