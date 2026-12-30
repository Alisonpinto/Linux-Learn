/* Interactive browser-based Linux terminal simulator (50 commands). */
(function () {
  const PAGE_LOAD_TIME = Date.now();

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
      '/': { type: 'dir', children: ['home', 'etc', 'usr', 'var'] },
      '/home': { type: 'dir', children: ['learner'] },
      '/etc': { type: 'dir', children: ['os-release', 'hostname'] },
      '/etc/os-release': { type: 'file', content: 'NAME="LinuxLearn OS"\nVERSION="1.0 (Browser)"\nID=linuxlearn' },
      '/etc/hostname': { type: 'file', content: 'linuxlearn' },
      '/usr': { type: 'dir', children: ['bin'] },
      '/usr/bin': { type: 'dir', children: [] },
      '/var': { type: 'dir', children: ['log'] },
      '/var/log': { type: 'dir', children: ['syslog'] },
      '/var/log/syslog': { type: 'file', content: 'linuxlearn kernel: virtual filesystem initialized' },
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
        content: 'Linux practice notes:\n- Everything in Linux is a file.\n- Use `help` to see all 50 supported commands.',
      },
      '/home/learner/README.md': {
        type: 'file',
        content: '# LinuxLearn Sandbox\n\nWelcome! Try running `ls -la`, `tree`, `neofetch`, or `man grep`.',
      },
    });

    const createInitialEnv = () => ({
      USER,
      HOME,
      SHELL: '/bin/bash',
      HOSTNAME: HOST,
      PWD: HOME,
      PATH: '/usr/local/bin:/usr/bin:/bin',
      TERM: 'xterm-256color',
    });

    let fs = createInitialFs();
    let env = createInitialEnv();
    let aliases = { ll: 'ls -la', la: 'ls -a' };
    let cwd = HOME;
    let prevCwd = HOME;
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
      env.PWD = cwd;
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

    const resolveNode = (path) => {
      let cur = path;
      for (let i = 0; i < 8; i++) {
        const node = fs[cur];
        if (!node) return { path: cur, node: null };
        if (node.type !== 'link') return { path: cur, node };
        cur = node.target.startsWith('/') ? normalizePath(node.target) : normalizePath(parentOf(cur) + '/' + node.target);
      }
      return { path: cur, node: null };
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
      appendLine('Welcome to LinuxLearn Interactive Terminal (50 commands).', 'terminal__out');
      appendLine('Type `help` for a categorized list or `man <command>` for usage.', 'terminal__out--muted');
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
      if (node && node.type === 'dir') return 'bash: ' + targetPath + ': Is a directory';
      const pDir = parentOf(targetPath);
      const parentNode = fs[pDir];
      if (!parentNode || parentNode.type !== 'dir') return 'bash: ' + targetPath + ': No such file or directory';
      const name = baseOf(targetPath);
      if (!node) {
        parentNode.children.push(name);
        fs[targetPath] = { type: 'file', content };
      } else if (append) {
        node.content = node.content ? node.content + '\n' + content : content;
      } else {
        node.content = content;
      }
      return null;
    };

    const readFileText = (rawArg, cmdName) => {
      const target = normalizePath(rawArg);
      const res = resolveNode(target);
      if (!res.node) return { err: cmdName + ': ' + rawArg + ': No such file or directory' };
      if (res.node.type === 'dir') return { err: cmdName + ': ' + rawArg + ': Is a directory' };
      return { text: res.node.content || '' };
    };

    const removeRecursive = (targetPath) => {
      const node = fs[targetPath];
      if (!node) return;
      if (node.type === 'dir') {
        [...node.children].forEach((child) => {
          removeRecursive((targetPath === '/' ? '' : targetPath) + '/' + child);
        });
      }
      const pDir = parentOf(targetPath);
      if (fs[pDir] && fs[pDir].type === 'dir') {
        fs[pDir].children = fs[pDir].children.filter((c) => c !== baseOf(targetPath));
      }
      delete fs[targetPath];
    };

    const copyRecursive = (srcPath, dstPath) => {
      const srcNode = fs[srcPath];
      if (!srcNode) return;
      const pDir = parentOf(dstPath);
      const parentNode = fs[pDir];
      if (!parentNode || parentNode.type !== 'dir') return;
      const name = baseOf(dstPath);
      if (!fs[dstPath]) parentNode.children.push(name);
      if (srcNode.type === 'dir') {
        fs[dstPath] = { type: 'dir', children: [] };
        srcNode.children.forEach((child) => {
          copyRecursive((srcPath === '/' ? '' : srcPath) + '/' + child, (dstPath === '/' ? '' : dstPath) + '/' + child);
        });
      } else if (srcNode.type === 'link') {
        fs[dstPath] = { type: 'link', target: srcNode.target };
      } else {
        fs[dstPath] = { type: 'file', content: srcNode.content };
      }
    };

    const formatBytes = (bytes, human) => {
      if (!human) return String(bytes);
      if (bytes < 1024) return bytes + 'B';
      return (bytes / 1024).toFixed(1) + 'K';
    };

    const CATEGORIES = [
      'File & Directory Navigation',
      'File Operations',
      'Text Viewing & Processing',
      'System Info & Identity',
      'Shell, Utilities & Help',
    ];

    const COMMANDS = {
      // 1. File & Directory Navigation (10)
      ls: {
        category: 'File & Directory Navigation',
        usage: 'ls [-l] [-a] [-h] [path]',
        description: 'List directory contents.',
        handler: (args, out, err) => {
          let showAll = false, longFmt = false, human = false, targetArg = null;
          for (const a of args) {
            if (a.startsWith('-')) {
              if (a.includes('a')) showAll = true;
              if (a.includes('l')) longFmt = true;
              if (a.includes('h')) human = true;
            } else if (!targetArg) targetArg = a;
          }
          const target = targetArg ? normalizePath(targetArg) : cwd;
          const res = resolveNode(target);
          if (!res.node) return err("ls: cannot access '" + targetArg + "': No such file or directory");
          if (res.node.type !== 'dir') {
            out(longFmt ? '-rw-r--r-- 1 learner learner ' + formatBytes(res.node.content.length, human) + ' ' + baseOf(target) : baseOf(target));
            return;
          }
          let items = [...res.node.children].sort();
          if (showAll) items = ['.', '..', ...items];
          if (longFmt) {
            items.forEach((name) => {
              const isSpecial = name === '.' || name === '..';
              const child = isSpecial ? { type: 'dir' } : fs[(res.path === '/' ? '' : res.path) + '/' + name];
              const isDir = child && child.type === 'dir';
              const isLink = child && child.type === 'link';
              const perms = isDir ? 'drwxr-xr-x' : (isLink ? 'lrwxrwxrwx' : '-rw-r--r--');
              const size = isDir ? 4096 : (child && child.content ? child.content.length : 0);
              const suffix = isLink ? ' -> ' + child.target : (isDir && !isSpecial ? '/' : '');
              out(perms + ' 1 learner learner ' + formatBytes(size, human).padStart(5, ' ') + ' ' + name + suffix, isDir ? 'terminal__path' : 'terminal__out');
            });
          } else if (items.length) {
            out(items.map((name) => {
              const child = fs[(res.path === '/' ? '' : res.path) + '/' + name];
              return child && child.type === 'dir' ? name + '/' : name;
            }).join('  '));
          }
        },
      },
      pwd: {
        category: 'File & Directory Navigation',
        usage: 'pwd',
        description: 'Print current working directory.',
        handler: (_args, out) => out(cwd),
      },
      cd: {
        category: 'File & Directory Navigation',
        usage: 'cd [dir|-|~|..]',
        description: 'Change the current working directory.',
        handler: (args, out, err) => {
          const arg = args[0] || '~';
          if (arg === '-') {
            const tmp = cwd;
            cwd = prevCwd;
            prevCwd = tmp;
            updatePrompt();
            out(cwd);
            return;
          }
          const target = normalizePath(arg);
          const res = resolveNode(target);
          if (!res.node) return err('cd: ' + arg + ': No such file or directory');
          if (res.node.type !== 'dir') return err('cd: ' + arg + ': Not a directory');
          prevCwd = cwd;
          cwd = res.path;
          updatePrompt();
        },
      },
      tree: {
        category: 'File & Directory Navigation',
        usage: 'tree [dir]',
        description: 'Display directory structure as a tree.',
        handler: (args, out, err) => {
          const start = args[0] ? normalizePath(args[0]) : cwd;
          const res = resolveNode(start);
          if (!res.node) return err("tree: '" + args[0] + "': No such file or directory");
          out(args[0] || '.');
          const walk = (dirPath, prefix) => {
            const node = fs[dirPath];
            if (!node || node.type !== 'dir') return;
            const children = [...node.children].sort();
            children.forEach((name, idx) => {
              const isLast = idx === children.length - 1;
              const childPath = (dirPath === '/' ? '' : dirPath) + '/' + name;
              out(prefix + (isLast ? '└── ' : '├── ') + name);
              if (fs[childPath] && fs[childPath].type === 'dir') {
                walk(childPath, prefix + (isLast ? '    ' : '│   '));
              }
            });
          };
          walk(res.path, '');
        },
      },
      stat: {
        category: 'File & Directory Navigation',
        usage: 'stat <path>',
        description: 'Display file or directory status.',
        handler: (args, out, err) => {
          if (!args[0]) return err('stat: missing operand');
          const target = normalizePath(args[0]);
          const node = fs[target];
          if (!node) return err("stat: cannot stat '" + args[0] + "': No such file or directory");
          const size = node.type === 'dir' ? 4096 : (node.content ? node.content.length : 0);
          const typeLabel = node.type === 'dir' ? 'directory' : (node.type === 'link' ? 'symbolic link' : 'regular file');
          out('  File: ' + args[0]);
          out('  Size: ' + size + '   Type: ' + typeLabel);
          out('Access: (0755/' + (node.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--') + ')  Uid: (1000/learner)  Gid: (1000/learner)');
        },
      },
      file: {
        category: 'File & Directory Navigation',
        usage: 'file <path>',
        description: 'Determine file type.',
        handler: (args, out, err) => {
          if (!args[0]) return err('file: missing operand');
          const target = normalizePath(args[0]);
          const node = fs[target];
          if (!node) return err(args[0] + ': cannot open (No such file or directory)');
          if (node.type === 'dir') return out(args[0] + ': directory');
          if (node.type === 'link') return out(args[0] + ': symbolic link to ' + node.target);
          out(args[0] + ': ' + (node.content.length ? 'ASCII text' : 'empty'));
        },
      },
      basename: {
        category: 'File & Directory Navigation',
        usage: 'basename <path>',
        description: 'Strip directory and return filename.',
        handler: (args, out, err) => {
          if (!args[0]) return err('basename: missing operand');
          out(baseOf(args[0].replace(/\/+$/, '') || '/'));
        },
      },
      dirname: {
        category: 'File & Directory Navigation',
        usage: 'dirname <path>',
        description: 'Strip last component from file path.',
        handler: (args, out, err) => {
          if (!args[0]) return err('dirname: missing operand');
          const clean = args[0].replace(/\/+$/, '');
          if (!clean.includes('/')) return out('.');
          out(parentOf(clean));
        },
      },
      realpath: {
        category: 'File & Directory Navigation',
        usage: 'realpath <path>',
        description: 'Print the resolved absolute path.',
        handler: (args, out, err) => {
          if (!args[0]) return err('realpath: missing operand');
          out(resolveNode(normalizePath(args[0])).path);
        },
      },
      locate: {
        category: 'File & Directory Navigation',
        usage: 'locate <pattern>',
        description: 'Find files by name in the virtual filesystem.',
        handler: (args, out, err) => {
          if (!args[0]) return err('locate: missing pattern');
          const q = args[0].toLowerCase();
          Object.keys(fs).sort().forEach((p) => {
            if (p.toLowerCase().includes(q)) out(p);
          });
        },
      },

      // 2. File Operations (10)
      mkdir: {
        category: 'File Operations',
        usage: 'mkdir [-p] <dir...>',
        description: 'Create directories.',
        handler: (args, _out, err) => {
          const parents = args.includes('-p');
          const dirs = args.filter((a) => !a.startsWith('-'));
          if (!dirs.length) return err('mkdir: missing operand');
          for (const raw of dirs) {
            const target = normalizePath(raw);
            if (parents) {
              const parts = target.split('/').filter(Boolean);
              let cur = '';
              for (const part of parts) {
                const next = cur + '/' + part;
                if (!fs[next]) {
                  const p = cur || '/';
                  fs[p].children.push(part);
                  fs[next] = { type: 'dir', children: [] };
                }
                cur = next;
              }
            } else {
              if (fs[target]) { err("mkdir: cannot create directory '" + raw + "': File exists"); continue; }
              const pDir = parentOf(target);
              if (!fs[pDir] || fs[pDir].type !== 'dir') { err("mkdir: cannot create directory '" + raw + "': No such file or directory"); continue; }
              fs[pDir].children.push(baseOf(target));
              fs[target] = { type: 'dir', children: [] };
            }
          }
        },
      },
      rmdir: {
        category: 'File Operations',
        usage: 'rmdir <dir...>',
        description: 'Remove empty directories.',
        handler: (args, _out, err) => {
          if (!args.length) return err('rmdir: missing operand');
          for (const raw of args) {
            const target = normalizePath(raw);
            const node = fs[target];
            if (!node) err("rmdir: failed to remove '" + raw + "': No such file or directory");
            else if (node.type !== 'dir') err("rmdir: failed to remove '" + raw + "': Not a directory");
            else if (node.children.length) err("rmdir: failed to remove '" + raw + "': Directory not empty");
            else removeRecursive(target);
          }
        },
      },
      touch: {
        category: 'File Operations',
        usage: 'touch <file...>',
        description: 'Create empty files.',
        handler: (args, _out, err) => {
          if (!args.length) return err('touch: missing file operand');
          for (const raw of args) {
            const target = normalizePath(raw);
            if (fs[target]) continue;
            const e = writeFile(target, '', false);
            if (e) err(e);
          }
        },
      },
      cp: {
        category: 'File Operations',
        usage: 'cp [-r] <source> <dest>',
        description: 'Copy files or directories.',
        handler: (args, _out, err) => {
          const recursive = args.includes('-r') || args.includes('-R');
          const paths = args.filter((a) => !a.startsWith('-'));
          if (paths.length < 2) return err('cp: missing destination file operand');
          const src = normalizePath(paths[0]);
          let dst = normalizePath(paths[1]);
          if (!fs[src]) return err("cp: cannot stat '" + paths[0] + "': No such file or directory");
          if (fs[src].type === 'dir' && !recursive) return err("cp: -r not specified; omitting directory '" + paths[0] + "'");
          if (fs[dst] && fs[dst].type === 'dir') dst = (dst === '/' ? '' : dst) + '/' + baseOf(src);
          if (!fs[parentOf(dst)]) return err("cp: cannot create '" + paths[1] + "': No such file or directory");
          copyRecursive(src, dst);
        },
      },
      mv: {
        category: 'File Operations',
        usage: 'mv <source> <dest>',
        description: 'Move or rename files and directories.',
        handler: (args, _out, err) => {
          if (args.length < 2) return err('mv: missing destination file operand');
          const src = normalizePath(args[0]);
          let dst = normalizePath(args[1]);
          if (!fs[src]) return err("mv: cannot stat '" + args[0] + "': No such file or directory");
          if (fs[dst] && fs[dst].type === 'dir') dst = (dst === '/' ? '' : dst) + '/' + baseOf(src);
          if (!fs[parentOf(dst)]) return err("mv: cannot move '" + args[0] + "' to '" + args[1] + "': No such file or directory");
          copyRecursive(src, dst);
          removeRecursive(src);
        },
      },
      rm: {
        category: 'File Operations',
        usage: 'rm [-r|-rf] <path...>',
        description: 'Remove files or directories.',
        handler: (args, _out, err) => {
          let recursive = false, force = false;
          const targets = [];
          for (const a of args) {
            if (a.startsWith('-')) {
              if (a.includes('r') || a.includes('R')) recursive = true;
              if (a.includes('f')) force = true;
            } else targets.push(a);
          }
          if (!targets.length) return err('rm: missing operand');
          for (const raw of targets) {
            const target = normalizePath(raw);
            if (target === '/' || target === HOME) { err("rm: refusing to remove '" + raw + "'"); continue; }
            const node = fs[target];
            if (!node) { if (!force) err("rm: cannot remove '" + raw + "': No such file or directory"); continue; }
            if (node.type === 'dir' && !recursive) { err("rm: cannot remove '" + raw + "': Is a directory"); continue; }
            removeRecursive(target);
          }
        },
      },
      ln: {
        category: 'File Operations',
        usage: 'ln -s <target> <link_name>',
        description: 'Create a symbolic link.',
        handler: (args, _out, err) => {
          const sym = args.includes('-s');
          const paths = args.filter((a) => !a.startsWith('-'));
          if (!sym) return err('ln: only symbolic links (-s) are supported');
          if (paths.length < 2) return err('ln: missing file operand');
          const linkPath = normalizePath(paths[1]);
          const pDir = parentOf(linkPath);
          if (!fs[pDir] || fs[pDir].type !== 'dir') return err("ln: failed to create symbolic link '" + paths[1] + "': No such file or directory");
          if (fs[linkPath]) return err("ln: failed to create symbolic link '" + paths[1] + "': File exists");
          fs[pDir].children.push(baseOf(linkPath));
          fs[linkPath] = { type: 'link', target: paths[0] };
        },
      },
      find: {
        category: 'File Operations',
        usage: 'find [path] [-name pattern]',
        description: 'Search for files in a directory hierarchy.',
        handler: (args, out, err) => {
          let start = cwd, namePattern = null;
          for (let i = 0; i < args.length; i++) {
            if (args[i] === '-name' && args[i + 1]) { namePattern = args[++i]; }
            else if (!args[i].startsWith('-')) start = normalizePath(args[i]);
          }
          if (!fs[start]) return err("find: '" + start + "': No such file or directory");
          const regex = namePattern ? new RegExp('^' + namePattern.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$') : null;
          Object.keys(fs).sort().forEach((p) => {
            if (p === start || p.startsWith(start === '/' ? '/' : start + '/')) {
              if (!regex || regex.test(baseOf(p))) out(p);
            }
          });
        },
      },
      cat: {
        category: 'File Operations',
        usage: 'cat [-n] <file...>',
        description: 'Concatenate and print files.',
        handler: (args, out, err) => {
          const numbered = args.includes('-n');
          const files = args.filter((a) => !a.startsWith('-'));
          if (!files.length) return err('cat: missing file operand');
          let lineNo = 1;
          for (const raw of files) {
            const res = readFileText(raw, 'cat');
            if (res.err) { err(res.err); continue; }
            if (res.text !== '') {
              res.text.split('\n').forEach((l) => out(numbered ? String(lineNo++).padStart(4, ' ') + '  ' + l : l));
            }
          }
        },
      },
      tac: {
        category: 'File Operations',
        usage: 'tac <file>',
        description: 'Print file contents in reverse line order.',
        handler: (args, out, err) => {
          if (!args[0]) return err('tac: missing file operand');
          const res = readFileText(args[0], 'tac');
          if (res.err) return err(res.err);
          res.text.split('\n').reverse().forEach((l) => out(l));
        },
      },

      // 3. Text Viewing & Processing (12)
      echo: {
        category: 'Text Viewing & Processing',
        usage: 'echo <text> [>|>> file]',
        description: 'Display a line of text.',
        handler: (args, out) => out(args.join(' ')),
      },
      head: {
        category: 'Text Viewing & Processing',
        usage: 'head [-n N] <file>',
        description: 'Output the first lines of a file.',
        handler: (args, out, err) => {
          let n = 10, file = null;
          for (let i = 0; i < args.length; i++) {
            if (args[i] === '-n' && args[i + 1]) n = parseInt(args[++i], 10) || 10;
            else if (!args[i].startsWith('-')) file = args[i];
          }
          if (!file) return err('head: missing file operand');
          const res = readFileText(file, 'head');
          if (res.err) return err(res.err);
          res.text.split('\n').slice(0, n).forEach((l) => out(l));
        },
      },
      tail: {
        category: 'Text Viewing & Processing',
        usage: 'tail [-n N] <file>',
        description: 'Output the last lines of a file.',
        handler: (args, out, err) => {
          let n = 10, file = null;
          for (let i = 0; i < args.length; i++) {
            if (args[i] === '-n' && args[i + 1]) n = parseInt(args[++i], 10) || 10;
            else if (!args[i].startsWith('-')) file = args[i];
          }
          if (!file) return err('tail: missing file operand');
          const res = readFileText(file, 'tail');
          if (res.err) return err(res.err);
          res.text.split('\n').slice(-n).forEach((l) => out(l));
        },
      },
      wc: {
        category: 'Text Viewing & Processing',
        usage: 'wc [-l] [-w] [-c] <file>',
        description: 'Print newline, word, and byte counts.',
        handler: (args, out, err) => {
          let l = false, w = false, c = false, file = null;
          for (const a of args) {
            if (a.startsWith('-')) {
              if (a.includes('l')) l = true;
              if (a.includes('w')) w = true;
              if (a.includes('c')) c = true;
            } else file = a;
          }
          if (!file) return err('wc: missing file operand');
          const res = readFileText(file, 'wc');
          if (res.err) return err(res.err);
          const lines = res.text === '' ? 0 : res.text.split('\n').length;
          const words = res.text.trim() ? res.text.trim().split(/\s+/).length : 0;
          const bytes = res.text.length;
          if (!l && !w && !c) out(`${lines} ${words} ${bytes} ${file}`);
          else {
            const parts = [];
            if (l) parts.push(lines);
            if (w) parts.push(words);
            if (c) parts.push(bytes);
            out(parts.join(' ') + ' ' + file);
          }
        },
      },
      grep: {
        category: 'Text Viewing & Processing',
        usage: 'grep [-i] <pattern> <file>',
        description: 'Print lines matching a pattern.',
        handler: (args, out, err) => {
          const ignoreCase = args.includes('-i');
          const pos = args.filter((a) => !a.startsWith('-'));
          if (pos.length < 2) return err('grep: missing pattern or file');
          const res = readFileText(pos[1], 'grep');
          if (res.err) return err(res.err);
          const pat = ignoreCase ? pos[0].toLowerCase() : pos[0];
          res.text.split('\n').forEach((line) => {
            const hay = ignoreCase ? line.toLowerCase() : line;
            if (hay.includes(pat)) out(line);
          });
        },
      },
      sort: {
        category: 'Text Viewing & Processing',
        usage: 'sort [-r] <file>',
        description: 'Sort lines of text files.',
        handler: (args, out, err) => {
          const rev = args.includes('-r');
          const file = args.find((a) => !a.startsWith('-'));
          if (!file) return err('sort: missing file operand');
          const res = readFileText(file, 'sort');
          if (res.err) return err(res.err);
          const lines = res.text.split('\n').sort();
          if (rev) lines.reverse();
          lines.forEach((l) => out(l));
        },
      },
      uniq: {
        category: 'Text Viewing & Processing',
        usage: 'uniq <file>',
        description: 'Omit repeated adjacent lines.',
        handler: (args, out, err) => {
          if (!args[0]) return err('uniq: missing file operand');
          const res = readFileText(args[0], 'uniq');
          if (res.err) return err(res.err);
          let prev = null;
          res.text.split('\n').forEach((l) => {
            if (l !== prev) { out(l); prev = l; }
          });
        },
      },
      cut: {
        category: 'Text Viewing & Processing',
        usage: 'cut -d <delim> -f <field> <file>',
        description: 'Remove sections from each line of files.',
        handler: (args, out, err) => {
          let delim = '\t', field = 1, file = null;
          for (let i = 0; i < args.length; i++) {
            if (args[i] === '-d' && args[i + 1]) delim = args[++i];
            else if (args[i] === '-f' && args[i + 1]) field = parseInt(args[++i], 10) || 1;
            else if (!args[i].startsWith('-')) file = args[i];
          }
          if (!file) return err('cut: missing file operand');
          const res = readFileText(file, 'cut');
          if (res.err) return err(res.err);
          res.text.split('\n').forEach((l) => out(l.split(delim)[field - 1] ?? ''));
        },
      },
      tr: {
        category: 'Text Viewing & Processing',
        usage: 'tr <set1> <set2> <file>',
        description: 'Translate characters in a file.',
        handler: (args, out, err) => {
          if (args.length < 3) return err('tr: usage: tr <from> <to> <file>');
          const res = readFileText(args[2], 'tr');
          if (res.err) return err(res.err);
          const from = args[0], to = args[1];
          const mapped = [...res.text].map((ch) => {
            const idx = from.indexOf(ch);
            return idx !== -1 ? (to[idx] ?? to[to.length - 1] ?? ch) : ch;
          }).join('');
          mapped.split('\n').forEach((l) => out(l));
        },
      },
      rev: {
        category: 'Text Viewing & Processing',
        usage: 'rev <file>',
        description: 'Reverse lines characterwise.',
        handler: (args, out, err) => {
          if (!args[0]) return err('rev: missing file operand');
          const res = readFileText(args[0], 'rev');
          if (res.err) return err(res.err);
          res.text.split('\n').forEach((l) => out([...l].reverse().join('')));
        },
      },
      nl: {
        category: 'Text Viewing & Processing',
        usage: 'nl <file>',
        description: 'Number lines of files.',
        handler: (args, out, err) => {
          if (!args[0]) return err('nl: missing file operand');
          const res = readFileText(args[0], 'nl');
          if (res.err) return err(res.err);
          res.text.split('\n').forEach((l, i) => out(String(i + 1).padStart(4, ' ') + '  ' + l));
        },
      },
      diff: {
        category: 'Text Viewing & Processing',
        usage: 'diff <file1> <file2>',
        description: 'Compare two files line by line.',
        handler: (args, out, err) => {
          if (args.length < 2) return err('diff: missing operand');
          const r1 = readFileText(args[0], 'diff');
          if (r1.err) return err(r1.err);
          const r2 = readFileText(args[1], 'diff');
          if (r2.err) return err(r2.err);
          const a = r1.text.split('\n'), b = r2.text.split('\n');
          const max = Math.max(a.length, b.length);
          for (let i = 0; i < max; i++) {
            if (a[i] !== b[i]) {
              if (a[i] !== undefined) out('< ' + a[i]);
              if (b[i] !== undefined) out('> ' + b[i]);
            }
          }
        },
      },

      // 4. System Info & Identity (10)
      whoami: {
        category: 'System Info & Identity',
        usage: 'whoami',
        description: 'Print effective username.',
        handler: (_args, out) => out(USER),
      },
      id: {
        category: 'System Info & Identity',
        usage: 'id',
        description: 'Print user and group IDs.',
        handler: (_args, out) => out('uid=1000(learner) gid=1000(learner) groups=1000(learner),27(sudo)'),
      },
      hostname: {
        category: 'System Info & Identity',
        usage: 'hostname',
        description: 'Show system host name.',
        handler: (_args, out) => out(HOST),
      },
      uname: {
        category: 'System Info & Identity',
        usage: 'uname [-a|-s|-r|-m]',
        description: 'Print system information.',
        handler: (args, out) => {
          const f = args[0] || '-s';
          if (f === '-a') out('Linux linuxlearn 6.8.0-virtual #1 SMP x86_64 GNU/Linux');
          else if (f === '-r') out('6.8.0-virtual');
          else if (f === '-m') out('x86_64');
          else out('Linux');
        },
      },
      uptime: {
        category: 'System Info & Identity',
        usage: 'uptime',
        description: 'Tell how long the session has been running.',
        handler: (_args, out) => {
          const secs = Math.floor((Date.now() - PAGE_LOAD_TIME) / 1000);
          const mins = Math.floor(secs / 60);
          out('up ' + mins + ' min, ' + (secs % 60) + ' sec,  1 user,  load average: 0.08, 0.05, 0.01');
        },
      },
      date: {
        category: 'System Info & Identity',
        usage: 'date',
        description: 'Print current local date and time.',
        handler: (_args, out) => out(new Date().toString()),
      },
      cal: {
        category: 'System Info & Identity',
        usage: 'cal',
        description: 'Display a calendar for the current month.',
        handler: (_args, out) => {
          const now = new Date();
          const month = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
          out('     ' + month);
          out('Su Mo Tu We Th Fr Sa');
          const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
          const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
          let row = '   '.repeat(first);
          for (let d = 1; d <= days; d++) {
            row += String(d).padStart(2, ' ') + ' ';
            if ((first + d) % 7 === 0 || d === days) { out(row.trimEnd()); row = ''; }
          }
        },
      },
      df: {
        category: 'System Info & Identity',
        usage: 'df [-h]',
        description: 'Report filesystem disk space usage.',
        handler: (_args, out) => {
          out('Filesystem      Size  Used Avail Use% Mounted on');
          out('/dev/vda1        32G  4.2G   28G  14% /');
          out('tmpfs           1.0G  1.2M  1.0G   1% /tmp');
        },
      },
      free: {
        category: 'System Info & Identity',
        usage: 'free [-h]',
        description: 'Display amount of free and used memory.',
        handler: (_args, out) => {
          out('               total        used        free      shared  buff/cache   available');
          out('Mem:           4.0Gi       640Mi       2.8Gi        12Mi       560Mi       3.3Gi');
          out('Swap:          1.0Gi          0B       1.0Gi');
        },
      },
      neofetch: {
        category: 'System Info & Identity',
        usage: 'neofetch',
        description: 'Display compact system summary.',
        handler: (_args, out) => {
          out('   .--.      learner@linuxlearn');
          out('  |o_o |     ------------------');
          out('  |:_/ |     OS: LinuxLearn OS (Browser)');
          out(' //   \\ \\    Kernel: 6.8.0-virtual');
          out('(|     | )   Shell: bash 5.2');
          out('/\'_   _/`\\   Theme: Dark + #04D68B');
          out('\\___)=(___/  Commands: 50 built-in');
        },
      },
      fastfetch: {
        category: 'System Info & Identity',
        usage: 'fastfetch',
        description: 'Alias for neofetch system summary.',
        handler: (args, out) => COMMANDS.neofetch.handler(args, out),
      },

      // 5. Shell, Utilities & Help (8)
      clear: {
        category: 'Shell, Utilities & Help',
        usage: 'clear',
        description: 'Clear the terminal screen.',
        handler: () => { outputEl.innerHTML = ''; },
      },
      history: {
        category: 'Shell, Utilities & Help',
        usage: 'history',
        description: 'Display command history.',
        handler: (_args, out) => history.forEach((h, i) => out(String(i + 1).padStart(4, ' ') + '  ' + h)),
      },
      alias: {
        category: 'Shell, Utilities & Help',
        usage: 'alias [name=value]',
        description: 'Define or display command aliases.',
        handler: (args, out) => {
          if (!args.length) {
            Object.entries(aliases).forEach(([k, v]) => out("alias " + k + "='" + v + "'"));
            return;
          }
          const eq = args.join(' ').indexOf('=');
          if (eq !== -1) {
            const name = args.join(' ').slice(0, eq).trim();
            const val = args.join(' ').slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
            aliases[name] = val;
          }
        },
      },
      unalias: {
        category: 'Shell, Utilities & Help',
        usage: 'unalias <name>',
        description: 'Remove a command alias.',
        handler: (args, _out, err) => {
          if (!args[0]) return err('unalias: usage: unalias name');
          if (!aliases[args[0]]) return err('bash: unalias: ' + args[0] + ': not found');
          delete aliases[args[0]];
        },
      },
      env: {
        category: 'Shell, Utilities & Help',
        usage: 'env',
        description: 'Print environment variables.',
        handler: (_args, out) => Object.entries(env).forEach(([k, v]) => out(k + '=' + v)),
      },
      export: {
        category: 'Shell, Utilities & Help',
        usage: 'export NAME=VALUE',
        description: 'Set an environment variable.',
        handler: (args, _out, err) => {
          const joined = args.join(' ');
          const eq = joined.indexOf('=');
          if (eq === -1) return err('export: usage: export NAME=VALUE');
          env[joined.slice(0, eq).trim()] = joined.slice(eq + 1).trim();
        },
      },
      which: {
        category: 'Shell, Utilities & Help',
        usage: 'which <command>',
        description: 'Locate a command.',
        handler: (args, out, err) => {
          if (!args[0]) return err('which: missing argument');
          if (COMMANDS[args[0]]) out('/usr/bin/' + args[0]);
          else err(args[0] + ' not found');
        },
      },
      type: {
        category: 'Shell, Utilities & Help',
        usage: 'type <command>',
        description: 'Describe how a command is interpreted.',
        handler: (args, out, err) => {
          if (!args[0]) return err('type: missing argument');
          if (aliases[args[0]]) out(args[0] + " is aliased to `" + aliases[args[0]] + "'");
          else if (COMMANDS[args[0]]) out(args[0] + ' is a shell builtin');
          else err('bash: type: ' + args[0] + ': not found');
        },
      },
      man: {
        category: 'Shell, Utilities & Help',
        usage: 'man <command>',
        description: 'Display manual page for a command.',
        handler: (args, out, err) => {
          if (!args[0]) return err('What manual page do you want?');
          const entry = COMMANDS[args[0]];
          if (!entry) return err('No manual entry for ' + args[0]);
          out('NAME');
          out('    ' + args[0] + ' - ' + entry.description);
          out('SYNOPSIS');
          out('    ' + entry.usage);
          out('CATEGORY');
          out('    ' + entry.category);
        },
      },
      help: {
        category: 'Shell, Utilities & Help',
        usage: 'help',
        description: 'List all supported commands by category.',
        handler: (_args, out) => {
          CATEGORIES.forEach((cat) => {
            const cmds = Object.keys(COMMANDS).filter((k) => COMMANDS[k].category === cat);
            out(cat + ' (' + cmds.length + '):', 'terminal__path');
            out('  ' + cmds.join(', '));
          });
        },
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

      let tokens = tokenize(trimmed);
      if (aliases[tokens[0]]) {
        tokens = [...tokenize(aliases[tokens[0]]), ...tokens.slice(1)];
      }

      let redirOp = null;
      let redirFile = null;
      const redirIdx = tokens.findIndex((t) => t === '>' || t === '>>');
      if (redirIdx !== -1) {
        redirOp = tokens[redirIdx];
        redirFile = tokens[redirIdx + 1];
        if (!redirFile) {
          appendLine("bash: syntax error near unexpected token `newline'", 'terminal__err');
          scrollToBottom();
          return;
        }
        tokens = tokens.slice(0, redirIdx);
      }

      const cmd = tokens[0];
      const args = tokens.slice(1);
      const entry = Object.prototype.hasOwnProperty.call(COMMANDS, cmd) ? COMMANDS[cmd] : null;

      if (!entry) {
        appendLine(cmd + ': command not found', 'terminal__err');
        scrollToBottom();
        return;
      }

      const captured = [];
      const out = (text, cls) => {
        if (redirOp) captured.push(String(text));
        else appendLine(String(text), cls || 'terminal__out');
      };
      const err = (text) => appendLine(String(text), 'terminal__err');

      entry.handler(args, out, err);

      if (redirOp && redirFile) {
        const wErr = writeFile(normalizePath(redirFile), captured.join('\n'), redirOp === '>>');
        if (wErr) appendLine(wErr, 'terminal__err');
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
        env = createInitialEnv();
        aliases = { ll: 'ls -la', la: 'ls -a' };
        cwd = HOME;
        prevCwd = HOME;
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
