"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DOTNET_CONFIG = void 0;
/** .NET exception patterns: System.*Exception, Unhandled exception */
const DOTNET_CONFIG = {
    id: 'dotnet',
    workspacePatterns: ['**/*.csproj', '**/*.sln', '**/*.fsproj', '**/*.vbproj'],
    exceptionPatterns: [
        /System\.\w+Exception/,
        /Unhandled\s+exception\.?/i,
    ],
    stackFramePattern: /at\s+(.+?)\s+in\s+(.+?):line\s+(\d+)/,
};
exports.DOTNET_CONFIG = DOTNET_CONFIG;
//# sourceMappingURL=dotnet.js.map