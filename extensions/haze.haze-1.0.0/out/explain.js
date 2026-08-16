"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.explainException = explainException;
const vscode = require("vscode");
const exceptionParser_1 = require("./exceptionParser");
/**
 * Unified explain handler. Accepts text from selection, CodeLens, or terminal.
 * In .NET workspace, formats structured prompt; otherwise sends raw text.
 */
async function explainException(exceptionText, source, context) {
    const text = exceptionText.trim();
    if (!text) {
        vscode.window.showWarningMessage('Select the error or stack trace (or copy it), then run Explain with Haze. From the terminal: select the output, copy, then right‑click → Explain with Haze.');
        return;
    }
    const config = vscode.workspace.getConfiguration('haze');
    const baseUrl = (config.get('apiUrl') || 'https://www.haze.no').replace(/\/$/, '');
    const apiKey = config.get('apiKey') || '';
    // Format for AI: structured in .NET workspace, raw otherwise
    const payloadText = await (0, exceptionParser_1.formatExceptionForPrompt)(text);
    const url = `${baseUrl}/api/explain`;
    const headers = {
        'Content-Type': 'application/json',
        'X-Haze-Client': 'vscode-extension',
    };
    if (apiKey) {
        headers['X-API-Key'] = apiKey;
    }
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Haze',
        cancellable: false,
    }, async () => {
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers,
                body: JSON.stringify({ error: payloadText }),
            });
            if (res.status === 402) {
                const data = (await res.json().catch(() => ({})));
                const isAnonymous = data?.error === 'anonymous_limit_reached';
                const msg = data?.message || "You've hit the free limit.";
                const buttons = isAnonymous ? ['Open Haze', 'Open Settings'] : ['Open Haze'];
                vscode.window
                    .showErrorMessage(`Haze: ${msg} Sign up or add your API key for more.`, ...buttons)
                    .then((choice) => {
                    if (choice === 'Open Haze') {
                        vscode.env.openExternal(vscode.Uri.parse(baseUrl));
                    }
                    else if (choice === 'Open Settings') {
                        vscode.commands.executeCommand('workbench.action.openSettings', 'haze.apiKey');
                    }
                });
                return;
            }
            if (!res.ok) {
                const errText = await res.text();
                vscode.window.showErrorMessage(`Haze: Request failed (${res.status}). ${errText.slice(0, 100)}`);
                return;
            }
            const result = (await res.json());
            if (!result.whatsHappening || !result.likelyCause || !Array.isArray(result.nextSteps)) {
                vscode.window.showErrorMessage('Haze: Invalid response from API.');
                return;
            }
            let openFullUrl = baseUrl;
            try {
                const shareRes = await fetch(`${baseUrl}/api/share`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        whatsHappening: result.whatsHappening,
                        likelyCause: result.likelyCause,
                        nextSteps: result.nextSteps,
                        exampleFix: result.exampleFix ?? undefined,
                        relatedLinks: result.relatedLinks ?? undefined,
                        originalError: text,
                    }),
                });
                if (shareRes.status === 201) {
                    const shareData = (await shareRes.json());
                    if (shareData.id)
                        openFullUrl = `${baseUrl}/r/${shareData.id}`;
                }
            }
            catch {
                // Keep openFullUrl as baseUrl
            }
            showResultPanel(context, result, baseUrl, openFullUrl);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            vscode.window.showErrorMessage(`Haze: ${message}`);
        }
    });
}
function buildCopyableExplanation(result) {
    const lines = [
        "What's happening",
        result.whatsHappening,
        '',
        'Likely cause',
        result.likelyCause,
        '',
        'What to try next',
        ...result.nextSteps.map((s, i) => `${i + 1}. ${s}`),
    ];
    if (result.exampleFix && result.exampleFix.trim()) {
        lines.push('', 'Example fix', result.exampleFix.trim());
    }
    return lines.join('\n');
}
function showResultPanel(context, result, baseUrl, openFullUrl) {
    const fullUrl = openFullUrl ?? baseUrl;
    const copyableText = buildCopyableExplanation(result);
    const exampleFix = (result.exampleFix || '').trim();
    const canApplyFix = !!result.canApplyFix && exampleFix.length > 0;
    const panel = vscode.window.createWebviewPanel('hazeResult', 'Haze – Explanation', vscode.ViewColumn.Beside, { enableScripts: true });
    panel.webview.onDidReceiveMessage(async (message) => {
        if (message.command === 'copy') {
            await vscode.env.clipboard.writeText(copyableText);
            vscode.window.showInformationMessage('Haze: Explanation copied to clipboard.');
            return;
        }
        if (message.command === 'applyFix') {
            if (!canApplyFix) {
                vscode.window.showErrorMessage('Haze: Applying example fixes is only available on paid plans.');
                return;
            }
            if (!exampleFix) {
                vscode.window.showErrorMessage('Haze: No example fix available.');
                return;
            }
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showErrorMessage('Haze: Open a file and place the cursor where you want to insert the example fix.');
                return;
            }
            const selection = editor.selection;
            await editor.edit((edit) => {
                if (!selection.isEmpty) {
                    edit.replace(selection, exampleFix);
                }
                else {
                    edit.insert(selection.active, exampleFix);
                }
            });
            vscode.window.showInformationMessage('Haze: Inserted example fix. Review and adjust before running.');
        }
    }, undefined, context.subscriptions);
    const stepsHtml = result.nextSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('');
    const exampleFixHtml = result.exampleFix
        ? `<section><h3>Example fix</h3><pre><code>${escapeHtml(result.exampleFix)}</code></pre></section>`
        : '';
    const linksHtml = result.relatedLinks && result.relatedLinks.length > 0
        ? `<section><h3>Related links</h3><ul>${result.relatedLinks
            .slice(0, 5)
            .map((l) => `<li><a href="${escapeHtml(l.url)}" rel="noopener noreferrer">${escapeHtml(l.title)}</a></li>`)
            .join('')}</ul></section>`
        : '';
    panel.webview.html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); padding: 1rem; line-height: 1.5; color: var(--vscode-foreground); }
    h2 { font-size: 1.1rem; margin: 1rem 0 0.5rem; color: var(--vscode-foreground); }
    h3 { font-size: 1rem; margin: 0.75rem 0 0.35rem; }
    p { margin: 0.35rem 0; }
    ul, ol { margin: 0.35rem 0; padding-left: 1.25rem; }
    pre { background: var(--vscode-textBlockQuote-background); padding: 0.75rem; border-radius: 4px; overflow-x: auto; font-size: 0.9em; }
    code { font-family: var(--vscode-editor-font-family); }
    a { color: var(--vscode-textLink-foreground); }
    .open-full { margin-top: 1.25rem; }
    .actions { margin-top: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .actions button { padding: 0.35rem 0.75rem; font-size: 0.875rem; cursor: pointer; font-family: inherit; border-radius: 4px; border: 1px solid var(--vscode-button-border, transparent); background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
    .actions button:hover { background: var(--vscode-button-hoverBackground); }
  </style>
</head>
<body>
  <section>
    <h2>What's happening</h2>
    <p>${escapeHtml(result.whatsHappening)}</p>
  </section>
  <section>
    <h2>Likely cause</h2>
    <p>${escapeHtml(result.likelyCause)}</p>
  </section>
  <section>
    <h2>What to try next</h2>
    <ol>${stepsHtml}</ol>
  </section>
  ${exampleFixHtml}
  ${linksHtml}
  <div class="actions">
    <button id="copy-btn" type="button">Copy explanation</button>
    ${canApplyFix ? '<button id="apply-fix-btn" type="button">Insert example fix at cursor</button>' : ''}
  </div>
  <p class="open-full"><a href="${escapeHtml(fullUrl)}">Open full explanation on haze.no →</a></p>
  <script>
    (function() {
      var vscodeApi = acquireVsCodeApi();
      var copyBtn = document.getElementById('copy-btn');
      if (copyBtn) copyBtn.addEventListener('click', function() { vscodeApi.postMessage({ command: 'copy' }); });
      var applyBtn = document.getElementById('apply-fix-btn');
      if (applyBtn) applyBtn.addEventListener('click', function() { vscodeApi.postMessage({ command: 'applyFix' }); });
    })();
  </script>
</body>
</html>`;
}
function escapeHtml(s) {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
//# sourceMappingURL=explain.js.map