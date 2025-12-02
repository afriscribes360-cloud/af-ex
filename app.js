// ===== AUREX FLUX - Main Application =====
// A world-class offline code editor with intelligent features

// Application State
const AurexFlux = {
    version: '1.0.0',
    config: {
        theme: 'dark',
        fontSize: 14,
        tabSize: 4,
        wordWrap: true,
        autosave: true,
        autosaveInterval: 30000, // 30 seconds
        offlineMode: true
    },
    
    state: {
        currentProject: null,
        currentFile: null,
        unsavedChanges: false,
        fileTree: {},
        modules: [],
        snippets: {},
        templates: {},
        editor: null,
        selectedLanguage: 'javascript',
        fileSystemHandle: null,
        indexedDB: null,
        serviceWorker: null
    },
    
    // Initialize application
    async init() {
        console.log('🚀 Initializing AUREX FLUX...');
        
        // Show splash screen
        this.showSplashScreen();
        
        // Initialize core systems
        await this.initializeCore();
        await this.loadData();
        await this.initializeEditor();
        await this.initializeUI();
        
        // Hide splash screen
        setTimeout(() => {
            this.hideSplashScreen();
        }, 2000);
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Start autosave
        if (this.config.autosave) {
            this.startAutosave();
        }
        
        console.log('✅ AUREX FLUX initialized successfully!');
    },
    
    // Show splash screen
    showSplashScreen() {
        const splash = document.getElementById('splash-screen');
        const app = document.getElementById('app-container');
        splash.style.display = 'flex';
        app.style.display = 'none';
    },
    
    // Hide splash screen
    hideSplashScreen() {
        const splash = document.getElementById('splash-screen');
        const app = document.getElementById('app-container');
        splash.style.opacity = '0';
        setTimeout(() => {
            splash.style.display = 'none';
            app.style.display = 'flex';
        }, 500);
    },
    
    // Initialize core systems
    async initializeCore() {
        // Check for service worker
        if ('serviceWorker' in navigator) {
            try {
                this.state.serviceWorker = await navigator.serviceWorker.ready;
                console.log('✅ Service Worker active');
            } catch (error) {
                console.warn('⚠️ Service Worker not available');
            }
        }
        
        // Initialize IndexedDB
        await this.initIndexedDB();
        
        // Initialize File System Access API
        await this.initFileSystem();
        
        // Load configuration from localStorage
        this.loadConfig();
    },
    
    // Initialize IndexedDB
    async initIndexedDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('AurexFluxDB', 1);
            
            request.onerror = (event) => {
                console.error('❌ IndexedDB error:', event.target.error);
                reject(event.target.error);
            };
            
            request.onsuccess = (event) => {
                this.state.indexedDB = event.target.result;
                console.log('✅ IndexedDB initialized');
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create object stores
                if (!db.objectStoreNames.contains('projects')) {
                    db.createObjectStore('projects', { keyPath: 'id' });
                }
                
                if (!db.objectStoreNames.contains('files')) {
                    db.createObjectStore('files', { keyPath: 'path' });
                }
                
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }
                
                console.log('📦 IndexedDB schema created');
            };
        });
    },
    
    // Initialize File System Access API
    async initFileSystem() {
        if ('showDirectoryPicker' in window) {
            try {
                // Try to get existing permission
                const handles = await this.getDirectoryHandles();
                if (handles.length > 0) {
                    this.state.fileSystemHandle = handles[0];
                    console.log('✅ File System Access API available');
                }
            } catch (error) {
                console.log('⚠️ File System Access API not granted yet');
            }
        }
    },
    
    // Load configuration from localStorage
    loadConfig() {
        const savedConfig = localStorage.getItem('aurexFluxConfig');
        if (savedConfig) {
            this.config = { ...this.config, ...JSON.parse(savedConfig) };
        }
    },
    
    // Save configuration to localStorage
    saveConfig() {
        localStorage.setItem('aurexFluxConfig', JSON.stringify(this.config));
    },
    
    // Load all data (modules, snippets, templates)
    async loadData() {
        console.log('📂 Loading data...');
        
        // Load modules
        await this.loadModules();
        
        // Load snippets
        await this.loadSnippets();
        
        // Load templates
        await this.loadTemplates();
        
        // Load recent projects
        await this.loadRecentProjects();
    },
    
    // Load modules from modules/index.json
    async loadModules() {
        try {
            const response = await fetch('modules/index.json');
            if (!response.ok) throw new Error('Modules index not found');
            
            const data = await response.json();
            this.state.modules = data.modules || [];
            
            // Load individual module data
            for (const module of this.state.modules) {
                try {
                    const moduleResponse = await fetch(`modules/${module.id}/lessons.json`);
                    if (moduleResponse.ok) {
                        module.lessons = await moduleResponse.json();
                    }
                } catch (error) {
                    console.warn(`⚠️ Could not load module: ${module.id}`, error);
                }
            }
            
            console.log(`✅ Loaded ${this.state.modules.length} modules`);
            this.updateModulesUI();
        } catch (error) {
            console.warn('⚠️ Using default modules', error);
            // Create default modules
            this.state.modules = this.getDefaultModules();
            this.updateModulesUI();
        }
    },
    
    // Get default modules
    getDefaultModules() {
        return [
            {
                id: 'mechanics',
                name: 'Classical Mechanics',
                description: 'Learn about motion, forces, and energy',
                icon: 'fas fa-atom',
                lessons: 5
            },
            {
                id: 'electricity',
                name: 'Electricity & Magnetism',
                description: 'Study circuits, fields, and electromagnetic waves',
                icon: 'fas fa-bolt',
                lessons: 6
            },
            {
                id: 'programming',
                name: 'Programming Fundamentals',
                description: 'Master coding basics and algorithms',
                icon: 'fas fa-code',
                lessons: 8
            }
        ];
    },
    
    // Update modules UI
    updateModulesUI() {
        const modulesList = document.getElementById('modulesList');
        if (!modulesList) return;
        
        modulesList.innerHTML = '';
        
        this.state.modules.forEach(module => {
            const moduleElement = document.createElement('div');
            moduleElement.className = 'module-item';
            moduleElement.innerHTML = `
                <div class="flex-center" style="margin-bottom: 8px;">
                    <i class="${module.icon}" style="color: var(--flux-cyan); margin-right: 10px;"></i>
                    <h4>${module.name}</h4>
                </div>
                <p>${module.description}</p>
                <div class="flex-center" style="margin-top: 8px; color: var(--soft-grey); font-size: 12px;">
                    <i class="fas fa-book-open"></i>
                    <span style="margin-left: 5px;">${module.lessons || 0} lessons</span>
                </div>
            `;
            
            moduleElement.addEventListener('click', () => {
                this.openModule(module.id);
            });
            
            modulesList.appendChild(moduleElement);
        });
    },
    
    // Open a module
    openModule(moduleId) {
        const module = this.state.modules.find(m => m.id === moduleId);
        if (!module) return;
        
        // Update docs viewer
        const docsViewer = document.getElementById('docsViewer');
        docsViewer.innerHTML = `
            <h2>${module.name}</h2>
            <p>${module.description}</p>
            
            <div style="background: rgba(19, 239, 255, 0.1); border: 1px solid rgba(19, 239, 255, 0.3); 
                 border-radius: 8px; padding: 15px; margin: 20px 0;">
                <h3 style="color: var(--flux-cyan); margin-bottom: 10px;">
                    <i class="fas fa-info-circle"></i> Module Information
                </h3>
                <ul style="color: var(--text-white);">
                    <li><strong>Status:</strong> Available offline</li>
                    <li><strong>Lessons:</strong> ${module.lessons || 'Loading...'}</li>
                    <li><strong>Last Updated:</strong> Just now</li>
                </ul>
            </div>
            
            <h3>Available Lessons</h3>
            <div id="moduleLessons" style="margin-top: 15px;">
                <div class="loading" style="height: 100px;"></div>
            </div>
        `;
        
        // Load lessons
        this.loadModuleLessons(moduleId);
    },
    
    // Load module lessons
    async loadModuleLessons(moduleId) {
        try {
            const response = await fetch(`modules/${moduleId}/content/lesson1.md`);
            if (!response.ok) throw new Error('Lesson not found');
            
            const lessonContent = await response.text();
            const lessonsContainer = document.getElementById('moduleLessons');
            
            if (lessonsContainer) {
                lessonsContainer.innerHTML = `
                    <div style="background: rgba(255, 255, 255, 0.05); border-radius: 6px; padding: 15px; margin-bottom: 10px;">
                        <h4 style="color: var(--flux-blue1); margin-bottom: 10px;">
                            <i class="fas fa-play-circle"></i> Lesson 1: Introduction
                        </h4>
                        <p style="color: var(--soft-grey); margin-bottom: 10px;">
                            ${lessonContent.substring(0, 150)}...
                        </p>
                        <button class="btn-primary" style="padding: 8px 16px; font-size: 12px;">
                            Start Lesson
                        </button>
                    </div>
                    
                    <div style="background: rgba(255, 255, 255, 0.05); border-radius: 6px; padding: 15px; margin-bottom: 10px;">
                        <h4 style="color: var(--flux-blue1); margin-bottom: 10px;">
                            <i class="fas fa-lock"></i> Lesson 2: Advanced Concepts
                        </h4>
                        <p style="color: var(--soft-grey); margin-bottom: 10px;">
                            Complete Lesson 1 to unlock
                        </p>
                        <button class="btn-secondary" style="padding: 8px 16px; font-size: 12px;" disabled>
                            Locked
                        </button>
                    </div>
                `;
            }
        } catch (error) {
            console.warn('Could not load lessons:', error);
        }
    },
    
    // Load snippets from snippets/snippets.json
    async loadSnippets() {
        try {
            const response = await fetch('snippets/snippets.json');
            if (!response.ok) throw new Error('Snippets file not found');
            
            const data = await response.json();
            this.state.snippets = data;
            
            console.log(`✅ Loaded snippets for ${Object.keys(data).length} languages`);
            this.updateSnippetsUI();
        } catch (error) {
            console.warn('⚠️ Using default snippets', error);
            // Create default snippets
            this.state.snippets = this.getDefaultSnippets();
            this.updateSnippetsUI();
        }
    },
    
    // Get default snippets
    getDefaultSnippets() {
        return {
            "javascript": [
                {"trigger": "fn", "description": "Function declaration", "body": "function ${1:name}(${2:args}) {\n\t${0}\n}"},
                {"trigger": "cl", "description": "console.log", "body": "console.log(${1:value});"},
                {"trigger": "afn", "description": "Arrow function", "body": "const ${1:name} = (${2:args}) => {\n\t${0}\n};"},
                {"trigger": "imp", "description": "Import module", "body": "import ${1:module} from '${2:path}';"},
                {"trigger": "exp", "description": "Export default", "body": "export default ${1:name};"},
                {"trigger": "for", "description": "For loop", "body": "for (let ${1:i} = 0; ${1:i} < ${2:length}; ${1:i}++) {\n\t${0}\n}"},
                {"trigger": "fore", "description": "forEach loop", "body": "${1:array}.forEach((${2:item}) => {\n\t${0}\n});"},
                {"trigger": "if", "description": "If statement", "body": "if (${1:condition}) {\n\t${0}\n}"},
                {"trigger": "ife", "description": "If-else statement", "body": "if (${1:condition}) {\n\t${2}\n} else {\n\t${0}\n}"},
                {"trigger": "try", "description": "Try-catch block", "body": "try {\n\t${1}\n} catch (${2:error}) {\n\t${0}\n}"},
                {"trigger": "cls", "description": "Class declaration", "body": "class ${1:ClassName} {\n\tconstructor(${2:args}) {\n\t\t${0}\n\t}\n}"},
                {"trigger": "prom", "description": "Promise", "body": "new Promise((resolve, reject) => {\n\t${0}\n});"},
                {"trigger": "await", "description": "Async/await", "body": "const ${1:result} = await ${2:promise};"},
                {"trigger": "doc", "description": "JSDoc comment", "body": "/**\n * ${1:description}\n * @param {${2:type}} ${3:name}\n * @returns {${4:returnType}}\n */"},
                {"trigger": "comp", "description": "React component", "body": "const ${1:Component} = (${2:props}) => {\n\treturn (\n\t\t<div>\n\t\t\t${0}\n\t\t</div>\n\t);\n};"}
            ],
            "python": [
                {"trigger": "def", "description": "Function definition", "body": "def ${1:name}(${2:args}):\n\t${0}"},
                {"trigger": "for", "description": "For loop", "body": "for ${1:item} in ${2:iterable}:\n\t${0}"},
                {"trigger": "if", "description": "If statement", "body": "if ${1:condition}:\n\t${0}"},
                {"trigger": "ife", "description": "If-else statement", "body": "if ${1:condition}:\n\t${2}\nelse:\n\t${0}"},
                {"trigger": "try", "description": "Try-except block", "body": "try:\n\t${1}\nexcept ${2:Exception} as e:\n\t${0}"},
                {"trigger": "cls", "description": "Class definition", "body": "class ${1:ClassName}:\n\tdef __init__(self${2:, args}):\n\t\t${0}"},
                {"trigger": "imp", "description": "Import module", "body": "import ${1:module}"},
                {"trigger": "from", "description": "Import from module", "body": "from ${1:module} import ${2:name}"},
                {"trigger": "with", "description": "With statement", "body": "with ${1:expression} as ${2:variable}:\n\t${0}"},
                {"trigger": "lam", "description": "Lambda function", "body": "lambda ${1:x}: ${0}"},
                {"trigger": "doc", "description": "Docstring", "body": "\"\"\"\n${1:Description}\n\"\"\""},
                {"trigger": "listc", "description": "List comprehension", "body": "[${1:expression} for ${2:item} in ${3:iterable}${4: if condition}]"},
                {"trigger": "dictc", "description": "Dictionary comprehension", "body": "{${1:key}: ${2:value} for ${3:key}, ${4:value} in ${5:items}}"},
                {"trigger": "gen", "description": "Generator expression", "body": "(${1:expression} for ${2:item} in ${3:iterable}${4: if condition})"},
                {"trigger": "deco", "description": "Decorator", "body": "@${1:decorator}\ndef ${2:function}(${3:args}):\n\t${0}"}
            ],
            "java": [
                {"trigger": "main", "description": "Main method", "body": "public static void main(String[] args) {\n\t${0}\n}"},
                {"trigger": "sout", "description": "System.out.println", "body": "System.out.println(${1:message});"},
                {"trigger": "for", "description": "For loop", "body": "for (int ${1:i} = 0; ${1:i} < ${2:length}; ${1:i}++) {\n\t${0}\n}"},
                {"trigger": "fore", "description": "For-each loop", "body": "for (${1:type} ${2:item} : ${3:collection}) {\n\t${0}\n}"},
                {"trigger": "if", "description": "If statement", "body": "if (${1:condition}) {\n\t${0}\n}"},
                {"trigger": "cls", "description": "Class declaration", "body": "public class ${1:ClassName} {\n\t${0}\n}"},
                {"trigger": "meth", "description": "Method declaration", "body": "public ${1:void} ${2:methodName}(${3:args}) {\n\t${0}\n}"},
                {"trigger": "getset", "description": "Getter and Setter", "body": "public ${1:String} get${2:Property}() {\n\treturn ${3:property};\n}\n\npublic void set${2:Property}(${1:String} ${3:property}) {\n\tthis.${3:property} = ${3:property};\n}"}
            ],
            "c": [
                {"trigger": "main", "description": "Main function", "body": "int main(int argc, char *argv[]) {\n\t${0}\n\treturn 0;\n}"},
                {"trigger": "for", "description": "For loop", "body": "for (int ${1:i} = 0; ${1:i} < ${2:count}; ${1:i}++) {\n\t${0}\n}"},
                {"trigger": "if", "description": "If statement", "body": "if (${1:condition}) {\n\t${0}\n}"},
                {"trigger": "inc", "description": "#include", "body": "#include <${1:stdio}.h>"},
                {"trigger": "printf", "description": "printf statement", "body": "printf(\"${1:format}\"${2:, args});"}
            ],
            "cpp": [
                {"trigger": "main", "description": "Main function", "body": "int main(int argc, char *argv[]) {\n\t${0}\n\treturn 0;\n}"},
                {"trigger": "cout", "description": "std::cout", "body": "std::cout << ${1:message} << std::endl;"},
                {"trigger": "cls", "description": "Class declaration", "body": "class ${1:ClassName} {\npublic:\n\t${1:ClassName}();\n\t~${1:ClassName}();\n\nprivate:\n\t${0}\n};"}
            ],
            "html": [
                {"trigger": "html5", "description": "HTML5 template", "body": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n\t<meta charset=\"UTF-8\">\n\t<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n\t<title>${1:Document}</title>\n</head>\n<body>\n\t${0}\n</body>\n</html>"},
                {"trigger": "div", "description": "Div element", "body": "<div${1: id=\"${2}\" class=\"${3}\"}>\n\t${0}\n</div>"},
                {"trigger": "img", "description": "Image element", "body": "<img src=\"${1:source}\" alt=\"${2:description}\">"},
                {"trigger": "a", "description": "Anchor element", "body": "<a href=\"${1:url}\">${2:link text}</a>"},
                {"trigger": "ul", "description": "Unordered list", "body": "<ul>\n\t<li>${1:item}</li>\n\t${0}\n</ul>"},
                {"trigger": "table", "description": "Table", "body": "<table>\n\t<tr>\n\t\t<th>${1:header}</th>\n\t</tr>\n\t<tr>\n\t\t<td>${2:data}</td>\n\t</tr>\n</table>"}
            ],
            "css": [
                {"trigger": "center", "description": "Center element", "body": "display: flex;\njustify-content: center;\nalign-items: center;"},
                {"trigger": "grid", "description": "CSS Grid", "body": "display: grid;\ngrid-template-columns: repeat(${1:3}, 1fr);\ngap: ${2:1rem};"},
                {"trigger": "flex", "description": "Flexbox", "body": "display: flex;\nflex-direction: ${1:row};\njustify-content: ${2:center};\nalign-items: ${3:center};"},
                {"trigger": "anim", "description": "Animation", "body": "@keyframes ${1:name} {\n\t0% { ${2} }\n\t100% { ${3} }\n}"},
                {"trigger": "media", "description": "Media query", "body": "@media (${1:max-width: 768px}) {\n\t${0}\n}"}
            ],
            "php": [
                {"trigger": "php", "description": "PHP tags", "body": "<?php\n\n${0}\n\n?>"},
                {"trigger": "echo", "description": "Echo statement", "body": "echo ${1:'Hello World'};"},
                {"trigger": "if", "description": "If statement", "body": "if (${1:condition}) {\n\t${0}\n}"},
                {"trigger": "foreach", "description": "Foreach loop", "body": "foreach ($${1:array} as $${2:key} => $${3:value}) {\n\t${0}\n}"},
                {"trigger": "func", "description": "Function definition", "body": "function ${1:name}(${2:args}) {\n\t${0}\n}"}
            ]
        };
    },
    
    // Update snippets UI
    updateSnippetsUI() {
        const snippetsList = document.getElementById('snippetsList');
        if (!snippetsList) return;
        
        snippetsList.innerHTML = '';
        
        const language = this.state.selectedLanguage;
        const snippets = this.state.snippets[language] || [];
        
        if (snippets.length === 0) {
            snippetsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-code"></i>
                    <p>No snippets for ${language}</p>
                </div>
            `;
            return;
        }
        
        // Show only first 10 snippets
        snippets.slice(0, 10).forEach(snippet => {
            const snippetElement = document.createElement('div');
            snippetElement.className = 'snippet-item';
            snippetElement.innerHTML = `
                <div class="snippet-trigger">${snippet.trigger}</div>
                <div class="snippet-description">${snippet.description}</div>
            `;
            
            snippetElement.addEventListener('click', () => {
                this.insertSnippet(snippet);
            });
            
            snippetsList.appendChild(snippetElement);
        });
        
        if (snippets.length > 10) {
            const moreElement = document.createElement('div');
            moreElement.className = 'snippet-item';
            moreElement.style.textAlign = 'center';
            moreElement.innerHTML = `
                <div class="snippet-trigger" style="color: var(--soft-grey);">
                    +${snippets.length - 10} more snippets
                </div>
            `;
            snippetsList.appendChild(moreElement);
        }
    },
    
    // Insert a snippet into the editor
    insertSnippet(snippet) {
        if (!this.state.editor) return;
        
        const cursor = this.state.editor.getCursor();
        const transaction = this.state.editor.update({
            changes: {
                from: cursor,
                insert: snippet.body
            }
        });
        
        // Set unsaved changes
        this.state.unsavedChanges = true;
        this.updateSaveStatus();
        
        // Focus the editor
        this.state.editor.focus();
    },
    
    // Load templates
    async loadTemplates() {
        try {
            const response = await fetch('templates/templates.json');
            if (!response.ok) throw new Error('Templates file not found');
            
            const data = await response.json();
            this.state.templates = data;
            
            console.log(`✅ Loaded ${Object.keys(data).length} template categories`);
        } catch (error) {
            console.warn('⚠️ Using default templates', error);
            this.state.templates = this.getDefaultTemplates();
        }
    },
    
    // Get default templates
    getDefaultTemplates() {
        return {
            "javascript": [
                {
                    "name": "React App",
                    "description": "Simple React application",
                    "files": {
                        "index.js": "import React from 'react';\nimport ReactDOM from 'react-dom';\n\nfunction App() {\n  return (\n    <div>\n      <h1>Hello React!</h1>\n    </div>\n  );\n}\n\nReactDOM.render(<App />, document.getElementById('root'));",
                        "styles.css": "body {\n  margin: 0;\n  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',\n    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',\n    sans-serif;\n  -webkit-font-smoothing: antialiased;\n  -moz-osx-font-smoothing: grayscale;\n}"
                    }
                },
                {
                    "name": "Node.js Server",
                    "description": "Express.js server template",
                    "files": {
                        "server.js": "const express = require('express');\nconst app = express();\nconst port = 3000;\n\napp.get('/', (req, res) => {\n  res.send('Hello World!');\n});\n\napp.listen(port, () => {\n  console.log(`Server running at http://localhost:${port}`);\n});",
                        "package.json": '{\n  "name": "node-server",\n  "version": "1.0.0",\n  "dependencies": {\n    "express": "^4.18.2"\n  }\n}'
                    }
                }
            ],
            "python": [
                {
                    "name": "Flask Web App",
                    "description": "Simple Flask application",
                    "files": {
                        "app.py": "from flask import Flask\n\napp = Flask(__name__)\n\n@app.route('/')\ndef hello():\n    return 'Hello, World!'\n\nif __name__ == '__main__':\n    app.run(debug=True)",
                        "requirements.txt": "Flask==2.3.2"
                    }
                }
            ]
        };
    },
    
    // Load recent projects
    async loadRecentProjects() {
        try {
            const transaction = this.state.indexedDB.transaction(['projects'], 'readonly');
            const store = transaction.objectStore('projects');
            const request = store.getAll();
            
            request.onsuccess = (event) => {
                const projects = event.target.result;
                console.log(`📁 Found ${projects.length} recent projects`);
                // Update UI with recent projects
            };
        } catch (error) {
            console.warn('Could not load recent projects:', error);
        }
    },
    
    // Initialize CodeMirror editor
    async initializeEditor() {
        console.log('📝 Initializing CodeMirror editor...');
        
        const editorElement = document.getElementById('codeEditor');
        if (!editorElement) {
            console.error('❌ Editor element not found');
            return;
        }
        
        // Initialize CodeMirror
        this.state.editor = CodeMirror(editorElement, {
            value: `# Welcome to AUREX FLUX\n# The world-class offline code editor\n\n# Try these features:\n# 1. Type "def" + Tab for Python function\n# 2. Type "fn" + Tab for JavaScript function\n# 3. Type "for" + Tab for loop\n# 4. Save with Ctrl+S\n# 5. Search with Ctrl+F\n\n# This editor works 100% offline!\n# All your code stays on your device.\n\nprint("Hello AUREX FLUX!")`,
            mode: 'python',
            theme: 'dracula',
            lineNumbers: true,
            lineWrapping: this.config.wordWrap,
            indentUnit: this.config.tabSize,
            tabSize: this.config.tabSize,
            indentWithTabs: false,
            electricChars: true,
            autoCloseBrackets: true,
            autoCloseTags: true,
            matchBrackets: true,
            matchTags: true,
            showCursorWhenSelecting: true,
            styleActiveLine: true,
            extraKeys: this.getEditorKeymap(),
            hintOptions: {
                hint: this.snippetHint.bind(this),
                completeSingle: false
            }
        });
        
        // Set up editor events
        this.setupEditorEvents();
        
        // Update language status
        this.updateLanguageStatus();
        
        console.log('✅ CodeMirror editor initialized');
    },
    
    // Get editor keymap
    getEditorKeymap() {
        return {
            'Ctrl-S': () => this.saveFile(),
            'Cmd-S': () => this.saveFile(),
            'Ctrl-F': () => this.showFindDialog(),
            'Cmd-F': () => this.showFindDialog(),
            'Ctrl-H': () => this.showReplaceDialog(),
            'Cmd-H': () => this.showReplaceDialog(),
            'Ctrl-Enter': () => this.runCode(),
            'Cmd-Enter': () => this.runCode(),
            'Ctrl-Space': () => this.showSnippetHint(),
            'Cmd-Space': () => this.showSnippetHint(),
            'Ctrl-P': () => this.showCommandPalette(),
            'Cmd-P': () => this.showCommandPalette(),
            'Ctrl-Shift-P': () => this.showCommandPalette(),
            'Cmd-Shift-P': () => this.showCommandPalette(),
            'Ctrl-/': () => this.toggleComment(),
            'Cmd-/': () => this.toggleComment(),
            'Tab': () => this.handleTabKey(),
            'Shift-Tab': () => this.handleShiftTabKey()
        };
    },
    
    // Setup editor events
    setupEditorEvents() {
        if (!this.state.editor) return;
        
        // Track changes
        this.state.editor.on('change', () => {
            this.state.unsavedChanges = true;
            this.updateSaveStatus();
            this.updateLineColStatus();
        });
        
        // Track cursor position
        this.state.editor.on('cursorActivity', () => {
            this.updateLineColStatus();
        });
        
        // Handle snippet expansion
        this.state.editor.on('inputRead', (instance, change) => {
            if (change.text && change.text[0] === ' ') {
                return;
            }
            
            // Show autocomplete on certain triggers
            const cursor = instance.getCursor();
            const line = instance.getLine(cursor.line);
            const currentWord = this.getCurrentWord(instance, cursor);
            
            // Check if we should show snippet hints
            if (currentWord && this.state.snippets[this.state.selectedLanguage]) {
                const snippets = this.state.snippets[this.state.selectedLanguage];
                const matchingSnippet = snippets.find(s => s.trigger === currentWord);
                
                if (matchingSnippet) {
                    setTimeout(() => {
                        instance.showHint({completeSingle: false});
                    }, 100);
                }
            }
        });
    },
    
    // Get current word at cursor
    getCurrentWord(editor, cursor) {
        const line = editor.getLine(cursor.line);
        let start = cursor.ch;
        let end = cursor.ch;
        
        while (start > 0 && /\w/.test(line.charAt(start - 1))) start--;
        while (end < line.length && /\w/.test(line.charAt(end))) end++;
        
        return line.slice(start, end);
    },
    
    // Snippet hint function
    snippetHint(editor) {
        const cursor = editor.getCursor();
        const line = editor.getLine(cursor.line);
        const currentWord = this.getCurrentWord(editor, cursor);
        
        if (!currentWord || !this.state.snippets[this.state.selectedLanguage]) {
            return null;
        }
        
        const snippets = this.state.snippets[this.state.selectedLanguage];
        const matchingSnippets = snippets.filter(s => 
            s.trigger.startsWith(currentWord) || 
            s.description.toLowerCase().includes(currentWord.toLowerCase())
        );
        
        if (matchingSnippets.length === 0) {
            return null;
        }
        
        return {
            list: matchingSnippets.map(snippet => ({
                text: snippet.trigger,
                displayText: `${snippet.trigger} - ${snippet.description}`,
                render: (element, self, data) => {
                    element.innerHTML = `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <strong style="color: var(--flux-cyan);">${snippet.trigger}</strong>
                                <span style="color: var(--soft-grey); margin-left: 10px;">${snippet.description}</span>
                            </div>
                            <div style="font-size: 11px; color: var(--soft-grey);">
                                <i class="fas fa-code"></i> Snippet
                            </div>
                        </div>
                    `;
                },
                hint: (editor, data) => {
                    const cursor = editor.getCursor();
                    const start = {
                        line: cursor.line,
                        ch: cursor.ch - currentWord.length
                    };
                    
                    editor.replaceRange(snippet.body, start, cursor);
                    
                    // Move cursor to first tab stop
                    const body = snippet.body;
                    const firstTabStop = body.indexOf('${1:');
                    if (firstTabStop !== -1) {
                        const endOfTabStop = body.indexOf('}', firstTabStop);
                        const tabStopLength = endOfTabStop - firstTabStop - 4;
                        const newCursor = {
                            line: cursor.line,
                            ch: start.ch + firstTabStop + 4
                        };
                        editor.setSelection(newCursor, {
                            line: newCursor.line,
                            ch: newCursor.ch + tabStopLength
                        });
                    }
                }
            })),
            from: { line: cursor.line, ch: cursor.ch - currentWord.length },
            to: cursor
        };
    },
    
    // Show snippet hint
    showSnippetHint() {
        if (this.state.editor) {
            this.state.editor.showHint({completeSingle: false});
        }
    },
    
    // Update language status
    updateLanguageStatus() {
        const languageStatus = document.getElementById('languageStatus');
        const languageSelector = document.getElementById('languageSelector');
        
        if (languageStatus) {
            languageStatus.textContent = this.state.selectedLanguage.charAt(0).toUpperCase() + 
                                        this.state.selectedLanguage.slice(1);
        }
        
        if (languageSelector) {
            languageSelector.value = this.state.selectedLanguage;
        }
    },
    
    // Update line/col status
    updateLineColStatus() {
        if (!this.state.editor) return;
        
        const lineColStatus = document.getElementById('lineColStatus');
        const cursor = this.state.editor.getCursor();
        
        if (lineColStatus) {
            lineColStatus.textContent = `Ln ${cursor.line + 1}, Col ${cursor.ch + 1}`;
        }
    },
    
    // Update save status
    updateSaveStatus() {
        const saveStatus = document.getElementById('saveStatus');
        if (!saveStatus) return;
        
        if (this.state.unsavedChanges) {
            saveStatus.className = 'save-status unsaved';
            saveStatus.textContent = '●';
            saveStatus.title = 'Unsaved changes';
        } else {
            saveStatus.className = 'save-status saved';
            saveStatus.textContent = '✓';
            saveStatus.title = 'All changes saved';
        }
    },
    
    // Initialize UI components
    async initializeUI() {
        console.log('🎨 Initializing UI...');
        
        // Set up file tree
        this.initializeFileTree();
        
        // Set up language selector
        this.setupLanguageSelector();
        
        // Set up panel tabs
        this.setupPanelTabs();
        
        // Update status
        this.updateLineColStatus();
        this.updateSaveStatus();
        
        console.log('✅ UI initialized');
    },
    
    // Initialize file tree
    initializeFileTree() {
        const fileTree = document.getElementById('fileTree');
        if (!fileTree) return;
        
        // Create default file structure
        const treeData = {
            name: 'projects',
            type: 'folder',
            children: [
                {
                    name: 'sample-project',
                    type: 'folder',
                    children: [
                        { name: 'README.md', type: 'file' },
                        { name: 'index.js', type: 'file' },
                        { name: 'styles.css', type: 'file' }
                    ]
                },
                { name: 'new-project', type: 'folder', children: [] }
            ]
        };
        
        this.state.fileTree = treeData;
        this.renderFileTree(fileTree, treeData);
    },
    
    // Render file tree
    renderFileTree(container, node, level = 0) {
        const item = document.createElement('div');
        item.className = 'tree-item';
        item.style.paddingLeft = `${level * 20 + 10}px`;
        
        if (node.type === 'folder') {
            item.innerHTML = `
                <i class="fas fa-folder${node.open ? '-open' : ''}"></i>
                <span class="tree-item-name">${node.name}</span>
                <i class="fas fa-chevron-${node.open ? 'down' : 'right'}" style="font-size: 10px;"></i>
            `;
            
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                node.open = !node.open;
                this.renderFileTree(container, node, level);
            });
            
            container.appendChild(item);
            
            if (node.open && node.children) {
                node.children.forEach(child => {
                    this.renderFileTree(container, child, level + 1);
                });
            }
        } else {
            item.innerHTML = `
                <i class="fas fa-file${this.getFileIcon(node.name)}"></i>
                <span class="tree-item-name">${node.name}</span>
            `;
            
            item.addEventListener('click', () => {
                this.openFile(node);
            });
            
            container.appendChild(item);
        }
    },
    
    // Get file icon based on extension
    getFileIcon(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const icons = {
            'js': '-code',
            'py': '-python',
            'java': '-coffee',
            'c': '-c',
            'cpp': '-c',
            'h': '-c',
            'html': '-html5',
            'css': '-css3-alt',
            'php': '-php',
            'md': '-markdown',
            'json': '-file-code',
            'txt': '-file-alt',
            'pdf': '-file-pdf'
        };
        return icons[ext] || '-alt';
    },
    
    // Open a file
    async openFile(fileNode) {
        console.log(`📂 Opening file: ${fileNode.name}`);
        
        // Update current file
        this.state.currentFile = fileNode;
        
        // Update editor tab
        this.updateEditorTab(fileNode);
        
        // Load file content (in real app, this would load from storage)
        const content = await this.loadFileContent(fileNode);
        
        // Update editor
        if (this.state.editor && content !== null) {
            this.state.editor.setValue(content);
            
            // Set language based on file extension
            const language = this.getLanguageFromExtension(fileNode.name);
            this.state.selectedLanguage = language;
            this.state.editor.setOption('mode', language);
            this.updateLanguageStatus();
            this.updateSnippetsUI();
            
            // Clear unsaved changes
            this.state.unsavedChanges = false;
            this.updateSaveStatus();
        }
    },
    
    // Load file content (simulated)
    async loadFileContent(fileNode) {
        // In a real implementation, this would load from IndexedDB or File System API
        // For now, return sample content based on file type
        
        const ext = fileNode.name.split('.').pop().toLowerCase();
        
        switch(ext) {
            case 'js':
                return `// ${fileNode.name}\n// JavaScript file in AUREX FLUX\n\nfunction greet(name) {\n    return \`Hello \${name}, welcome to AUREX FLUX!\`;\n}\n\nconsole.log(greet("Developer"));`;
            case 'py':
                return `# ${fileNode.name}\n# Python file in AUREX FLUX\n\ndef calculate_fibonacci(n):\n    if n <= 1:\n        return n\n    \n    a, b = 0, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b\n\nprint(f"Fibonacci of 10: {calculate_fibonacci(10)}")`;
            case 'html':
                return `<!DOCTYPE html>\n<!-- ${fileNode.name} -->\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>AUREX FLUX Project</title>\n    <link rel="stylesheet" href="styles.css">\n</head>\n<body>\n    <h1>Welcome to AUREX FLUX</h1>\n    <p>Edit this HTML file to get started.</p>\n    <script src="index.js"></script>\n</body>\n</html>`;
            case 'css':
                return `/* ${fileNode.name} */\n/* AUREX FLUX Styles */\n\n:root {\n    --primary-color: #00A9F4;\n    --secondary-color: #0079D3;\n    --accent-color: #13EFFF;\n}\n\nbody {\n    margin: 0;\n    padding: 20px;\n    font-family: 'Inter', sans-serif;\n    background-color: #0B0F16;\n    color: #F2F2F2;\n}\n\nh1 {\n    color: var(--accent-color);\n    border-bottom: 2px solid var(--primary-color);\n    padding-bottom: 10px;\n}`;
            case 'md':
                return `# ${fileNode.name}\n\nThis is a Markdown file in AUREX FLUX.\n\n## Features\n\n- **Offline editing**: Works without internet\n- **Syntax highlighting**: For 7+ languages\n- **Snippet support**: Code templates\n- **AI assistance**: Smart code suggestions\n\n## Code Example\n\n\`\`\`javascript\nfunction example() {\n    console.log("Hello AUREX FLUX!");\n}\n\`\`\``;
            default:
                return `// ${fileNode.name}\n// Edit this file in AUREX FLUX\n\n// This editor supports multiple languages:\n// JavaScript, Python, Java, C, C++, HTML, CSS, PHP\n\n// Try using snippets for faster coding!`;
        }
    },
    
    // Get language from file extension
    getLanguageFromExtension(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const languageMap = {
            'js': 'javascript',
            'py': 'python',
            'java': 'text/x-java',
            'c': 'text/x-csrc',
            'cpp': 'text/x-c++src',
            'h': 'text/x-csrc',
            'hpp': 'text/x-c++src',
            'html': 'htmlmixed',
            'htm': 'htmlmixed',
            'css': 'css',
            'php': 'php',
            'md': 'markdown',
            'txt': 'plaintext',
            'json': 'application/json',
            'xml': 'xml'
        };
        return languageMap[ext] || 'plaintext';
    },
    
    // Update editor tab
    updateEditorTab(fileNode) {
        const editorTabs = document.getElementById('editorTabs');
        if (!editorTabs) return;
        
        // Check if tab already exists
        const existingTab = editorTabs.querySelector(`[data-file="${fileNode.name}"]`);
        
        if (existingTab) {
            // Activate existing tab
            editorTabs.querySelectorAll('.tab').forEach(tab => {
                tab.classList.remove('active');
            });
            existingTab.classList.add('active');
        } else {
            // Create new tab
            const tab = document.createElement('div');
            tab.className = 'tab active';
            tab.dataset.file = fileNode.name;
            tab.innerHTML = `
                <i class="fas fa-file${this.getFileIcon(fileNode.name)}"></i>
                <span>${fileNode.name}</span>
                <button class="tab-close">&times;</button>
            `;
            
            // Add close functionality
            const closeBtn = tab.querySelector('.tab-close');
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.closeTab(fileNode.name);
            });
            
            // Add click functionality
            tab.addEventListener('click', () => {
                this.activateTab(fileNode.name);
            });
            
            editorTabs.appendChild(tab);
        }
    },
    
    // Activate tab
    activateTab(filename) {
        const editorTabs = document.getElementById('editorTabs');
        if (!editorTabs) return;
        
        editorTabs.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.file === filename) {
                tab.classList.add('active');
                // Load the file
                const fileNode = this.findFileInTree(filename);
                if (fileNode) {
                    this.openFile(fileNode);
                }
            }
        });
    },
    
    // Close tab
    closeTab(filename) {
        const editorTabs = document.getElementById('editorTabs');
        if (!editorTabs) return;
        
        const tab = editorTabs.querySelector(`[data-file="${filename}"]`);
        if (tab) {
            tab.remove();
            
            // If this was the active tab, activate another one
            if (tab.classList.contains('active')) {
                const remainingTab = editorTabs.querySelector('.tab');
                if (remainingTab) {
                    this.activateTab(remainingTab.dataset.file);
                } else {
                    // No tabs left, show welcome
                    this.showWelcome();
                }
            }
        }
    },
    
    // Find file in tree
    findFileInTree(filename, node = this.state.fileTree) {
        if (node.name === filename && node.type === 'file') {
            return node;
        }
        
        if (node.children) {
            for (const child of node.children) {
                const found = this.findFileInTree(filename, child);
                if (found) return found;
            }
        }
        
        return null;
    },
    
    // Show welcome screen
    showWelcome() {
        // Update editor with welcome content
        if (this.state.editor) {
            this.state.editor.setValue(`# Welcome to AUREX FLUX\n# The world-class offline code editor\n\n# Features:\n# • 100% Offline Operation\n# • 7+ Programming Languages\n# • Smart Snippets\n# • Code Completion\n# • File System Integration\n# • Learning Modules\n# • Project Templates\n\n# Getting Started:\n# 1. Create a new file (Ctrl+N)\n# 2. Try snippets (Ctrl+Space)\n# 3. Save your work (Ctrl+S)\n# 4. Explore learning modules\n\n# Happy coding! 🚀`);
            this.state.selectedLanguage = 'python';
            this.state.editor.setOption('mode', 'python');
            this.updateLanguageStatus();
            this.updateSnippetsUI();
        }
    },
    
    // Setup language selector
    setupLanguageSelector() {
        const languageSelector = document.getElementById('languageSelector');
        if (!languageSelector) return;
        
        languageSelector.addEventListener('change', (e) => {
            const language = e.target.value;
            this.state.selectedLanguage = language;
            
            if (this.state.editor) {
                this.state.editor.setOption('mode', language);
            }
            
            this.updateLanguageStatus();
            this.updateSnippetsUI();
        });
    },
    
    // Setup panel tabs
    setupPanelTabs() {
        const panelTabs = document.querySelectorAll('.panel-tab');
        panelTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const panel = tab.dataset.panel;
                
                // Update active tab
                panelTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Show corresponding panel
                document.querySelectorAll('.panel-section').forEach(section => {
                    section.classList.remove('active');
                });
                
                const panelSection = document.getElementById(`${panel}Panel`);
                if (panelSection) {
                    panelSection.classList.add('active');
                }
            });
        });
    },
    
    // Setup event listeners
    setupEventListeners() {
        console.log('🎯 Setting up event listeners...');
        
        // Menu toggle
        const menuToggle = document.getElementById('menuToggle');
        if (menuToggle) {
            menuToggle.addEventListener('click', () => {
                const sidebar = document.getElementById('sidebar');
                sidebar.classList.toggle('collapsed');
            });
        }
        
        // Save button
        const saveBtn = document.getElementById('saveBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveFile());
        }
        
        // Export button
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportProject());
        }
        
        // New file button
        const newFileBtn = document.getElementById('newFileBtn');
        if (newFileBtn) {
            newFileBtn.addEventListener('click', () => this.showNewFileModal());
        }
        
        // New folder button
        const newFolderBtn = document.getElementById('newFolderBtn');
        if (newFolderBtn) {
            newFolderBtn.addEventListener('click', () => this.createNewFolder());
        }
        
        // Refresh explorer button
        const refreshExplorerBtn = document.getElementById('refreshExplorerBtn');
        if (refreshExplorerBtn) {
            refreshExplorerBtn.addEventListener('click', () => this.refreshFileTree());
        }
        
        // AI send button
        const aiSendBtn = document.getElementById('aiSendBtn');
        const aiInput = document.getElementById('aiInput');
        
        if (aiSendBtn && aiInput) {
            const sendAiMessage = () => {
                const message = aiInput.value.trim();
                if (!message) return;
                
                this.sendAiMessage(message);
                aiInput.value = '';
            };
            
            aiSendBtn.addEventListener('click', sendAiMessage);
            aiInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    sendAiMessage();
                }
            });
        }
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Save: Ctrl+S or Cmd+S
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.saveFile();
            }
            
            // New file: Ctrl+N or Cmd+N
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.showNewFileModal();
            }
            
            // Find: Ctrl+F or Cmd+F
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault();
                this.showFindDialog();
            }
            
            // Command palette: Ctrl+Shift+P or Cmd+Shift+P
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'p') {
                e.preventDefault();
                this.showCommandPalette();
            }
        });
        
        console.log('✅ Event listeners set up');
    },
    
    // Show new file modal
    showNewFileModal() {
        const modal = document.getElementById('newFileModal');
        const newFileName = document.getElementById('newFileName');
        const createBtn = document.getElementById('createNewFile');
        const cancelBtn = document.getElementById('cancelNewFile');
        
        if (!modal || !newFileName || !createBtn || !cancelBtn) return;
        
        newFileName.value = 'newfile.js';
        modal.style.display = 'flex';
        
        // Focus the input
        setTimeout(() => {
            newFileName.focus();
            newFileName.select();
        }, 100);
        
        // Create button handler
        const createHandler = () => {
            const filename = newFileName.value.trim();
            if (filename) {
                this.createNewFile(filename);
                modal.style.display = 'none';
            }
        };
        
        // Cancel button handler
        const cancelHandler = () => {
            modal.style.display = 'none';
        };
        
        // Update event listeners
        createBtn.onclick = createHandler;
        cancelBtn.onclick = cancelHandler;
        
        // Enter key to create
        newFileName.onkeypress = (e) => {
            if (e.key === 'Enter') {
                createHandler();
            }
        };
        
        // Escape key to cancel
        newFileName.onkeydown = (e) => {
            if (e.key === 'Escape') {
                cancelHandler();
            }
        };
    },
    
    // Create new file
    createNewFile(filename) {
        console.log(`📄 Creating new file: ${filename}`);
        
        // Add to file tree
        const newFile = {
            name: filename,
            type: 'file',
            path: `/${filename}`
        };
        
        // Find the current folder (for simplicity, add to root)
        if (this.state.fileTree && this.state.fileTree.children) {
            this.state.fileTree.children[0].children.push(newFile);
            
            // Refresh file tree
            this.refreshFileTree();
            
            // Open the new file
            this.openFile(newFile);
        }
    },
    
    // Create new folder
    createNewFolder() {
        const folderName = prompt('Enter folder name:', 'new-folder');
        if (!folderName) return;
        
        console.log(`📁 Creating new folder: ${folderName}`);
        
        const newFolder = {
            name: folderName,
            type: 'folder',
            children: [],
            open: true
        };
        
        // Add to file tree
        if (this.state.fileTree && this.state.fileTree.children) {
            this.state.fileTree.children.push(newFolder);
            this.refreshFileTree();
        }
    },
    
    // Refresh file tree
    refreshFileTree() {
        const fileTree = document.getElementById('fileTree');
        if (!fileTree) return;
        
        fileTree.innerHTML = '';
        this.renderFileTree(fileTree, this.state.fileTree);
    },
    
    // Save file
    async saveFile() {
        if (!this.state.editor || !this.state.currentFile) {
            console.log('❌ No file to save');
            return;
        }
        
        console.log(`💾 Saving file: ${this.state.currentFile.name}`);
        
        const content = this.state.editor.getValue();
        const file = this.state.currentFile;
        
        try {
            // Try File System Access API first
            if (this.state.fileSystemHandle) {
                await this.saveWithFileSystemAPI(file.name, content);
            } else {
                // Fallback to IndexedDB
                await this.saveToIndexedDB(file.name, content);
            }
            
            // Mark as saved
            this.state.unsavedChanges = false;
            this.updateSaveStatus();
            
            // Show success message
            this.showToast('File saved successfully', 'success');
            
            console.log('✅ File saved');
        } catch (error) {
            console.error('❌ Error saving file:', error);
            this.showToast('Error saving file', 'error');
        }
    },
    
    // Save with File System Access API
    async saveWithFileSystemAPI(filename, content) {
        if (!this.state.fileSystemHandle) {
            // Request directory access
            try {
                this.state.fileSystemHandle = await window.showDirectoryPicker();
            } catch (error) {
                console.warn('User cancelled directory picker');
                throw error;
            }
        }
        
        // Create or get file handle
        const fileHandle = await this.state.fileSystemHandle.getFileHandle(filename, { create: true });
        
        // Create writable stream
        const writable = await fileHandle.createWritable();
        
        // Write content
        await writable.write(content);
        
        // Close the file
        await writable.close();
    },
    
    // Save to IndexedDB
    async saveToIndexedDB(filename, content) {
        return new Promise((resolve, reject) => {
            const transaction = this.state.indexedDB.transaction(['files'], 'readwrite');
            const store = transaction.objectStore('files');
            
            const fileRecord = {
                path: filename,
                content: content,
                lastModified: Date.now(),
                size: content.length
            };
            
            const request = store.put(fileRecord);
            
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },
    
    // Export project
    async exportProject() {
        console.log('📤 Exporting project...');
        
        try {
            // Get all files from current project
            const files = this.collectProjectFiles();
            
            // Create ZIP file
            const zip = new JSZip();
            
            // Add each file to ZIP
            for (const file of files) {
                const content = await this.loadFileContent(file);
                if (content !== null) {
                    zip.file(file.name, content);
                }
            }
            
            // Generate ZIP blob
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            
            // Create download link
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `aurex-flux-project-${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('Project exported successfully', 'success');
            console.log('✅ Project exported');
        } catch (error) {
            console.error('❌ Error exporting project:', error);
            this.showToast('Error exporting project', 'error');
        }
    },
    
    // Collect project files
    collectProjectFiles() {
        const files = [];
        
        const collect = (node) => {
            if (node.type === 'file') {
                files.push(node);
            } else if (node.children) {
                node.children.forEach(collect);
            }
        };
        
        if (this.state.fileTree && this.state.fileTree.children) {
            this.state.fileTree.children.forEach(collect);
        }
        
        return files;
    },
    
    // Show find dialog
    showFindDialog() {
        if (this.state.editor) {
            CodeMirror.commands.find(this.state.editor);
        }
    },
    
    // Show replace dialog
    showReplaceDialog() {
        if (this.state.editor) {
            CodeMirror.commands.replace(this.state.editor);
        }
    },
    
    // Run code
    runCode() {
        if (!this.state.editor) return;
        
        const code = this.state.editor.getValue();
        const language = this.state.selectedLanguage;
        
        console.log(`🚀 Running ${language} code...`);
        
        // Update output panel
        const outputPanel = document.getElementById('outputContent');
        if (outputPanel) {
            outputPanel.textContent = `Running ${language} code...\n\n`;
            
            // Simulate code execution (in a real app, this would use WebAssembly or other runtime)
            setTimeout(() => {
                outputPanel.textContent += `Code executed successfully!\n`;
                outputPanel.textContent += `Language: ${language}\n`;
                outputPanel.textContent += `Lines: ${code.split('\\n').length}\n`;
                outputPanel.textContent += `Characters: ${code.length}\n\n`;
                outputPanel.textContent += `Output would appear here in full implementation.\n`;
            }, 500);
        }
        
        // Show output panel
        const outputTab = document.querySelector('[data-panel="output"]');
        if (outputTab) {
            outputTab.click();
        }
    },
    
    // Show command palette
    showCommandPalette() {
        const commandPalette = document.getElementById('commandPalette');
        const input = commandPalette.querySelector('input');
        
        if (commandPalette && input) {
            // Show and focus
            commandPalette.style.display = 'flex';
            input.disabled = false;
            input.focus();
            
            // Handle input
            const handleInput = (e) => {
                if (e.key === 'Escape') {
                    commandPalette.style.display = 'none';
                    input.value = '';
                    input.disabled = true;
                } else if (e.key === 'Enter') {
                    const command = input.value.trim();
                    this.executeCommand(command);
                    commandPalette.style.display = 'none';
                    input.value = '';
                    input.disabled = true;
                }
            };
            
            input.onkeydown = handleInput;
        }
    },
    
    // Execute command
    executeCommand(command) {
        console.log(`⚡ Executing command: ${command}`);
        
        // Simple command routing
        const cmd = command.toLowerCase();
        
        if (cmd.includes('new file')) {
            this.showNewFileModal();
        } else if (cmd.includes('save')) {
            this.saveFile();
        } else if (cmd.includes('run')) {
            this.runCode();
        } else if (cmd.includes('theme')) {
            this.toggleTheme();
        } else if (cmd.includes('export')) {
            this.exportProject();
        } else {
            this.showToast(`Command not found: ${command}`, 'warning');
        }
    },
    
    // Toggle comment
    toggleComment() {
        if (this.state.editor) {
            CodeMirror.commands.toggleComment(this.state.editor);
        }
    },
    
    // Handle Tab key
    handleTabKey() {
        if (this.state.editor) {
            // If there's a selection, indent
            if (!this.state.editor.somethingSelected()) {
                // Insert spaces
                this.state.editor.replaceSelection(' '.repeat(this.config.tabSize));
            } else {
                // Indent selection
                CodeMirror.commands.indentMore(this.state.editor);
            }
            return true;
        }
        return false;
    },
    
    // Handle Shift+Tab key
    handleShiftTabKey() {
        if (this.state.editor) {
            CodeMirror.commands.indentLess(this.state.editor);
            return true;
        }
        return false;
    },
    
    // Send AI message
    sendAiMessage(message) {
        const aiChat = document.getElementById('aiChat');
        if (!aiChat) return;
        
        // Add user message
        const userMessage = document.createElement('div');
        userMessage.className = 'ai-message user';
        userMessage.innerHTML = `
            <div class="message-content">${message}</div>
        `;
        aiChat.appendChild(userMessage);
        
        // Scroll to bottom
        aiChat.scrollTop = aiChat.scrollHeight;
        
        // Simulate AI thinking
        setTimeout(() => {
            const response = this.generateAIResponse(message);
            
            // Add AI response
            const aiMessage = document.createElement('div');
            aiMessage.className = 'ai-message assistant';
            aiMessage.innerHTML = `
                <div class="message-content">${response}</div>
            `;
            aiChat.appendChild(aiMessage);
            
            // Scroll to bottom
            aiChat.scrollTop = aiChat.scrollHeight;
        }, 1000);
    },
    
    // Generate AI response (simulated offline AI)
    generateAIResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Simple keyword matching for common questions
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
            return "Hello! I'm your AUREX AI assistant. I can help you with code suggestions, debugging tips, and learning resources. What would you like to know?";
        } else if (lowerMessage.includes('function') || lowerMessage.includes('def')) {
            return "Here's how to write a function in different languages:\n\n**Python:**\n```python\ndef function_name(args):\n    # code here\n    return result\n```\n\n**JavaScript:**\n```javascript\nfunction functionName(args) {\n    // code here\n    return result;\n}\n```\n\n**Java:**\n```java\npublic returnType methodName(args) {\n    // code here\n    return value;\n}\n```";
        } else if (lowerMessage.includes('loop') || lowerMessage.includes('for')) {
            return "Here are loop examples:\n\n**Python for loop:**\n```python\nfor item in collection:\n    print(item)\n```\n\n**JavaScript for loop:**\n```javascript\nfor (let i = 0; i < array.length; i++) {\n    console.log(array[i]);\n}\n```\n\n**C for loop:**\n```c\nfor (int i = 0; i < n; i++) {\n    printf(\"%d\\n\", i);\n}\n```";
        } else if (lowerMessage.includes('save') || lowerMessage.includes('file')) {
            return "To save your file:\n1. Click the Save button in the top right\n2. Or press **Ctrl+S** (Windows/Linux) or **Cmd+S** (Mac)\n3. The save status indicator will turn green (✓) when saved\n\nYour files are stored locally on your device for complete privacy.";
        } else if (lowerMessage.includes('snippet') || lowerMessage.includes('template')) {
            return "Snippets are code templates that you can insert quickly:\n\n1. Type the snippet trigger (like 'fn' for function)\n2. Press **Ctrl+Space** to see suggestions\n3. Press **Tab** to expand the snippet\n4. Use **Tab** to jump between placeholders\n\nYou can find available snippets in the Snippets panel on the left.";
        } else {
            return "I understand you're asking about: \"" + message + "\"\n\nAs an offline AI, I can help with:\n- Code syntax and examples\n- Debugging tips\n- Learning resources\n- Editor features\n\nTry asking about specific programming concepts or how to use AUREX FLUX features!";
        }
    },
    
    // Show toast notification
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${this.getToastIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        // Add styles
        toast.style.position = 'fixed';
        toast.style.bottom = '20px';
        toast.style.right = '20px';
        toast.style.background = this.getToastColor(type);
        toast.style.color = 'white';
        toast.style.padding = '12px 20px';
        toast.style.borderRadius = '6px';
        toast.style.display = 'flex';
        toast.style.alignItems = 'center';
        toast.style.gap = '10px';
        toast.style.zIndex = '9999';
        toast.style.boxShadow = 'var(--shadow-lg)';
        toast.style.animation = 'slideIn 0.3s ease';
        
        document.body.appendChild(toast);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
        
        // Add animations
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    },
    
    // Get toast icon
    getToastIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    },
    
    // Get toast color
    getToastColor(type) {
        const colors = {
            'success': 'var(--success)',
            'error': 'var(--error)',
            'warning': 'var(--warning)',
            'info': 'var(--flux-blue1)'
        };
        return colors[type] || 'var(--flux-blue1)';
    },
    
    // Toggle theme
    toggleTheme() {
        this.config.theme = this.config.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', this.config.theme);
        this.saveConfig();
        this.showToast(`Switched to ${this.config.theme} theme`, 'info');
    },
    
    // Start autosave
    startAutosave() {
        setInterval(() => {
            if (this.state.unsavedChanges && this.config.autosave) {
                console.log('💾 Auto-saving...');
                this.saveFile();
            }
        }, this.config.autosaveInterval);
    },
    
    // Get directory handles from storage
    async getDirectoryHandles() {
        const handles = [];
        try {
            const handleString = localStorage.getItem('directoryHandles');
            if (handleString) {
                const handleIds = JSON.parse(handleString);
                for (const id of handleIds) {
                    try {
                        const handle = await navigator.storage.getDirectory();
                        handles.push(handle);
                    } catch (error) {
                        console.warn('Could not restore directory handle:', error);
                    }
                }
            }
        } catch (error) {
            console.error('Error getting directory handles:', error);
        }
        return handles;
    }
};

