/* Interactive browser-based Linux terminal simulator. */
(function () {
  function initTerminal(rootEl) {
    if (!rootEl || rootEl.dataset.termInitialized === 'true') return null;
    rootEl.dataset.termInitialized = 'true';

    const bodyEl = rootEl.querySelector('[data-term-body]');
    const outputEl = rootEl.querySelector('[data-term-output]');
    const inputEl = rootEl.querySelector('[data-term-input]');
    const promptPathEl = rootEl.querySelector('[data-term-path]');
    const titleEl = rootEl.querySelector('[data-term-title]');
    const clearBtn = rootEl.querySelector('[data-term-clear]');
    const resetBtn = rootEl.querySelector('[data-term-reset]');
    if (!bodyEl || !outputEl || !inputEl || !promptPathEl) return null;

  const HOME = '/home/learner';
  const USER = 'learner';
  const HOST = 'linuxlearn';

  const createInitialFs = () => ({
    '/': { type: 'dir', children: ['home'] },
    '/home': { type: 'dir', children: ['learner'] },
    '/home/learner': {
      type: 'dir',
      children: ['Documents', 'Projects', 'notes.txt', 'README.md'],
    },
    '/home/learner/Documents': {
      type: 'dir',
      children: ['cheatsheet.txt'],
    },
    '/home/learner/Documents/cheatsheet.txt': {
      type: 'file',
      content: 'pwd   - print working directory\nls    - list directory contents\ncd    - change directory\ncat   - print file contents\nmkdir - create directory\ntouch - create empty file\necho  - print text or write to file (> / >>)',
    },
    '/home/learner/Projects': {
      type: 'dir',
      children: ['hello.sh'],
    },
    '/home/learner/Projects/hello.sh': {
      type: 'file',
      content: '#!/bin/bash\necho "Hello from LinuxLearn!"',
    },
    '/home/learner/notes.txt': {
      type: 'file',
      content: 'Linux practice notes:\n- Everything in Linux is a file.\n- Use `help` to see available commands.',
    },
    '/home/learner/README.md': {
      type: 'file',
      content: '# LinuxLearn Sandbox\n\nWelcome! Try running `ls -la`, `cd Projects`, or `cat notes.txt`.',
    },
  });

  let fs = createInitialFs();
  let cwd = HOME;
  let history = [];
  let historyIdx = -1;

  const formatPromptPath = (path) => {
    if (path === HOME) return '~';
    if (path.startsWith(HOME + '/')) return '~' + path.slice(HOME.length);
    return path;
  };

  const updatePrompt = () => {
    const shortPath = formatPromptPath(cwd);
    promptPathEl.textContent = shortPath;
    if (titleEl) titleEl.textContent = USER + '@' + HOST + ': ' + shortPath;
  };

  const normalizePath = (rawPath) => {
    if (!rawPath || rawPath === '~') return HOME;
    let p = rawPath;
    if (p.startsWith('~/')) p = HOME + p.slice(1);
    else if (!p.startsWith('/')) p = (cwd === '/' ? '' : cwd) + '/' + p;

    const parts = [];
    for (const seg of p.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return '/' + parts.join('/');
  };

  const parentOf = (path) => {
    if (path === '/') return '/';
    const idx = path.lastIndexOf('/');
    return idx <= 0 ? '/' : path.slice(0, idx);
  };

  const baseOf = (path) => {
    if (path === '/') return '/';
    const idx = path.lastIndexOf('/');
    return path.slice(idx + 1);
  };

  const appendLine = (text, cls) => {
    const div = document.createElement('div');
    div.className = 'terminal__line' + (cls ? ' ' + cls : '');
    div.textContent = text;
    outputEl.appendChild(div);
  };

  const appendPromptLine = (cmdText) => {
    const div = document.createElement('div');
    div.className = 'terminal__line';

    const userSpan = document.createElement('span');
    userSpan.className = 'terminal__prompt';
    userSpan.textContent = USER + '@' + HOST;

    const pathSpan = document.createElement('span');
    pathSpan.className = 'terminal__path';
    pathSpan.textContent = formatPromptPath(cwd);

    div.appendChild(userSpan);
    div.appendChild(document.createTextNode(':'));
    div.appendChild(pathSpan);
    div.appendChild(document.createTextNode('$ ' + cmdText));
    outputEl.appendChild(div);
  };

  const appendWelcome = () => {
    appendLine('Welcome to LinuxLearn Interactive Terminal.', 'terminal__out');
    appendLine('Type `help` to list supported commands.', 'terminal__out--muted');
  };

  const scrollToBottom = () => {
    bodyEl.scrollTop = bodyEl.scrollHeight;
  };

  const tokenize = (input) => {
    const tokens = [];
    let current = '';
    let quote = null;
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (quote) {
        if (ch === quote) quote = null;
        else current += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (/\s/.test(ch)) {
        if (current) {
          tokens.push(current);
          current = '';
        }
      } else {
        current += ch;
      }
    }
    if (current) tokens.push(current);
    return tokens;
  };

  const writeFile = (targetPath, content, append) => {
    const node = fs[targetPath];
    if (node && node.type === 'dir') {
      return 'bash: ' + targetPath + ': Is a directory';
    }
    const pDir = parentOf(targetPath);
    const parentNode = fs[pDir];
    if (!parentNode || parentNode.type !== 'dir') {
      return 'bash: ' + targetPath + ': No such file or directory';
    }
    const name = baseOf(targetPath);
    if (!node) {
      parentNode.children.push(name);
      fs[targetPath] = { type: 'file', content: content };
    } else if (append) {
      node.content = node.content ? node.content + '\n' + content : content;
    } else {
      node.content = content;
    }
    return null;
  };

  const commands = {
    help: () => {
      const lines = [
        'Supported commands:',
        '  ls [-l] [-a] [path]   List directory contents',
        '  pwd                   Print working directory',
        '  cd [path]             Change directory (supports ~, .., relative, absolute)',
        '  mkdir <dir>           Create a new directory',
        '  touch <file>          Create an empty file',
        '  cat <file>            Display file contents',
        '  echo <text> [>|>> f]  Print text or write/append to a file',
        '  clear                 Clear terminal output',
        '  whoami                Print current user',
        '  date                  Print current local date and time',
        '  help                  Show this help message',
      ];
      lines.forEach((l) => appendLine(l, 'terminal__out'));
    },
    pwd: () => appendLine(cwd, 'terminal__out'),
    whoami: () => appendLine(USER, 'terminal__out'),
    date: () => appendLine(new Date().toString(), 'terminal__out'),
    clear: () => {
      outputEl.innerHTML = '';
    },
    cd: (args) => {
      const target = normalizePath(args[0] || '~');
      const node = fs[target];
      if (!node) {
        appendLine('cd: ' + (args[0] || '~') + ': No such file or directory', 'terminal__err');
        return;
      }
      if (node.type !== 'dir') {
        appendLine('cd: ' + args[0] + ': Not a directory', 'terminal__err');
        return;
      }
      cwd = target;
      updatePrompt();
    },
    ls: (args) => {
      let showAll = false;
      let longFmt = false;
      let targetArg = null;
      for (const a of args) {
        if (a.startsWith('-')) {
          if (a.includes('a')) showAll = true;
          if (a.includes('l')) longFmt = true;
        } else if (!targetArg) {
          targetArg = a;
        }
      }
      const target = targetArg ? normalizePath(targetArg) : cwd;
      const node = fs[target];
      if (!node) {
        appendLine('ls: cannot access \'' + targetArg + '\': No such file or directory', 'terminal__err');
        return;
      }
      if (node.type === 'file') {
        appendLine(longFmt ? '-rw-r--r-- 1 learner learner ' + node.content.length + ' ' + baseOf(target) : baseOf(target), 'terminal__out');
        return;
      }
      let items = [...node.children].sort();
      if (showAll) items = ['.', '..', ...items];
      if (!items.length) return;
      if (longFmt) {
        items.forEach((name) => {
          const isSpecial = name === '.' || name === '..';
          const child = isSpecial ? { type: 'dir' } : fs[(target === '/' ? '' : target) + '/' + name];
          const isDir = child && child.type === 'dir';
          const perms = isDir ? 'drwxr-xr-x' : '-rw-r--r--';
          const size = isDir ? 4096 : (child ? child.content.length : 0);
          appendLine(perms + ' 1 learner learner ' + String(size).padStart(4, ' ') + ' ' + name + (isDir && !isSpecial ? '/' : ''), isDir ? 'terminal__path' : 'terminal__out');
        });
      } else {
        const line = items.map((name) => {
          const child = fs[(target === '/' ? '' : target) + '/' + name];
          return child && child.type === 'dir' ? name + '/' : name;
        }).join('  ');
        appendLine(line, 'terminal__out');
      }
    },
    mkdir: (args) => {
      if (!args.length) {
        appendLine('mkdir: missing operand', 'terminal__err');
        return;
      }
      for (const raw of args) {
        const target = normalizePath(raw);
        if (fs[target]) {
          appendLine('mkdir: cannot create directory \'' + raw + '\': File exists', 'terminal__err');
          continue;
        }
        const pDir = parentOf(target);
        const parentNode = fs[pDir];
        if (!parentNode || parentNode.type !== 'dir') {
          appendLine('mkdir: cannot create directory \'' + raw + '\': No such file or directory', 'terminal__err');
          continue;
        }
        parentNode.children.push(baseOf(target));
        fs[target] = { type: 'dir', children: [] };
      }
    },
    touch: (args) => {
      if (!args.length) {
        appendLine('touch: missing file operand', 'terminal__err');
        return;
      }
      for (const raw of args) {
        const target = normalizePath(raw);
        if (fs[target]) continue;
        const err = writeFile(target, '', false);
        if (err) appendLine(err, 'terminal__err');
      }
    },
    cat: (args) => {
      if (!args.length) {
        appendLine('cat: missing file operand', 'terminal__err');
        return;
      }
      for (const raw of args) {
        const target = normalizePath(raw);
        const node = fs[target];
        if (!node) {
          appendLine('cat: ' + raw + ': No such file or directory', 'terminal__err');
        } else if (node.type === 'dir') {
          appendLine('cat: ' + raw + ': Is a directory', 'terminal__err');
        } else if (node.content) {
          node.content.split('\n').forEach((line) => appendLine(line, 'terminal__out'));
        }
      }
    },
    echo: (args) => {
      const redirIdx = args.findIndex((a) => a === '>' || a === '>>');
      if (redirIdx !== -1) {
        const op = args[redirIdx];
        const fileArg = args[redirIdx + 1];
        if (!fileArg) {
          appendLine('bash: syntax error near unexpected token `newline\'', 'terminal__err');
          return;
        }
        const text = args.slice(0, redirIdx).join(' ');
        const err = writeFile(normalizePath(fileArg), text, op === '>>');
        if (err) appendLine(err, 'terminal__err');
        return;
      }
      appendLine(args.join(' '), 'terminal__out');
    },
  };

  const runCommand = (raw) => {
    const trimmed = raw.trim();
    appendPromptLine(raw);
    if (!trimmed) {
      scrollToBottom();
      return;
    }
    history.push(trimmed);
    historyIdx = history.length;

    const tokens = tokenize(trimmed);
    const cmd = tokens[0];
    const args = tokens.slice(1);

    if (Object.prototype.hasOwnProperty.call(commands, cmd)) {
      commands[cmd](args);
    } else {
      appendLine(cmd + ': command not found', 'terminal__err');
    }
    scrollToBottom();
  };

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = inputEl.value;
      inputEl.value = '';
      runCommand(val);
    } else if (e.key === 'ArrowUp') {
      if (!history.length) return;
      e.preventDefault();
      historyIdx = Math.max(0, historyIdx - 1);
      inputEl.value = history[historyIdx];
    } else if (e.key === 'ArrowDown') {
      if (!history.length) return;
      e.preventDefault();
      historyIdx = Math.min(history.length, historyIdx + 1);
      inputEl.value = historyIdx < history.length ? history[historyIdx] : '';
    }
  });

  bodyEl.addEventListener('click', () => {
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;
    inputEl.focus();
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      outputEl.innerHTML = '';
      inputEl.focus();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      fs = createInitialFs();
      cwd = HOME;
      history = [];
      historyIdx = -1;
      outputEl.innerHTML = '';
      updatePrompt();
      appendWelcome();
      inputEl.focus();
    });
  }

  updatePrompt();
  appendWelcome();

  const instance = {
    runCommand: (cmd) => {
      runCommand(cmd);
      inputEl.focus();
    },
    focus: () => inputEl.focus(),
  };
  rootEl._linuxTerminal = instance;
  return instance;
}

  const initAll = () => {
    const targets = new Set(document.querySelectorAll('[data-terminal]'));
    const homeTerm = document.getElementById('interactive-terminal');
    if (homeTerm) targets.add(homeTerm);
    targets.forEach((el) => initTerminal(el));
  };

  window.LinuxTerminal = {
    init: initTerminal,
    runCommand: (targetEl, cmd) => {
      const el = typeof targetEl === 'string' ? document.querySelector(targetEl) : targetEl;
      if (!el) return;
      const inst = el._linuxTerminal || initTerminal(el);
      if (inst) inst.runCommand(cmd);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
