"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JAVA_CONFIG = void 0;
/** Java exception patterns: Exception in thread, java.lang.*, at pkg.Class.method(File.java:line) */
const JAVA_CONFIG = {
    id: 'java',
    workspacePatterns: ['**/pom.xml', '**/build.gradle', '**/build.gradle.kts'],
    exceptionPatterns: [
        /Exception in thread/,
        /java\.lang\.\w+Exception/,
        /Caused by:/,
        /at\s+\S+\.\S+\(.+\.java:\d+\)/,
    ],
    stackFramePattern: /at\s+\S+\.\S+\(([^)]+\.java):(\d+)\)/,
};
exports.JAVA_CONFIG = JAVA_CONFIG;
//# sourceMappingURL=java.js.map