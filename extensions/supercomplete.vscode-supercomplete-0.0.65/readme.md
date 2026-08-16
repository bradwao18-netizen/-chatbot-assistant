# SuperComplete - Free AI Agentic Chat and Autocomplete

<br />

<p align="center">
  <img src="https://supercomplete.github.io/logo.png" alt="SuperComplete Logo" height="120">
</p>

### **SuperComplete is a AI Text Formatter and Free Agentic Coding for txt, http, xml, yaml, markdown, latex, tex etc in Visual Studio Code**

<div align="center" style="text-align:center;font-family: monospace; display: flex; align-items: center; justify-content: center; width: 100%; gap: 10px">
    <a href=""><img
            src="https://img.shields.io/visual-studio-marketplace/v/supercomplete.vscode-supercomplete?style=for-the-badge&color=CC0000" /></a>
    <a href=""><img
            src="https://img.shields.io/visual-studio-marketplace/i/supercomplete.vscode-supercomplete?style=for-the-badge&color=00CC00" /></a>
    <a href=""><img
            src="https://img.shields.io/visual-studio-marketplace/r/supercomplete.vscode-supercomplete?style=for-the-badge&color=0000CC" /></a>
</div>

---

![](https://supercomplete.github.io/demo.png)

## 🚀 Key Features

### 1. AI Document Formatting
- **Full Document Formatting**: Format entire documents with AI using the "SuperComplete: Format Document With AI" command
- **Code Style Enhancement**: Improves code readability and follows best practices
- **Any File Type**: Works with any file type, including Python, JavaScript, HTML, CSS, Plain Text etc.

### 2. Context-Aware Next Edit Autocomplete [Beta Version v0.0.X] [October 2025]
- **Real-time Suggestions**: Provides intelligent code completions as you type
- **Context Understanding**: Analyzes surrounding code to provide relevant suggestions
- **Hint Text Display**: Shows completions as subtle hint text that can be accepted with Tab
- **Smart Caching**: Caches completions to improve performance and reduce API calls

### 3. AI-Powered Code Completion
- **Intelligent Code Generation**: Generates code completions based on context
- **Start/Stop Control**: Toggle code completion on/off as needed
- **Cursor Position Triggering**: Automatically triggers suggestions when cursor position changes
- **Ghost Text Display**: Shows completions as ghost text that can be accepted or rejected

### 4. Agentic Coding Chat Interface
- **Integrated Chat Panel**: Accessible through the sidebar with a dedicated chat view
- **Codebase Context**: Chat understands your current workspace structure
- **Tool Integration**: Can interact with tools
- **Agent Mode**: Advanced mode that can perform actions on your codebase

### 5. Cytoscape Graph Visualization
- **Directory Tree Visualization**: Automatically generate Cytoscape graphs from your project structure
- **Interactive Graph Navigation**: Visualize your codebase as an interactive graph
- **Graph Customization**: Style nodes based on file types (workspace, directories, files)

## ⚙️ Requirements

- Internet connection for AI API access **[It's Free]**

## 📦 Installation

### From VS Code Marketplace
1. Open VS Code
2. Go to Extensions (`Ctrl+Shift+X`)
3. Search for "SuperComplete"
4. Click Install

## 🖥️ Usage

### Context-Aware Next Edit Autocomplete
As you type in any text file, SuperComplete will provide inline suggestions:

```
function calculateSum(a, b) {
  // Hint text appears here: return a + b;
}
```

### AI-Powered Code Completion
1. Use the "SuperComplete: Toggle Code Completion" command to enable/disable
2. Position your cursor where you want code completion
3. Wait for 300ms to see suggestions appear as ghost text
4. Press `Tab` to accept the suggestion or `Escape` to cancel

Example:
```
// Position cursor after the semicolon and wait for completion
const greeting = "Hello";

// Position cursor inside the function and wait for completion
function calculateSum(a, b) {
  // AI-generated completion will appear here
}
```

### Document Formatting
1. Open any document
2. Press `Ctrl+Shift+P` to open command palette
3. Type "SuperComplete: Format Document With AI"
4. Watch as your document gets intelligently formatted

### Agentic Coding Chat Interface
1. Click on the SuperComplete icon in the sidebar
2. Start chatting with the AI about your codebase
3. Use Agent mode for advanced file operations

### Cytoscape Graph Functions
The RealtimeAIManager now includes functions to generate and set initial graphs from directory structures:

- `generateInitialGraphFromDirectory()`: Creates a Cytoscape graph from the workspace directory tree
- `setInitialDirectoryGraph()`: Generates and sets the current graph to the directory-based structure
- `reset()`: Clears all persisted data including graphs, suggestions, and analysis history

For more details, see [Initial Graph Functions Documentation](https://github.com/supercomplete/supercomplete/blob/HEAD/../docs/initial-graph-functions.md).

## License

This project is licensed under the MIT License - see the [LICENSE](https://github.com/supercomplete/supercomplete/blob/HEAD/LICENSE) file for details.

## For more information or help

- [Email (supercomplete0@gmail.com)](mailto:supercomplete0@gmail.com)