// ===== INITIALIZE APPLICATION =====
document.addEventListener('DOMContentLoaded', () => {
    // Check for offline support
    if (!window.indexedDB) {
        alert('AUREX FLUX requires IndexedDB support. Please use a modern browser.');
        return;
    }
    
    // Check for required APIs
    if (!window.CodeMirror) {
        alert('CodeMirror library failed to load. Please check your internet connection for initial setup.');
        return;
    }
    
    // Initialize the app
    AurexFlux.init().catch(error => {
        console.error('Failed to initialize AUREX FLUX:', error);
        document.getElementById('splash-screen').innerHTML = `
            <div style="text-align: center; color: var(--error);">
                <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 20px;"></i>
                <h1>Initialization Error</h1>
                <p>Failed to initialize AUREX FLUX:</p>
                <pre style="background: rgba(255, 255, 255, 0.1); padding: 10px; border-radius: 4px; margin: 20px; font-size: 12px;">${error.message}</pre>
                <button onclick="window.location.reload()" class="btn-primary" style="padding: 10px 20px;">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    });
});

// ===== SERVICE WORKER =====
// Note: service-worker.js is a separate file, but for completeness:
// The service worker will cache all assets for offline use

// ===== SAMPLE DATA FILES =====
// These would be separate JSON/MD files in the project structure

// Example modules/index.json:
/*
{
  "modules": [
    {
      "id": "mechanics",
      "name": "Classical Mechanics",
      "description": "Learn about motion, forces, and energy",
      "icon": "fas fa-atom",
      "author": "AUREX Team",
      "version": "1.0.0",
      "updated": "2023-10-15"
    },
    {
      "id": "electricity",
      "name": "Electricity & Magnetism",
      "description": "Study circuits, fields, and electromagnetic waves",
      "icon": "fas fa-bolt",
      "author": "AUREX Team",
      "version": "1.0.0",
      "updated": "2023-10-15"
    }
  ]
}
*/

// Example snippets/snippets.json would contain the full snippet database

// Example templates/templates.json would contain project templates
```

📦 service-worker.js (Offline Caching)

