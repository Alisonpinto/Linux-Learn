/* Interactive browser-based Linux terminal simulator (50 commands + 3 paired). */
(function () {
  const MAX_SYMLINK_DEPTH = 16;
  const MAX_ALIAS_DEPTH = 16;
  const HOME = '/home/learner';
  const USER = 'learner';
  const HOST = 'linuxlearn';
  const UID = 1000;
  const GID = 1000;

  const CATEGORIES = [
    'File & Directory Navigation',
    'File Operations',
    'Text Viewing & Processing',
    'System Info & Identity',
    'Shell, Utilities & Help',
  ];

  const byteLength = (text) => {
    const str = String(text || '');
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).length;
    return str.length;
  };

  const cloneState = (value) => JSON.parse(JSON.stringify(value));

  const pad2 = (n) => String(n).padStart(2, '0');

  const formatLsTime = (ms) => {
    const d = new Date(ms);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getMonth()] + ' ' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  };

  const formatStatTime = (ms) => {
    const d = new Date(ms);
    const offsetMin = -d.getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const absOff = Math.abs(offsetMin);
    const tz = sign + pad2(Math.floor(absOff / 60)) + pad2(absOff % 60);
    return (
      d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()) + '.000000000 ' + tz
    );
  };

  const formatLinuxDate = (d) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const tzMatch = d.toTimeString().match(/\(([^)]+)\)/);
    let tz = 'UTC';
    if (tzMatch && tzMatch[1]) {
      const words = tzMatch[1].trim().split(/\s+/);
      tz = words.length > 1 ? words.map((w) => w[0]).join('').toUpperCase() : words[0].slice(0, 5).toUpperCase();
    }
    return (
      days[d.getDay()] + ' ' + months[d.getMonth()] + ' ' + pad2(d.getDate()) + ' ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()) + ' ' +
      tz + ' ' + d.getFullYear()
    );
  };

  const formatBytes = (bytes, human) => {
    if (!human) return String(bytes);
    if (bytes < 1024) return String(bytes);
    const units = ['K', 'M', 'G', 'T'];
    let val = bytes / 1024;
    let idx = 0;
    while (val >= 1024 && idx < units.length - 1) {
      val /= 1024;
      idx++;
    }
    return (val < 10 ? val.toFixed(1) : Math.round(val)) + units[idx];
  };

  const makeDirNode = (children, mtime, opts) => ({
    type: 'dir',
    permissions: (opts && opts.permissions) || 'drwxr-xr-x',
    mode: (opts && opts.mode) || '0755',
    owner: (opts && opts.owner) || USER,
    group: (opts && opts.group) || USER,
    size: 4096,
    mtime,
    children,
  });

  const makeFileNode = (content, mtime, opts) => ({
    type: 'file',
    permissions: (opts && opts.permissions) || '-rw-r--r--',
    mode: (opts && opts.mode) || '0644',
    owner: (opts && opts.owner) || USER,
    group: (opts && opts.group) || USER,
    size: byteLength(content),
    mtime,
    content,
  });

  const makeLinkNode = (target, mtime, opts) => ({
    type: 'symlink',
    permissions: 'lrwxrwxrwx',
    mode: '0777',
    owner: (opts && opts.owner) || USER,
    group: (opts && opts.group) || USER,
    size: byteLength(target),
    mtime,
    target,
  });

  const createInitialFs = (baseTime) => ({
    '/': makeDirNode(['home', 'etc', 'usr', 'var', 'tmp'], baseTime, { owner: 'root', group: 'root' }),
    '/home': makeDirNode(['learner'], baseTime, { owner: 'root', group: 'root' }),
    '/etc': makeDirNode(['os-release', 'hostname', 'passwd'], baseTime, { owner: 'root', group: 'root' }),
    '/etc/os-release': makeFileNode(
      'NAME="LinuxLearn OS"\nVERSION="1.0 (Browser)"\nID=linuxlearn\nPRETTY_NAME="LinuxLearn OS 1.0"',
      baseTime,
      { owner: 'root', group: 'root' }
    ),
    '/etc/hostname': makeFileNode('linuxlearn', baseTime, { owner: 'root', group: 'root' }),
    '/etc/passwd': makeFileNode(
      'root:x:0:0:root:/root:/bin/bash\nlearner:x:1000:1000:LinuxLearn User:/home/learner:/bin/bash\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin',
      baseTime,
      { owner: 'root', group: 'root' }
    ),
    '/usr': makeDirNode(['bin'], baseTime, { owner: 'root', group: 'root' }),
    '/usr/bin': makeDirNode([], baseTime, { owner: 'root', group: 'root' }),
    '/var': makeDirNode(['log'], baseTime, { owner: 'root', group: 'root' }),
    '/var/log': makeDirNode(['syslog'], baseTime, { owner: 'root', group: 'root' }),
    '/var/log/syslog': makeFileNode(
      'linuxlearn kernel: virtual filesystem initialized\nlinuxlearn systemd[1]: started browser sandbox session',
      baseTime,
      { owner: 'root', group: 'root' }
    ),
    '/tmp': makeDirNode([], baseTime, { owner: 'root', group: 'root', permissions: 'drwxrwxrwt', mode: '1777' }),
    '/home/learner': makeDirNode(
      ['.bashrc', '.profile', 'Documents', 'Projects', 'notes.txt', 'README.md'],
      baseTime
    ),
    '/home/learner/.bashrc': makeFileNode(
      '# ~/.bashrc: executed by bash for interactive shells\nexport EDITOR=nano\nalias ll="ls -la"\nalias la="ls -a"',
      baseTime
    ),
    '/home/learner/.profile': makeFileNode(
      '# ~/.profile: login shell settings\nPATH="/usr/local/bin:/usr/bin:/bin"',
      baseTime
    ),
    '/home/learner/Documents': makeDirNode(
      ['cheatsheet.txt', 'samples.txt', 'samples_v2.txt', 'users.csv'],
      baseTime
    ),
    '/home/learner/Documents/cheatsheet.txt': makeFileNode(
      [
        'pwd      - print working directory',
        'ls -la   - list all files with details',
        'cd       - change directory',
        'tree     - display directory tree',
        'cat      - print file contents',
        'mkdir    - create directory',
        'touch    - create empty file or update timestamp',
        'cp       - copy files or directories',
        'mv       - move or rename files',
        'rm       - remove files or directories',
        'grep     - search text patterns',
        'echo     - print text or redirect (> / >>)',
      ].join('\n'),
      baseTime
    ),
    '/home/learner/Documents/samples.txt': makeFileNode(
      'banana\napple\napple\ncherry\ndate\nbanana',
      baseTime
    ),
    '/home/learner/Documents/samples_v2.txt': makeFileNode(
      'banana\napricot\napple\ncherry\nelderberry\nbanana',
      baseTime
    ),
    '/home/learner/Documents/users.csv': makeFileNode(
      'name,role,shell\nalice,admin,/bin/bash\nbob,developer,/bin/zsh\nlearner,student,/bin/bash',
      baseTime
    ),
    '/home/learner/Projects': makeDirNode(['hello.sh', 'config.json'], baseTime),
    '/home/learner/Projects/hello.sh': makeFileNode(
      '#!/bin/bash\necho "Hello from LinuxLearn!"',
      baseTime,
      { permissions: '-rwxr-xr-x', mode: '0755' }
    ),
    '/home/learner/Projects/config.json': makeFileNode(
      '{\n  "name": "linuxlearn",\n  "mode": "sandbox",\n  "commands": 50\n}',
      baseTime
    ),
    '/home/learner/notes.txt': makeFileNode(
      'Linux practice notes:\n- Everything in Linux is a file.\n- Try `ls -la` to inspect hidden dotfiles.\n- Use `help` to see all 50 supported commands.',
      baseTime
    ),
    '/home/learner/README.md': makeFileNode(
      '# LinuxLearn Sandbox\n\nWelcome! Try running `ls -la`, `tree`, `neofetch`, or `man grep`.',
      baseTime
    ),
  });

  const createInitialEnv = () => ({
    USER,
    HOME,
    SHELL: '/bin/bash',
    HOSTNAME: HOST,
    PWD: HOME,
    OLDPWD: HOME,
    PATH: '/usr/local/bin:/usr/bin:/bin',
    TERM: 'xterm-256color',
  });

  const createInitialAliases = () => ({
    ll: 'ls -la',
    la: 'ls -a',
  });

  const joinPath = (dir, name) => (dir === '/' ? '/' + name : dir + '/' + name);

  const parentOf = (path) => {
    if (!path || path === '/') return '/';
    const cleaned = path.replace(/\/+$/, '') || '/';
    if (cleaned === '/') return '/';
    const idx = cleaned.lastIndexOf('/');
    return idx <= 0 ? '/' : cleaned.slice(0, idx);
  };

  const baseOf = (path) => {
    if (!path || path === '/') return '/';
    const cleaned = path.replace(/\/+$/, '') || '/';
    if (cleaned === '/') return '/';
    const idx = cleaned.lastIndexOf('/');
    return cleaned.slice(idx + 1);
  };

  const escapeRegex = (str) => str.replace(/[.+^${}()|[\]\\]/g, '\\$&');

  const globToRegex = (pattern) => {
    const body = pattern.split('').map((ch) => {
      if (ch === '*') return '.*';
      if (ch === '?') return '.';
      return escapeRegex(ch);
    }).join('');
    return new RegExp('^' + body + '$');
  };

  const parseFieldSpec = (spec) => {
    const ranges = [];
    const parts = spec.split(',');
    for (const part of parts) {
      if (!part) return null;
      if (/^\d+$/.test(part)) {
        const n = parseInt(part, 10);
        if (n < 1) return null;
        ranges.push([n, n]);
      } else if (/^(\d*)-(\d*)$/.test(part)) {
        const m = part.match(/^(\d*)-(\d*)$/);
        if (!m[1] && !m[2]) return null;
        const start = m[1] ? parseInt(m[1], 10) : 1;
        const end = m[2] ? parseInt(m[2], 10) : Infinity;
        if (start < 1 || end < start) return null;
        ranges.push([start, end]);
      } else {
        return null;
      }
    }
    return ranges;
  };

  const expandTrSet = (set) => {
    const out = [];
    for (let i = 0; i < set.length; i++) {
      if (i + 2 < set.length && set[i + 1] === '-') {
        const start = set.charCodeAt(i);
        const end = set.charCodeAt(i + 2);
        if (start <= end) {
          for (let c = start; c <= end; c++) out.push(String.fromCharCode(c));
          i += 2;
          continue;
        }
      }
      out.push(set[i]);
    }
    return out;
  };

  const expandEnvVars = (str, env, lastExitCode) =>
    str.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*|\?)\}|\$([A-Za-z_][A-Za-z0-9_]*|\?)/g, (_match, braced, bare) => {
      const key = braced !== undefined ? braced : bare;
      if (key === '?') return String(lastExitCode);
      return Object.prototype.hasOwnProperty.call(env, key) ? String(env[key]) : '';
    });

  // Single-pass quote/escape/operator-aware lexer that preserves quoted vs unquoted metadata.
  const lex = (input, env, lastExitCode) => {
    const tokens = [];
    let current = '';
    let hasToken = false;
    let quoted = false;
    let quote = null;

    const flush = () => {
      if (hasToken) {
        tokens.push({ value: current, quoted, op: null });
        current = '';
        hasToken = false;
        quoted = false;
      }
    };

    for (let i = 0; i < input.length; i++) {
      const ch = input[i];

      if (quote === "'") {
        if (ch === "'") {
          quote = null;
        } else {
          current += ch;
        }
        continue;
      }

      if (quote === '"') {
        if (ch === '"') {
          quote = null;
        } else if (ch === '\\' && i + 1 < input.length) {
          const next = input[i + 1];
          if (next === '"' || next === '\\' || next === '$' || next === '`') {
            current += next;
            i++;
          } else {
            current += ch;
          }
        } else if (ch === '$') {
          const rest = input.slice(i);
          const m = rest.match(/^\$\{([A-Za-z_][A-Za-z0-9_]*|\?)\}|^\$([A-Za-z_][A-Za-z0-9_]*|\?)/);
          if (m) {
            current += expandEnvVars(m[0], env, lastExitCode);
            i += m[0].length - 1;
          } else {
            current += ch;
          }
        } else {
          current += ch;
        }
        continue;
      }

      if (ch === "'" || ch === '"') {
        quote = ch;
        hasToken = true;
        quoted = true;
      } else if (ch === '\\' && i + 1 < input.length) {
        current += input[++i];
        hasToken = true;
      } else if (ch === '>') {
        flush();
        if (input[i + 1] === '>') {
          tokens.push({ value: '>>', quoted: false, op: '>>' });
          i++;
        } else {
          tokens.push({ value: '>', quoted: false, op: '>' });
        }
      } else if (/\s/.test(ch)) {
        flush();
      } else if (ch === '$') {
        hasToken = true;
        const rest = input.slice(i);
        const m = rest.match(/^\$\{([A-Za-z_][A-Za-z0-9_]*|\?)\}|^\$([A-Za-z_][A-Za-z0-9_]*|\?)/);
        if (m) {
          current += expandEnvVars(m[0], env, lastExitCode);
          i += m[0].length - 1;
        } else {
          current += ch;
        }
      } else {
        current += ch;
        hasToken = true;
      }
    }

    if (quote) {
      return { error: "bash: unexpected EOF while looking for matching `" + quote + "'" };
    }
    flush();
    return { tokens };
  };

  const computeLcsDiff = (a, b) => {
    const m = a.length;
    const n = b.length;
    if (m * n > 250000) {
      const out = [];
      const max = Math.max(m, n);
      for (let i = 0; i < max; i++) {
        if (a[i] !== b[i]) {
          if (a[i] !== undefined) out.push('< ' + a[i]);
          if (b[i] !== undefined) out.push('> ' + b[i]);
        }
      }
      return out;
    }

    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const ops = [];
    let i = 0, j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) {
        ops.push({ type: 'eq', aIdx: i, bIdx: j });
        i++;
        j++;
      } else if (i < m && (j === n || dp[i + 1][j] >= dp[i][j + 1])) {
        ops.push({ type: 'del', aIdx: i, line: a[i] });
        i++;
      } else {
        ops.push({ type: 'add', bIdx: j, line: b[j] });
        j++;
      }
    }

    const fmtRange = (start, end) => (start === end ? String(start) : start + ',' + end);
    const out = [];
    let k = 0;
    while (k < ops.length) {
      if (ops[k].type === 'eq') {
        k++;
        continue;
      }
      const dels = [];
      const adds = [];
      while (k < ops.length && ops[k].type !== 'eq') {
        if (ops[k].type === 'del') dels.push(ops[k]);
        else adds.push(ops[k]);
        k++;
      }
      if (dels.length && adds.length) {
        const aRange = fmtRange(dels[0].aIdx + 1, dels[dels.length - 1].aIdx + 1);
        const bRange = fmtRange(adds[0].bIdx + 1, adds[adds.length - 1].bIdx + 1);
        out.push(aRange + 'c' + bRange);
        dels.forEach((d) => out.push('< ' + d.line));
        out.push('---');
        adds.forEach((x) => out.push('> ' + x.line));
      } else if (dels.length) {
        const prevB = dels[0].aIdx > 0 ? ops.slice(0, k).filter((o) => o.type === 'eq' || o.type === 'add').length : 0;
        out.push(fmtRange(dels[0].aIdx + 1, dels[dels.length - 1].aIdx + 1) + 'd' + prevB);
        dels.forEach((d) => out.push('< ' + d.line));
      } else {
        const prevA = adds[0].bIdx > 0 ? ops.slice(0, k).filter((o) => o.type === 'eq' || o.type === 'del').length : 0;
        out.push(prevA + 'a' + fmtRange(adds[0].bIdx + 1, adds[adds.length - 1].bIdx + 1));
        adds.forEach((x) => out.push('> ' + x.line));
      }
    }
    return out;
  };

  const detectFileType = (path, node, resolved) => {
    if (node.type === 'dir') return 'directory';
    if (node.type === 'symlink') {
      if (!resolved || !resolved.node) return 'broken symbolic link to ' + node.target;
      return 'symbolic link to ' + node.target;
    }
    const content = node.content || '';
    if (content.length === 0) return 'empty';
    const firstLine = content.split('\n')[0] || '';
    const lowerPath = path.toLowerCase();
    if (/^#!\s*\/(usr\/bin\/env\s+)?bash\b/.test(firstLine)) {
      return 'Bourne-Again shell script, ASCII text executable';
    }
    if (/^#!\s*\/(usr\/bin\/env\s+)?sh\b/.test(firstLine)) {
      return 'POSIX shell script, ASCII text executable';
    }
    if (lowerPath.endsWith('.json')) {
      try {
        JSON.parse(content);
        return 'JSON text data';
      } catch (_e) {
        /* fall through */
      }
    } else if (/^\s*[\[{]/.test(content)) {
      try {
        JSON.parse(content);
        return 'JSON text data';
      } catch (_e) {
        /* fall through */
      }
    }
    if (lowerPath.endsWith('.html') || lowerPath.endsWith('.htm') || /^<!doctype html|^<html/i.test(content.trim())) {
      return 'HTML document, ASCII text';
    }
    if (lowerPath.endsWith('.md')) return 'Markdown document, ASCII text';
    if (lowerPath.endsWith('.csv')) return 'CSV text';
    if (lowerPath.endsWith('.sh')) return 'shell script, ASCII text';
    return /[^\x00-\x7f]/.test(content) ? 'Unicode text, UTF-8 text' : 'ASCII text';
  };

  const splitLines = (text) => (text === '' ? [] : text.split('\n'));

  const parseLineCountArg = (args, cmdName) => {
    let n = 10;
    const files = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-n') {
        if (i + 1 >= args.length) return { err: cmdName + ": option requires an argument -- 'n'" };
        const raw = args[++i];
        if (!/^\d+$/.test(raw)) return { err: cmdName + ": invalid number of lines: '" + raw + "'" };
        n = parseInt(raw, 10);
      } else if (/^-n(\d+)$/.test(a)) {
        n = parseInt(a.slice(2), 10);
      } else if (/^-n(.+)$/.test(a)) {
        return { err: cmdName + ": invalid number of lines: '" + a.slice(2) + "'" };
      } else if (/^-(\d+)$/.test(a)) {
        n = parseInt(a.slice(1), 10);
      } else if (a.startsWith('-') && a.length > 1) {
        return { err: cmdName + ": invalid option -- '" + a[1] + "'" };
      } else {
        files.push(a);
      }
    }
    return { n, files };
  };

  const parseSimpleFlags = (args, allowed, cmdName, argMeta) => {
    const flags = new Set();
    const rest = [];
    const restMeta = [];
    let endOfFlags = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (endOfFlags || a === '-' || !a.startsWith('-')) {
        rest.push(a);
        if (argMeta) restMeta.push(argMeta[i]);
      } else if (a === '--') {
        endOfFlags = true;
      } else {
        for (const ch of a.slice(1)) {
          if (!allowed.includes(ch)) {
            return { err: cmdName + ": invalid option -- '" + ch + "'" };
          }
          flags.add(ch);
        }
      }
    }
    return { flags, rest, restMeta };
  };

  const COMMANDS = {
    // 1. File & Directory Navigation (10)
    ls: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/ls',
      summary: 'List directory contents.',
      usage: 'ls [-a] [-l] [-h] [path...]',
      options: [
        '-a  do not ignore entries starting with .',
        '-l  use a long listing format',
        '-h  with -l, print human-readable sizes',
      ],
      examples: ['ls', 'ls -la', 'ls -lh Documents'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'alh', 'ls');
        if (parsed.err) return ctx.err(parsed.err);
        const showAll = parsed.flags.has('a');
        const longFmt = parsed.flags.has('l');
        const human = parsed.flags.has('h');
        const targets = parsed.rest.length ? parsed.rest : ['.'];
        const showHeader = targets.length > 1;

        targets.forEach((rawArg, idx) => {
          const forceFollow = rawArg.endsWith('/');
          const res = ctx.lookup(rawArg, forceFollow);
          if (res.error) return ctx.err('ls: cannot access ' + "'" + rawArg + "': " + res.error);
          if (!res.node) return ctx.err("ls: cannot access '" + rawArg + "': No such file or directory");

          if (showHeader && idx > 0) ctx.out('');
          if (res.node.type !== 'dir') {
            if (longFmt) {
              ctx.outPre(formatLongEntry(rawArg, res.node, human));
            } else {
              const cls = res.node.type === 'symlink' ? 'terminal__path' : 'terminal__out';
              ctx.out(rawArg, cls);
            }
            return;
          }

          if (showHeader) ctx.out(rawArg + ':');
          let items = [...res.node.children].sort();
          if (showAll) items = ['.', '..', ...items];
          else items = items.filter((name) => !name.startsWith('.'));

          if (longFmt) {
            const totalBlocks = items.reduce((sum, name) => {
              if (name === '.' || name === '..') return sum + 4;
              const child = ctx.fs[joinPath(res.path, name)];
              if (!child) return sum;
              return sum + (child.type === 'dir' ? 4 : Math.max(1, Math.ceil(child.size / 1024)));
            }, 0);
            ctx.outPre('total ' + totalBlocks);
            items.forEach((name) => {
              const isDot = name === '.' || name === '..';
              const childPath = isDot ? (name === '.' ? res.path : parentOf(res.path)) : joinPath(res.path, name);
              const child = ctx.fs[childPath];
              if (!child) return;
              ctx.outPre(formatLongEntry(name, child, human));
            });
          } else if (items.length) {
            const segments = [];
            items.forEach((name, i) => {
              if (i > 0) segments.push({ text: '  ' });
              const isDot = name === '.' || name === '..';
              const child = isDot ? res.node : ctx.fs[joinPath(res.path, name)];
              if (child && child.type === 'dir') {
                segments.push({ text: name + (isDot ? '' : '/'), cls: 'terminal__path' });
              } else if (child && child.type === 'symlink') {
                segments.push({ text: name, cls: 'terminal__path' });
              } else if (child && child.permissions && child.permissions.includes('x')) {
                segments.push({ text: name, cls: 'terminal__prompt' });
              } else {
                segments.push({ text: name });
              }
            });
            ctx.outSegments(segments);
          }
        });
      },
    },
    pwd: {
      category: 'File & Directory Navigation',
      type: 'builtin',
      path: null,
      summary: 'Print the current working directory.',
      usage: 'pwd',
      options: [],
      examples: ['pwd'],
      handler: (_args, ctx) => ctx.out(ctx.getCwd()),
    },
    cd: {
      category: 'File & Directory Navigation',
      type: 'builtin',
      path: null,
      summary: 'Change the current working directory.',
      usage: 'cd [dir|-|~|..]',
      options: [
        '-  switch to the previous working directory (OLDPWD) and print it',
        '~  switch to home directory (/home/learner)',
      ],
      examples: ['cd Documents', 'cd ..', 'cd -', 'cd ~'],
      handler: (args, ctx) => {
        if (args.length > 1) return ctx.err('bash: cd: too many arguments');
        const arg = args[0] === undefined ? '~' : args[0];
        if (arg === '-') {
          const target = ctx.getPrevCwd();
          ctx.setCwd(target);
          ctx.out(target);
          return;
        }
        const res = ctx.lookup(arg, true);
        if (res.error) return ctx.err('cd: ' + arg + ': ' + res.error);
        if (!res.node) return ctx.err('cd: ' + arg + ': No such file or directory');
        if (res.node.type !== 'dir') return ctx.err('cd: ' + arg + ': Not a directory');
        ctx.setCwd(res.path);
      },
    },
    tree: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/tree',
      summary: 'Display directory contents in a tree-like format.',
      usage: 'tree [-a] [dir]',
      options: ['-a  all files are listed (including hidden dotfiles)'],
      examples: ['tree', 'tree Documents', 'tree -a'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'a', 'tree');
        if (parsed.err) return ctx.err(parsed.err);
        const showAll = parsed.flags.has('a');
        const label = parsed.rest[0] || '.';
        const res = ctx.lookup(label, true);
        if (res.error) return ctx.err("tree: '" + label + "': " + res.error);
        if (!res.node) return ctx.err("tree: '" + label + "': No such file or directory");
        if (res.node.type !== 'dir') return ctx.err("tree: '" + label + "': Not a directory");

        let dirCount = 0;
        let fileCount = 0;
        ctx.outPre(label, 'terminal__path');

        const walk = (dirPath, prefix) => {
          const node = ctx.fs[dirPath];
          if (!node || node.type !== 'dir') return;
          const children = [...node.children]
            .filter((name) => showAll || !name.startsWith('.'))
            .sort();
          children.forEach((name, idx) => {
            const isLast = idx === children.length - 1;
            const childPath = joinPath(dirPath, name);
            const child = ctx.fs[childPath];
            if (!child) return;
            const branch = prefix + (isLast ? '└── ' : '├── ');
            if (child.type === 'dir') {
              dirCount++;
              ctx.outSegments([{ text: branch }, { text: name, cls: 'terminal__path' }], 'terminal__line--pre');
              walk(childPath, prefix + (isLast ? '    ' : '│   '));
            } else if (child.type === 'symlink') {
              fileCount++;
              ctx.outSegments(
                [{ text: branch }, { text: name, cls: 'terminal__path' }, { text: ' -> ' + child.target }],
                'terminal__line--pre'
              );
            } else {
              fileCount++;
              ctx.outPre(branch + name);
            }
          });
        };

        walk(res.path, '');
        ctx.out('');
        ctx.out(
          dirCount + ' ' + (dirCount === 1 ? 'directory' : 'directories') + ', ' +
          fileCount + ' ' + (fileCount === 1 ? 'file' : 'files')
        );
      },
    },
    stat: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/stat',
      summary: 'Display file or directory status and metadata.',
      usage: 'stat <path...>',
      options: [],
      examples: ['stat notes.txt', 'stat Documents'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('stat: missing operand');
        args.forEach((raw) => {
          const res = ctx.lookup(raw, false);
          if (res.error) return ctx.err("stat: cannot stat '" + raw + "': " + res.error);
          if (!res.node) return ctx.err("stat: cannot stat '" + raw + "': No such file or directory");
          const node = res.node;
          const typeLabel =
            node.type === 'dir'
              ? 'directory'
              : node.type === 'symlink'
                ? 'symbolic link'
                : node.size === 0
                  ? 'regular empty file'
                  : 'regular file';
          const blocks = node.type === 'dir' ? 8 : Math.ceil(node.size / 512);
          const ownerId = node.owner === 'root' ? 0 : UID;
          const groupId = node.group === 'root' ? 0 : GID;
          const fileLine = node.type === 'symlink' ? raw + ' -> ' + node.target : raw;
          const ts = formatStatTime(node.mtime);
          ctx.outPre('  File: ' + fileLine);
          ctx.outPre('  Size: ' + String(node.size).padEnd(10, ' ') + 'Blocks: ' + String(blocks).padEnd(11, ' ') + 'IO Block: 4096   ' + typeLabel);
          ctx.outPre(
            'Access: (' + node.mode + '/' + node.permissions + ')  ' +
            'Uid: (' + String(ownerId).padStart(4, ' ') + '/' + node.owner.padStart(8, ' ') + ')   ' +
            'Gid: (' + String(groupId).padStart(4, ' ') + '/' + node.group.padStart(8, ' ') + ')'
          );
          ctx.outPre('Access: ' + ts);
          ctx.outPre('Modify: ' + ts);
          ctx.outPre('Change: ' + ts);
        });
      },
    },
    file: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/file',
      summary: 'Determine file type.',
      usage: 'file <path...>',
      options: [],
      examples: ['file README.md', 'file Projects/hello.sh', 'file Projects/config.json'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('file: missing operand');
        args.forEach((raw) => {
          const res = ctx.lookup(raw, false);
          if (res.error) return ctx.err(raw + ': cannot open (' + res.error + ')');
          if (!res.node) return ctx.err(raw + ': cannot open (No such file or directory)');
          const resolved = res.node.type === 'symlink' ? ctx.lookup(raw, true) : res;
          ctx.out(raw + ': ' + detectFileType(res.path, res.node, resolved));
        });
      },
    },
    basename: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/basename',
      summary: 'Strip directory and optional suffix from filenames.',
      usage: 'basename <path> [suffix]',
      options: [],
      examples: ['basename /home/learner/notes.txt', 'basename notes.txt .txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('basename: missing operand');
        const name = baseOf(args[0]);
        const suffix = args[1];
        if (suffix && name !== suffix && name.endsWith(suffix)) {
          ctx.out(name.slice(0, -suffix.length));
        } else {
          ctx.out(name);
        }
      },
    },
    dirname: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/dirname',
      summary: 'Strip last non-slash component from file name.',
      usage: 'dirname <path>',
      options: [],
      examples: ['dirname /home/learner/notes.txt', 'dirname notes.txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('dirname: missing operand');
        const cleaned = args[0].replace(/\/+$/, '');
        if (!cleaned) return ctx.out('/');
        if (!cleaned.includes('/')) return ctx.out('.');
        ctx.out(parentOf(cleaned));
      },
    },
    realpath: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/realpath',
      summary: 'Print the resolved canonical absolute path.',
      usage: 'realpath <path...>',
      options: [],
      examples: ['realpath .', 'realpath Documents/../notes.txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('realpath: missing operand');
        args.forEach((raw) => {
          const res = ctx.lookup(raw, true);
          if (res.error) return ctx.err('realpath: ' + raw + ': ' + res.error);
          if (!res.node) return ctx.err('realpath: ' + raw + ': No such file or directory');
          ctx.out(res.path);
        });
      },
    },
    locate: {
      category: 'File & Directory Navigation',
      type: 'binary',
      path: '/usr/bin/locate',
      summary: 'Find paths by substring across the virtual filesystem.',
      usage: 'locate [-i] <pattern>',
      options: ['-i  ignore case distinctions when matching'],
      examples: ['locate .txt', 'locate -i readme'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'i', 'locate');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.rest.length) return ctx.err('locate: no pattern to search for specified');
        const ignoreCase = parsed.flags.has('i');
        const query = ignoreCase ? parsed.rest[0].toLowerCase() : parsed.rest[0];
        let matched = false;
        Object.keys(ctx.fs).sort().forEach((p) => {
          const hay = ignoreCase ? p.toLowerCase() : p;
          if (hay.includes(query)) {
            ctx.out(p);
            matched = true;
          }
        });
        if (!matched) ctx.setExitCode(1);
      },
    },

    // 2. File Operations (10)
    mkdir: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/mkdir',
      summary: 'Create directories.',
      usage: 'mkdir [-p] <dir...>',
      options: ['-p  no error if existing, make parent directories as needed'],
      examples: ['mkdir lab', 'mkdir -p projects/linux/scripts'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'p', 'mkdir');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.rest.length) return ctx.err('mkdir: missing operand');
        const parents = parsed.flags.has('p');
        const now = Date.now();

        parsed.rest.forEach((raw) => {
          const target = ctx.normalizePath(raw);
          if (parents) {
            const parts = target.split('/').filter(Boolean);
            let cur = '';
            for (const part of parts) {
              const next = cur + '/' + part;
              const existing = ctx.fs[next];
              if (existing) {
                if (existing.type !== 'dir') {
                  return ctx.err("mkdir: cannot create directory '" + raw + "': Not a directory");
                }
              } else {
                const p = cur || '/';
                ctx.fs[p].children.push(part);
                ctx.fs[p].mtime = now;
                ctx.fs[next] = makeDirNode([], now);
              }
              cur = next;
            }
          } else {
            if (ctx.fs[target]) {
              return ctx.err("mkdir: cannot create directory '" + raw + "': File exists");
            }
            const pDir = parentOf(target);
            const pNode = ctx.lookup(pDir, true);
            if (!pNode.node || pNode.node.type !== 'dir') {
              return ctx.err("mkdir: cannot create directory '" + raw + "': No such file or directory");
            }
            const finalPath = joinPath(pNode.path, baseOf(target));
            if (ctx.fs[finalPath]) {
              return ctx.err("mkdir: cannot create directory '" + raw + "': File exists");
            }
            pNode.node.children.push(baseOf(target));
            pNode.node.mtime = now;
            ctx.fs[finalPath] = makeDirNode([], now);
          }
        });
      },
    },
    rmdir: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/rmdir',
      summary: 'Remove empty directories.',
      usage: 'rmdir <dir...>',
      options: [],
      examples: ['rmdir temp', 'rmdir lab'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('rmdir: missing operand');
        args.forEach((raw) => {
          const target = ctx.normalizePath(raw);
          if (target === '/' || target === ctx.getCwd() || target === HOME) {
            return ctx.err("rmdir: failed to remove '" + raw + "': Device or resource busy");
          }
          const node = ctx.fs[target];
          if (!node) return ctx.err("rmdir: failed to remove '" + raw + "': No such file or directory");
          if (node.type !== 'dir') return ctx.err("rmdir: failed to remove '" + raw + "': Not a directory");
          if (node.children.length) return ctx.err("rmdir: failed to remove '" + raw + "': Directory not empty");
          ctx.removeRecursive(target);
        });
      },
    },
    touch: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/touch',
      summary: 'Create empty files or update modification timestamps.',
      usage: 'touch <file...>',
      options: [],
      examples: ['touch todo.txt', 'touch notes.txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('touch: missing file operand');
        const now = Date.now();
        args.forEach((raw) => {
          const res = ctx.lookup(raw, true);
          if (res.error) return ctx.err("touch: cannot touch '" + raw + "': " + res.error);
          if (res.node) {
            res.node.mtime = now;
            return;
          }
          const errMsg = ctx.writeFile(res.path, '', false);
          if (errMsg) ctx.err(errMsg);
        });
      },
    },
    cp: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/cp',
      summary: 'Copy files and directories.',
      usage: 'cp [-r] <source> <dest>',
      options: ['-r, -R  copy directories recursively'],
      examples: ['cp notes.txt notes-backup.txt', 'cp -r Documents DocsCopy'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'rRf', 'cp');
        if (parsed.err) return ctx.err(parsed.err);
        const recursive = parsed.flags.has('r') || parsed.flags.has('R');
        if (parsed.rest.length < 1) return ctx.err('cp: missing file operand');
        if (parsed.rest.length < 2) return ctx.err("cp: missing destination file operand after '" + parsed.rest[0] + "'");
        const srcRaw = parsed.rest[0];
        const dstRaw = parsed.rest[1];
        const srcRes = ctx.lookup(srcRaw, false);
        if (srcRes.error) return ctx.err("cp: cannot stat '" + srcRaw + "': " + srcRes.error);
        if (!srcRes.node) return ctx.err("cp: cannot stat '" + srcRaw + "': No such file or directory");
        if (srcRes.node.type === 'dir' && !recursive) {
          return ctx.err("cp: -r not specified; omitting directory '" + srcRaw + "'");
        }
        const dstRes = ctx.lookup(dstRaw, true);
        let dstPath = dstRes.node && dstRes.node.type === 'dir'
          ? joinPath(dstRes.path, baseOf(srcRes.path))
          : ctx.normalizePath(dstRaw);
        if (srcRes.path === dstPath) {
          return ctx.err("cp: '" + srcRaw + "' and '" + dstRaw + "' are the same file");
        }
        const srcPrefix = srcRes.path === '/' ? '/' : srcRes.path + '/';
        if (srcRes.node.type === 'dir' && dstPath.startsWith(srcPrefix)) {
          return ctx.err("cp: cannot copy a directory, '" + srcRaw + "', into itself, '" + dstRaw + "'");
        }
        const parentNode = ctx.fs[parentOf(dstPath)];
        if (!parentNode || parentNode.type !== 'dir') {
          return ctx.err("cp: cannot create '" + dstRaw + "': No such file or directory");
        }
        if (ctx.fs[dstPath] && ctx.fs[dstPath].type === 'dir' && srcRes.node.type !== 'dir') {
          return ctx.err("cp: cannot overwrite directory '" + dstRaw + "' with non-directory");
        }
        if (ctx.fs[dstPath]) ctx.removeRecursive(dstPath);
        ctx.copyRecursive(srcRes.path, dstPath);
      },
    },
    mv: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/mv',
      summary: 'Move or rename files and directories.',
      usage: 'mv <source> <dest>',
      options: [],
      examples: ['mv notes.txt journal.txt', 'mv journal.txt Documents/'],
      handler: (args, ctx) => {
        if (args.length < 1) return ctx.err('mv: missing file operand');
        if (args.length < 2) return ctx.err("mv: missing destination file operand after '" + args[0] + "'");
        const srcRaw = args[0];
        const dstRaw = args[1];
        const srcRes = ctx.lookup(srcRaw, false);
        if (srcRes.error) return ctx.err("mv: cannot stat '" + srcRaw + "': " + srcRes.error);
        if (!srcRes.node) return ctx.err("mv: cannot stat '" + srcRaw + "': No such file or directory");
        if (srcRes.path === '/' || srcRes.path === HOME) {
          return ctx.err("mv: cannot move '" + srcRaw + "': Permission denied");
        }
        const dstRes = ctx.lookup(dstRaw, true);
        let dstPath = dstRes.node && dstRes.node.type === 'dir'
          ? joinPath(dstRes.path, baseOf(srcRes.path))
          : ctx.normalizePath(dstRaw);
        if (srcRes.path === dstPath) return;
        const srcPrefix = srcRes.path === '/' ? '/' : srcRes.path + '/';
        if (srcRes.node.type === 'dir' && dstPath.startsWith(srcPrefix)) {
          return ctx.err("mv: cannot move '" + srcRaw + "' to a subdirectory of itself, '" + dstRaw + "'");
        }
        const parentNode = ctx.fs[parentOf(dstPath)];
        if (!parentNode || parentNode.type !== 'dir') {
          return ctx.err("mv: cannot move '" + srcRaw + "' to '" + dstRaw + "': No such file or directory");
        }
        if (ctx.fs[dstPath]) {
          if (ctx.fs[dstPath].type === 'dir' && srcRes.node.type !== 'dir') {
            return ctx.err("mv: cannot overwrite directory '" + dstRaw + "' with non-directory");
          }
          ctx.removeRecursive(dstPath);
        }
        ctx.copyRecursive(srcRes.path, dstPath);
        ctx.removeRecursive(srcRes.path);
      },
    },
    rm: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/rm',
      summary: 'Remove files or directories.',
      usage: 'rm [-r|-rf] <path...>',
      options: [
        '-r, -R  remove directories and their contents recursively',
        '-f      ignore nonexistent files, never prompt',
      ],
      examples: ['rm temp.txt', 'rm -r old-dir', 'rm -rf missing.txt'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'rRf', 'rm');
        if (parsed.err) return ctx.err(parsed.err);
        const recursive = parsed.flags.has('r') || parsed.flags.has('R');
        const force = parsed.flags.has('f');
        if (!parsed.rest.length) {
          if (!force) ctx.err('rm: missing operand');
          return;
        }
        parsed.rest.forEach((raw) => {
          if (raw === '.' || raw === '..') {
            return ctx.err("rm: refusing to remove '.' or '..' directory: skipping '" + raw + "'");
          }
          const target = ctx.normalizePath(raw);
          const curCwd = ctx.getCwd();
          if (target === '/' || target === HOME || target === curCwd || curCwd.startsWith(target + '/')) {
            return ctx.err("rm: refusing to remove '" + raw + "'");
          }
          const node = ctx.fs[target];
          if (!node) {
            if (!force) ctx.err("rm: cannot remove '" + raw + "': No such file or directory");
            return;
          }
          if (node.type === 'dir' && !recursive) {
            return ctx.err("rm: cannot remove '" + raw + "': Is a directory");
          }
          ctx.removeRecursive(target);
        });
      },
    },
    ln: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/ln',
      summary: 'Create symbolic links between files.',
      usage: 'ln -s <target> <link_name>',
      options: ['-s  make symbolic links instead of hard links'],
      examples: ['ln -s notes.txt notes-link', 'ln -s Documents/cheatsheet.txt cs'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 's', 'ln');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.flags.has('s')) return ctx.err('ln: only symbolic links (-s) are supported');
        if (parsed.rest.length < 2) return ctx.err('ln: missing file operand');
        const targetRaw = parsed.rest[0];
        const linkRaw = parsed.rest[1];
        let linkPath = ctx.normalizePath(linkRaw);
        if (ctx.fs[linkPath] && ctx.fs[linkPath].type === 'dir') {
          linkPath = joinPath(linkPath, baseOf(targetRaw));
        }
        const pDir = parentOf(linkPath);
        const pNode = ctx.lookup(pDir, true);
        if (!pNode.node || pNode.node.type !== 'dir') {
          return ctx.err("ln: failed to create symbolic link '" + linkRaw + "': No such file or directory");
        }
        const finalLink = joinPath(pNode.path, baseOf(linkPath));
        if (ctx.fs[finalLink]) {
          return ctx.err("ln: failed to create symbolic link '" + linkRaw + "': File exists");
        }
        const now = Date.now();
        pNode.node.children.push(baseOf(finalLink));
        pNode.node.mtime = now;
        ctx.fs[finalLink] = makeLinkNode(targetRaw, now);
      },
    },
    find: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/find',
      summary: 'Search for files in a directory hierarchy.',
      usage: 'find [path] [-name pattern]',
      options: ['-name <pattern>  match filename against shell glob (* and ?)'],
      examples: ['find .', 'find ~ -name "*.txt"', 'find Documents -name "sample?.txt"'],
      handler: (args, ctx) => {
        let startArg = '.';
        let namePattern = null;
        let sawPath = false;
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-name') {
            if (i + 1 >= args.length) return ctx.err("find: missing argument to `-name'");
            namePattern = args[++i];
          } else if (args[i].startsWith('-') && args[i].length > 1) {
            return ctx.err("find: unknown predicate `" + args[i] + "'");
          } else if (!sawPath) {
            startArg = args[i];
            sawPath = true;
          }
        }
        const startRes = ctx.lookup(startArg, true);
        if (startRes.error) return ctx.err("find: '" + startArg + "': " + startRes.error);
        if (!startRes.node) return ctx.err("find: '" + startArg + "': No such file or directory");
        const regex = namePattern !== null ? globToRegex(namePattern) : null;
        const startPath = startRes.path;
        Object.keys(ctx.fs).sort().forEach((p) => {
          const inSubtree = p === startPath || p.startsWith(startPath === '/' ? '/' : startPath + '/');
          if (inSubtree && (!regex || regex.test(baseOf(p)))) {
            ctx.out(p);
          }
        });
      },
    },
    cat: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/cat',
      summary: 'Concatenate files and print to output.',
      usage: 'cat [-n] <file...>',
      options: ['-n  number all output lines (1-based)'],
      examples: ['cat README.md', 'cat -n notes.txt'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'n', 'cat');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.rest.length) return ctx.err('cat: missing file operand');
        const numbered = parsed.flags.has('n');
        let lineNo = 1;
        parsed.rest.forEach((raw) => {
          const res = ctx.readFileText(raw, 'cat');
          if (res.err) return ctx.err(res.err);
          splitLines(res.text).forEach((line) => {
            ctx.out(numbered ? String(lineNo++).padStart(6, ' ') + '  ' + line : line);
          });
        });
      },
    },
    tac: {
      category: 'File Operations',
      type: 'binary',
      path: '/usr/bin/tac',
      summary: 'Print files with lines in reverse order.',
      usage: 'tac <file...>',
      options: [],
      examples: ['tac Documents/samples.txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('tac: missing file operand');
        args.forEach((raw) => {
          const res = ctx.readFileText(raw, 'tac');
          if (res.err) return ctx.err(res.err);
          splitLines(res.text).reverse().forEach((line) => ctx.out(line));
        });
      },
    },

    // 3. Text Viewing & Processing (12)
    echo: {
      category: 'Text Viewing & Processing',
      type: 'builtin',
      path: null,
      summary: 'Display a line of text (supports $VAR expansion and redirection).',
      usage: 'echo [text...] [>|>> file]',
      options: [],
      examples: ['echo "Hello, $USER!"', 'echo "First line" > demo.txt', 'echo "Second" >> demo.txt'],
      handler: (args, ctx) => ctx.out(args.join(' ')),
    },
    head: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/head',
      summary: 'Output the first part of files.',
      usage: 'head [-n N | -N] <file...>',
      options: ['-n N  print the first N lines (default 10)'],
      examples: ['head Documents/cheatsheet.txt', 'head -n 5 Documents/cheatsheet.txt', 'head -3 notes.txt'],
      handler: (args, ctx) => {
        const parsed = parseLineCountArg(args, 'head');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.files.length) return ctx.err('head: missing file operand');
        const multi = parsed.files.length > 1;
        parsed.files.forEach((file, idx) => {
          const res = ctx.readFileText(file, 'head');
          if (res.err) return ctx.err(res.err);
          if (multi) {
            if (idx > 0) ctx.out('');
            ctx.out('==> ' + file + ' <==');
          }
          if (parsed.n === 0) return;
          splitLines(res.text).slice(0, parsed.n).forEach((line) => ctx.out(line));
        });
      },
    },
    tail: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/tail',
      summary: 'Output the last part of files.',
      usage: 'tail [-n N | -N] <file...>',
      options: ['-n N  output the last N lines (default 10)'],
      examples: ['tail Documents/cheatsheet.txt', 'tail -n 3 Documents/cheatsheet.txt', 'tail -2 notes.txt'],
      handler: (args, ctx) => {
        const parsed = parseLineCountArg(args, 'tail');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.files.length) return ctx.err('tail: missing file operand');
        const multi = parsed.files.length > 1;
        parsed.files.forEach((file, idx) => {
          const res = ctx.readFileText(file, 'tail');
          if (res.err) return ctx.err(res.err);
          if (multi) {
            if (idx > 0) ctx.out('');
            ctx.out('==> ' + file + ' <==');
          }
          if (parsed.n === 0) return;
          splitLines(res.text).slice(-parsed.n).forEach((line) => ctx.out(line));
        });
      },
    },
    wc: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/wc',
      summary: 'Print newline, word, and byte counts for each file.',
      usage: 'wc [-l] [-w] [-c] <file...>',
      options: [
        '-l  print the newline/line counts',
        '-w  print the word counts',
        '-c  print the byte counts',
      ],
      examples: ['wc notes.txt', 'wc -lw README.md', 'wc -l Documents/cheatsheet.txt'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'lwc', 'wc');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.rest.length) return ctx.err('wc: missing file operand');
        const showAll = parsed.flags.size === 0;
        const showL = showAll || parsed.flags.has('l');
        const showW = showAll || parsed.flags.has('w');
        const showC = showAll || parsed.flags.has('c');
        let totL = 0, totW = 0, totC = 0, okCount = 0;

        const formatCounts = (l, w, c, label) => {
          const parts = [];
          if (showL) parts.push(String(l).padStart(4, ' '));
          if (showW) parts.push(String(w).padStart(4, ' '));
          if (showC) parts.push(String(c).padStart(4, ' '));
          return parts.join(' ') + ' ' + label;
        };

        parsed.rest.forEach((file) => {
          const res = ctx.readFileText(file, 'wc');
          if (res.err) return ctx.err(res.err);
          const l = splitLines(res.text).length;
          const w = res.text.trim() ? res.text.trim().split(/\s+/).length : 0;
          const c = byteLength(res.text);
          totL += l; totW += w; totC += c; okCount++;
          ctx.out(formatCounts(l, w, c, file));
        });
        if (parsed.rest.length > 1 && okCount > 1) {
          ctx.out(formatCounts(totL, totW, totC, 'total'));
        }
      },
    },
    grep: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/grep',
      summary: 'Print lines that match a pattern.',
      usage: 'grep [-i] <pattern> <file...>',
      options: ['-i  ignore case distinctions in pattern and files'],
      examples: ['grep Linux notes.txt', 'grep -i linux notes.txt README.md'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'i', 'grep');
        if (parsed.err) return ctx.err(parsed.err);
        if (parsed.rest.length < 2) return ctx.err('grep: usage: grep [-i] <pattern> <file...>');
        const ignoreCase = parsed.flags.has('i');
        const pat = ignoreCase ? parsed.rest[0].toLowerCase() : parsed.rest[0];
        const files = parsed.rest.slice(1);
        const multi = files.length > 1;
        let matched = false;
        let hadErr = false;

        files.forEach((file) => {
          const res = ctx.readFileText(file, 'grep');
          if (res.err) {
            hadErr = true;
            ctx.err(res.err);
            return;
          }
          splitLines(res.text).forEach((line) => {
            const hay = ignoreCase ? line.toLowerCase() : line;
            if (hay.includes(pat)) {
              matched = true;
              ctx.out(multi ? file + ':' + line : line);
            }
          });
        });
        if (!matched && !hadErr) ctx.setExitCode(1);
      },
    },
    sort: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/sort',
      summary: 'Sort lines of text files.',
      usage: 'sort [-r] <file...>',
      options: ['-r  reverse the result of comparisons'],
      examples: ['sort Documents/samples.txt', 'sort -r Documents/samples.txt'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'r', 'sort');
        if (parsed.err) return ctx.err(parsed.err);
        if (!parsed.rest.length) return ctx.err('sort: missing file operand');
        const lines = [];
        let hadFile = false;
        parsed.rest.forEach((file) => {
          const res = ctx.readFileText(file, 'sort');
          if (res.err) return ctx.err(res.err);
          hadFile = true;
          splitLines(res.text).forEach((l) => lines.push(l));
        });
        if (!hadFile) return;
        lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        if (parsed.flags.has('r')) lines.reverse();
        lines.forEach((l) => ctx.out(l));
      },
    },
    uniq: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/uniq',
      summary: 'Report or omit repeated adjacent lines.',
      usage: 'uniq <file>',
      options: [],
      examples: ['uniq Documents/samples.txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('uniq: missing file operand');
        const res = ctx.readFileText(args[0], 'uniq');
        if (res.err) return ctx.err(res.err);
        let prev = null;
        let first = true;
        splitLines(res.text).forEach((line) => {
          if (first || line !== prev) {
            ctx.out(line);
            prev = line;
            first = false;
          }
        });
      },
    },
    cut: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/cut',
      summary: 'Remove sections from each line of files.',
      usage: 'cut [-d <delim>] -f <fields> <file>',
      options: [
        '-d <delim>   use DELIM instead of TAB for field delimiter',
        '-f <fields>  select only these fields (e.g. 1, 1,3, 2-4)',
      ],
      examples: ['cut -d , -f 1,3 Documents/users.csv', 'cut -d : -f 1,7 /etc/passwd'],
      handler: (args, ctx) => {
        let delim = '\t';
        let fieldSpec = null;
        const files = [];
        for (let i = 0; i < args.length; i++) {
          const a = args[i];
          if (a === '-d') {
            if (i + 1 >= args.length) return ctx.err("cut: option requires an argument -- 'd'");
            delim = args[++i];
          } else if (a.startsWith('-d') && a.length > 2) {
            delim = a.slice(2);
          } else if (a === '-f') {
            if (i + 1 >= args.length) return ctx.err("cut: option requires an argument -- 'f'");
            fieldSpec = args[++i];
          } else if (a.startsWith('-f') && a.length > 2) {
            fieldSpec = a.slice(2);
          } else if (a.startsWith('-') && a.length > 1) {
            return ctx.err("cut: invalid option -- '" + a[1] + "'");
          } else {
            files.push(a);
          }
        }
        if (!fieldSpec) return ctx.err('cut: you must specify a list of fields (-f)');
        const ranges = parseFieldSpec(fieldSpec);
        if (!ranges) return ctx.err("cut: invalid field value '" + fieldSpec + "'");
        if (!files.length) return ctx.err('cut: missing file operand');

        files.forEach((file) => {
          const res = ctx.readFileText(file, 'cut');
          if (res.err) return ctx.err(res.err);
          splitLines(res.text).forEach((line) => {
            if (!line.includes(delim)) {
              ctx.out(line);
              return;
            }
            const cols = line.split(delim);
            const selected = [];
            for (let idx = 1; idx <= cols.length; idx++) {
              if (ranges.some(([s, e]) => idx >= s && idx <= e)) {
                selected.push(cols[idx - 1]);
              }
            }
            ctx.out(selected.join(delim));
          });
        });
      },
    },
    tr: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/tr',
      summary: 'Translate or delete characters from a file or quoted text.',
      usage: 'tr [-d] <set1> [set2] <file|"text">',
      options: ['-d  delete characters in SET1, do not translate'],
      examples: [
        'tr a-z A-Z notes.txt',
        'tr a-z A-Z "hello linux"',
        'tr -d aeiou "linuxlearn"',
      ],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'd', 'tr', ctx.argMeta);
        if (parsed.err) return ctx.err(parsed.err);
        const delMode = parsed.flags.has('d');
        const minArgs = delMode ? 2 : 3;
        if (parsed.rest.length < minArgs) {
          return ctx.err('tr: usage: tr [-d] <set1> ' + (delMode ? '' : '<set2> ') + '<file|"text">');
        }
        const set1 = expandTrSet(parsed.rest[0]);
        const set2 = delMode ? [] : expandTrSet(parsed.rest[1]);
        const inputIdx = delMode ? 1 : 2;
        const inputRaw = parsed.rest[inputIdx];
        const inputMeta = parsed.restMeta[inputIdx];

        let text = '';
        const lookup = ctx.lookup(inputRaw, true);
        if (lookup.node && lookup.node.type === 'dir') {
          return ctx.err('tr: ' + inputRaw + ': Is a directory');
        } else if (lookup.node) {
          text = lookup.node.content || '';
        } else if (inputMeta && inputMeta.quoted) {
          text = inputRaw;
        } else {
          return ctx.err('tr: ' + inputRaw + ': No such file or directory');
        }

        const out = [...text].map((ch) => {
          const pos = set1.indexOf(ch);
          if (pos === -1) return ch;
          if (delMode) return '';
          if (!set2.length) return ch;
          return pos < set2.length ? set2[pos] : set2[set2.length - 1];
        }).join('');

        if (out === '') return;
        out.split('\n').forEach((line) => ctx.out(line));
      },
    },
    rev: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/rev',
      summary: 'Reverse lines characterwise.',
      usage: 'rev <file...>',
      options: [],
      examples: ['rev notes.txt'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('rev: missing file operand');
        args.forEach((raw) => {
          const res = ctx.readFileText(raw, 'rev');
          if (res.err) return ctx.err(res.err);
          splitLines(res.text).forEach((line) => ctx.out([...line].reverse().join('')));
        });
      },
    },
    nl: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/nl',
      summary: 'Number non-empty lines of files.',
      usage: 'nl <file...>',
      options: [],
      examples: ['nl notes.txt', 'nl README.md'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('nl: missing file operand');
        let lineNo = 1;
        args.forEach((raw) => {
          const res = ctx.readFileText(raw, 'nl');
          if (res.err) return ctx.err(res.err);
          splitLines(res.text).forEach((line) => {
            if (line.trim() === '') ctx.out('');
            else ctx.out(String(lineNo++).padStart(6, ' ') + '  ' + line);
          });
        });
      },
    },
    diff: {
      category: 'Text Viewing & Processing',
      type: 'binary',
      path: '/usr/bin/diff',
      summary: 'Compare files line by line.',
      usage: 'diff <file1> <file2>',
      options: [],
      examples: ['diff Documents/samples.txt Documents/samples_v2.txt'],
      handler: (args, ctx) => {
        if (args.length < 2) return ctx.err('diff: missing operand');
        const r1 = ctx.readFileText(args[0], 'diff');
        if (r1.err) return ctx.err(r1.err);
        const r2 = ctx.readFileText(args[1], 'diff');
        if (r2.err) return ctx.err(r2.err);
        const lines = computeLcsDiff(splitLines(r1.text), splitLines(r2.text));
        if (lines.length) {
          lines.forEach((l) => ctx.out(l));
          ctx.setExitCode(1);
        }
      },
    },

    // 4. System Info & Identity (10 + paired fastfetch)
    whoami: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/whoami',
      summary: 'Print effective username.',
      usage: 'whoami',
      options: [],
      examples: ['whoami'],
      handler: (_args, ctx) => ctx.out(USER),
    },
    id: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/id',
      summary: 'Print real and effective user and group IDs.',
      usage: 'id',
      options: [],
      examples: ['id'],
      handler: (_args, ctx) => ctx.out('uid=' + UID + '(' + USER + ') gid=' + GID + '(' + USER + ') groups=' + GID + '(' + USER + '),27(sudo)'),
    },
    hostname: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/hostname',
      summary: 'Show the system host name.',
      usage: 'hostname',
      options: [],
      examples: ['hostname'],
      handler: (_args, ctx) => ctx.out(HOST),
    },
    uname: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/uname',
      summary: 'Print system information.',
      usage: 'uname [-a|-s|-r|-m]',
      options: [
        '-a  print all system information',
        '-s  print the kernel name (default)',
        '-r  print the kernel release',
        '-m  print the machine hardware name',
      ],
      examples: ['uname', 'uname -a', 'uname -sr'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'asrm', 'uname');
        if (parsed.err) return ctx.err(parsed.err);
        if (parsed.rest.length) return ctx.err("uname: extra operand '" + parsed.rest[0] + "'");
        const f = parsed.flags;
        if (f.has('a')) {
          ctx.out('Linux ' + HOST + ' 6.8.0-virtual #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux');
          return;
        }
        if (f.size === 0) {
          ctx.out('Linux');
          return;
        }
        const parts = [];
        if (f.has('s')) parts.push('Linux');
        if (f.has('r')) parts.push('6.8.0-virtual');
        if (f.has('m')) parts.push('x86_64');
        ctx.out(parts.join(' '));
      },
    },
    uptime: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/uptime',
      summary: 'Tell how long the session has been running.',
      usage: 'uptime',
      options: [],
      examples: ['uptime'],
      handler: (_args, ctx) => {
        const now = new Date();
        const clock = pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
        const secs = ctx.getUptimeSeconds();
        const hours = Math.floor(secs / 3600);
        const mins = Math.floor((secs % 3600) / 60);
        const upStr = hours > 0 ? hours + ':' + pad2(mins) : mins + ' min';
        ctx.out(' ' + clock + ' up ' + upStr + ',  1 user,  load average: 0.08, 0.05, 0.01');
      },
    },
    date: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/date',
      summary: 'Print the current local date and time.',
      usage: 'date',
      options: [],
      examples: ['date'],
      handler: (_args, ctx) => ctx.out(formatLinuxDate(new Date())),
    },
    cal: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/cal',
      summary: 'Display a calendar for the current month.',
      usage: 'cal',
      options: [],
      examples: ['cal'],
      handler: (_args, ctx) => {
        const now = new Date();
        const header = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        const width = 20;
        const leftPad = Math.max(0, Math.floor((width - header.length) / 2));
        ctx.outPre(' '.repeat(leftPad) + header);
        ctx.outPre('Su Mo Tu We Th Fr Sa');
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        let row = '   '.repeat(firstDay);
        for (let d = 1; d <= daysInMonth; d++) {
          row += String(d).padStart(2, ' ') + ' ';
          if ((firstDay + d) % 7 === 0 || d === daysInMonth) {
            ctx.outPre(row.trimEnd());
            row = '';
          }
        }
      },
    },
    df: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/df',
      summary: 'Report simulated filesystem disk space usage.',
      usage: 'df [-h]',
      options: ['-h  print sizes in powers of 1024 (e.g., 32G, 1.0G)'],
      examples: ['df', 'df -h'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'h', 'df');
        if (parsed.err) return ctx.err(parsed.err);
        if (parsed.flags.has('h')) {
          ctx.outPre('Filesystem      Size  Used Avail Use% Mounted on');
          ctx.outPre('/dev/vda1        32G  4.2G   28G  14% /');
          ctx.outPre('tmpfs           1.0G  1.2M  1.0G   1% /tmp');
        } else {
          ctx.outPre('Filesystem     1K-blocks    Used Available Use% Mounted on');
          ctx.outPre('/dev/vda1       33554432 4404019  29150413  14% /');
          ctx.outPre('tmpfs            1048576    1229   1047347   1% /tmp');
        }
      },
    },
    free: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/free',
      summary: 'Display amount of free and used memory in the system.',
      usage: 'free [-h]',
      options: ['-h  show human-readable output'],
      examples: ['free', 'free -h'],
      handler: (args, ctx) => {
        const parsed = parseSimpleFlags(args, 'h', 'free');
        if (parsed.err) return ctx.err(parsed.err);
        ctx.outPre('               total        used        free      shared  buff/cache   available');
        if (parsed.flags.has('h')) {
          ctx.outPre('Mem:           4.0Gi       640Mi       2.8Gi        12Mi       560Mi       3.3Gi');
          ctx.outPre('Swap:          1.0Gi          0B       1.0Gi');
        } else {
          ctx.outPre('Mem:         4194304      655360     2936012       12288      573440     3460300');
          ctx.outPre('Swap:        1048576           0     1048576');
        }
      },
    },
    neofetch: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/neofetch',
      summary: 'Display compact system summary with ASCII art.',
      usage: 'neofetch',
      options: [],
      examples: ['neofetch', 'fastfetch'],
      handler: (_args, ctx) => {
        const secs = ctx.getUptimeSeconds();
        const mins = Math.floor(secs / 60);
        const uptimeStr = mins > 0 ? mins + ' min, ' + (secs % 60) + ' sec' : secs + ' sec';
        const rows = [
          ['   .--.      ', 'learner@linuxlearn', ''],
          ['  |o_o |     ', '------------------', ''],
          ['  |:_/ |     ', 'OS: ', 'LinuxLearn OS (Browser)'],
          [' //   \\ \\    ', 'Kernel: ', '6.8.0-virtual'],
          ['(|     | )   ', 'Uptime: ', uptimeStr],
          ["/'_   _/`\\   ", 'Shell: ', 'bash 5.2 (simulated)'],
          ['\\___)=(___/  ', 'Commands: ', '50 (+3 paired)'],
        ];
        rows.forEach(([art, label, val]) => {
          const segs = [
            { text: art, cls: 'terminal__prompt' },
            { text: label, cls: val ? 'terminal__prompt' : 'terminal__path' },
          ];
          if (val) segs.push({ text: val, cls: 'terminal__out' });
          ctx.outSegments(segs, 'terminal__line--pre');
        });
      },
    },
    fastfetch: {
      category: 'System Info & Identity',
      type: 'binary',
      path: '/usr/bin/fastfetch',
      summary: 'Fast compact system summary (paired with neofetch).',
      usage: 'fastfetch',
      options: [],
      examples: ['fastfetch'],
      paired: true,
      handler: (args, ctx) => COMMANDS.neofetch.handler(args, ctx),
    },

    // 5. Shell, Utilities & Help (8 + paired unalias, export)
    clear: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Clear the terminal output screen.',
      usage: 'clear',
      options: [],
      examples: ['clear'],
      handler: (_args, ctx) => ctx.clearOutput(),
    },
    history: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Display the numbered session command history.',
      usage: 'history',
      options: [],
      examples: ['history'],
      handler: (_args, ctx) => {
        ctx.history.forEach((entry, i) => ctx.out(String(i + 1).padStart(4, ' ') + '  ' + entry));
      },
    },
    alias: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Define or display session command aliases.',
      usage: "alias [name[='command']...]",
      options: [],
      examples: ['alias', "alias gs='ls -la'", 'alias ll'],
      handler: (args, ctx) => {
        if (!args.length) {
          Object.keys(ctx.aliases).sort().forEach((k) => {
            ctx.out("alias " + k + "='" + ctx.aliases[k] + "'");
          });
          return;
        }
        args.forEach((arg) => {
          const eq = arg.indexOf('=');
          if (eq === -1) {
            if (Object.prototype.hasOwnProperty.call(ctx.aliases, arg)) {
              ctx.out("alias " + arg + "='" + ctx.aliases[arg] + "'");
            } else {
              ctx.err('bash: alias: ' + arg + ': not found');
            }
          } else {
            const name = arg.slice(0, eq).trim();
            const val = arg.slice(eq + 1);
            if (!name || !/^[A-Za-z0-9_.-]+$/.test(name)) {
              return ctx.err("bash: alias: `" + name + "': invalid alias name");
            }
            ctx.aliases[name] = val;
          }
        });
      },
    },
    unalias: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Remove a defined command alias (paired with alias).',
      usage: 'unalias <name...>',
      options: [],
      examples: ['unalias ll'],
      paired: true,
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('unalias: usage: unalias name');
        args.forEach((name) => {
          if (!Object.prototype.hasOwnProperty.call(ctx.aliases, name)) {
            return ctx.err('bash: unalias: ' + name + ': not found');
          }
          delete ctx.aliases[name];
        });
      },
    },
    env: {
      category: 'Shell, Utilities & Help',
      type: 'binary',
      path: '/usr/bin/env',
      summary: 'Print session environment variables.',
      usage: 'env',
      options: [],
      examples: ['env', 'echo $HOME'],
      handler: (_args, ctx) => {
        Object.keys(ctx.env).forEach((k) => ctx.out(k + '=' + ctx.env[k]));
      },
    },
    export: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Set or display session environment variables (paired with env).',
      usage: 'export [NAME=VALUE...]',
      options: [],
      examples: ['export GREETING="Hi Linux"', 'echo $GREETING', 'export'],
      paired: true,
      handler: (args, ctx) => {
        if (!args.length) {
          Object.keys(ctx.env).sort().forEach((k) => {
            ctx.out('declare -x ' + k + '="' + ctx.env[k] + '"');
          });
          return;
        }
        args.forEach((arg) => {
          const eq = arg.indexOf('=');
          if (eq === -1) {
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(arg)) {
              ctx.err("bash: export: `" + arg + "': not a valid identifier");
            }
            return;
          }
          const key = arg.slice(0, eq);
          const val = arg.slice(eq + 1);
          if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
            return ctx.err("bash: export: `" + arg + "': not a valid identifier");
          }
          ctx.env[key] = val;
        });
      },
    },
    which: {
      category: 'Shell, Utilities & Help',
      type: 'binary',
      path: '/usr/bin/which',
      summary: 'Locate a command binary path or built-in status.',
      usage: 'which <command...>',
      options: [],
      examples: ['which ls', 'which cd', 'which grep'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('which: missing argument');
        args.forEach((name) => {
          const entry = Object.prototype.hasOwnProperty.call(COMMANDS, name) ? COMMANDS[name] : null;
          if (!entry) {
            ctx.err(name + ' not found');
          } else if (entry.type === 'builtin') {
            ctx.out(name + ': shell builtin');
          } else {
            ctx.out(entry.path);
          }
        });
      },
    },
    type: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Indicate how each command name would be interpreted.',
      usage: 'type <command...>',
      options: [],
      examples: ['type ll', 'type cd', 'type ls'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('type: missing argument');
        args.forEach((name) => {
          if (Object.prototype.hasOwnProperty.call(ctx.aliases, name)) {
            ctx.out(name + " is aliased to `" + ctx.aliases[name] + "'");
          } else if (Object.prototype.hasOwnProperty.call(COMMANDS, name)) {
            const entry = COMMANDS[name];
            if (entry.type === 'builtin') ctx.out(name + ' is a shell builtin');
            else ctx.out(name + ' is ' + entry.path);
          } else {
            ctx.err('bash: type: ' + name + ': not found');
          }
        });
      },
    },
    man: {
      category: 'Shell, Utilities & Help',
      type: 'binary',
      path: '/usr/bin/man',
      summary: 'Display manual page for any supported command.',
      usage: 'man <command>',
      options: [],
      examples: ['man ls', 'man grep', 'man tr'],
      handler: (args, ctx) => {
        if (!args.length) return ctx.err('What manual page do you want?');
        const name = args[0];
        const entry = Object.prototype.hasOwnProperty.call(COMMANDS, name) ? COMMANDS[name] : null;
        if (!entry) return ctx.err('No manual entry for ' + name);
        ctx.out('NAME', 'terminal__path');
        ctx.out('    ' + name + ' - ' + entry.summary);
        ctx.out('SYNOPSIS', 'terminal__path');
        ctx.out('    ' + entry.usage);
        ctx.out('DESCRIPTION', 'terminal__path');
        ctx.out('    ' + entry.summary + ' (' + entry.category + ', ' + (entry.type === 'builtin' ? 'shell builtin' : entry.path) + ')');
        if (entry.options && entry.options.length) {
          ctx.out('OPTIONS', 'terminal__path');
          entry.options.forEach((opt) => ctx.out('    ' + opt));
        }
        if (entry.examples && entry.examples.length) {
          ctx.out('EXAMPLES', 'terminal__path');
          entry.examples.forEach((ex) => ctx.out('    $ ' + ex));
        }
      },
    },
    help: {
      category: 'Shell, Utilities & Help',
      type: 'builtin',
      path: null,
      summary: 'Display a categorized list of all 50 supported commands.',
      usage: 'help',
      options: [],
      examples: ['help', 'man <command>'],
      handler: (_args, ctx) => {
        ctx.out('LinuxLearn Interactive Terminal — 50 supported commands (+3 paired):', 'terminal__out');
        CATEGORIES.forEach((cat) => {
          const allInCat = Object.keys(COMMANDS).filter((k) => COMMANDS[k].category === cat);
          const primaryCount = allInCat.filter((k) => !COMMANDS[k].paired).length;
          const label = allInCat.length > primaryCount
            ? cat + ' (' + primaryCount + ', +' + (allInCat.length - primaryCount) + ' paired):'
            : cat + ' (' + primaryCount + '):';
          ctx.out(label, 'terminal__path');
          ctx.out('  ' + allInCat.join(', '));
        });
        ctx.out('Tips: Use `man <cmd>` for usage/examples, `>` / `>>` to redirect output, and Up/Down for history.', 'terminal__out--muted');
      },
    },
  };

  function formatLongEntry(name, node, human) {
    const sizeStr = formatBytes(node.size, human).padStart(5, ' ');
    const timeStr = formatLsTime(node.mtime);
    const isLink = node.type === 'symlink';
    const isDir = node.type === 'dir';
    const suffix = isLink ? ' -> ' + node.target : (isDir && name !== '.' && name !== '..' ? '/' : '');
    return (
      node.permissions + ' 1 ' + node.owner + ' ' + node.group + ' ' +
      sizeStr + ' ' + timeStr + ' ' + name + suffix
    );
  }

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

    let sessionStart = Date.now();
    const initialFsSnapshot = createInitialFs(sessionStart);
    const initialEnvSnapshot = createInitialEnv();
    const initialAliasSnapshot = createInitialAliases();

    let fs = cloneState(initialFsSnapshot);
    let env = cloneState(initialEnvSnapshot);
    let aliases = cloneState(initialAliasSnapshot);
    let cwd = HOME;
    let prevCwd = HOME;
    let history = [];
    let historyIdx = -1;
    let draftInput = '';
    let lastExitCode = 0;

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
      env.OLDPWD = prevCwd;
    };

    const normalizePath = (rawPath) => {
      if (!rawPath || rawPath === '~') return HOME;
      let p = rawPath;
      if (p.startsWith('~/')) p = HOME + p.slice(1);
      else if (!p.startsWith('/')) p = joinPath(cwd, p);

      const parts = [];
      for (const seg of p.split('/')) {
        if (!seg || seg === '.') continue;
        if (seg === '..') parts.pop();
        else parts.push(seg);
      }
      return '/' + parts.join('/');
    };

    // Resolves intermediate symlinks always; follows final segment only when followLast is true.
    const lookup = (rawPath, followLast) => {
      if (rawPath === undefined || rawPath === null || rawPath === '') return { path: cwd, node: fs[cwd] || null };
      let expanded = rawPath;
      if (expanded === '~') expanded = HOME;
      else if (expanded.startsWith('~/')) expanded = HOME + expanded.slice(1);

      const absolute = expanded.startsWith('/') ? expanded : joinPath(cwd, expanded);
      const queue = absolute.split('/').filter((s) => s.length > 0);
      let current = '/';
      let symlinkHops = 0;

      while (queue.length > 0) {
        const seg = queue.shift();
        if (seg === '.') continue;
        if (seg === '..') {
          current = parentOf(current);
          continue;
        }
        const curNode = fs[current];
        if (!curNode || curNode.type !== 'dir') {
          return { path: joinPath(current, seg), node: null, error: 'Not a directory' };
        }
        const nextPath = joinPath(current, seg);
        const nextNode = fs[nextPath];
        if (!nextNode) {
          if (queue.length > 0) {
            return { path: nextPath, node: null, error: 'No such file or directory' };
          }
          return { path: nextPath, node: null };
        }
        const isLast = queue.length === 0;
        if (nextNode.type === 'symlink' && (!isLast || followLast)) {
          symlinkHops++;
          if (symlinkHops > MAX_SYMLINK_DEPTH) {
            return { path: nextPath, node: null, error: 'Too many levels of symbolic links' };
          }
          const target = nextNode.target;
          const resolvedTarget = target.startsWith('/') ? target : joinPath(parentOf(nextPath), target);
          const targetSegs = resolvedTarget.split('/').filter((s) => s.length > 0);
          current = '/';
          queue.unshift(...targetSegs);
          continue;
        }
        current = nextPath;
      }

      return { path: current, node: fs[current] || null };
    };

    const writeFile = (rawOrPath, content, append) => {
      const res = lookup(rawOrPath, true);
      if (res.error) return 'bash: ' + rawOrPath + ': ' + res.error;
      const targetPath = res.path;
      const existing = fs[targetPath];
      const now = Date.now();
      if (existing && existing.type === 'dir') {
        return 'bash: ' + rawOrPath + ': Is a directory';
      }
      const pDir = parentOf(targetPath);
      const pNode = fs[pDir];
      if (!pNode || pNode.type !== 'dir') {
        return 'bash: ' + rawOrPath + ': No such file or directory';
      }
      if (!existing) {
        pNode.children.push(baseOf(targetPath));
        pNode.mtime = now;
        fs[targetPath] = makeFileNode(content, now);
      } else if (append) {
        const next = existing.content === ''
          ? content
          : existing.content.endsWith('\n')
            ? existing.content + content
            : existing.content + '\n' + content;
        existing.content = next;
        existing.size = byteLength(next);
        existing.mtime = now;
      } else {
        existing.content = content;
        existing.size = byteLength(content);
        existing.mtime = now;
      }
      return null;
    };

    const readFileText = (rawArg, cmdName) => {
      const res = lookup(rawArg, true);
      if (res.error) return { err: cmdName + ': ' + rawArg + ': ' + res.error };
      if (!res.node) return { err: cmdName + ': ' + rawArg + ': No such file or directory' };
      if (res.node.type === 'dir') return { err: cmdName + ': ' + rawArg + ': Is a directory' };
      return { text: res.node.content || '' };
    };

    const removeRecursive = (targetPath) => {
      const node = fs[targetPath];
      if (!node) return;
      if (node.type === 'dir') {
        [...node.children].forEach((child) => removeRecursive(joinPath(targetPath, child)));
      }
      const pDir = parentOf(targetPath);
      const pNode = fs[pDir];
      if (pNode && pNode.type === 'dir') {
        pNode.children = pNode.children.filter((c) => c !== baseOf(targetPath));
        pNode.mtime = Date.now();
      }
      delete fs[targetPath];
    };

    const copyRecursive = (srcPath, dstPath) => {
      const srcNode = fs[srcPath];
      if (!srcNode) return;
      const pDir = parentOf(dstPath);
      const pNode = fs[pDir];
      if (!pNode || pNode.type !== 'dir') return;
      const now = Date.now();
      if (!fs[dstPath]) {
        pNode.children.push(baseOf(dstPath));
        pNode.mtime = now;
      }
      if (srcNode.type === 'dir') {
        fs[dstPath] = makeDirNode([], now, {
          permissions: srcNode.permissions,
          mode: srcNode.mode,
        });
        srcNode.children.forEach((child) => copyRecursive(joinPath(srcPath, child), joinPath(dstPath, child)));
      } else if (srcNode.type === 'symlink') {
        fs[dstPath] = makeLinkNode(srcNode.target, now);
      } else {
        fs[dstPath] = makeFileNode(srcNode.content, now, {
          permissions: srcNode.permissions,
          mode: srcNode.mode,
        });
      }
    };

    const appendLine = (text, cls) => {
      const div = document.createElement('div');
      div.className = 'terminal__line' + (cls ? ' ' + cls : '');
      div.textContent = text;
      outputEl.appendChild(div);
    };

    const appendSegments = (segments, cls) => {
      const div = document.createElement('div');
      div.className = 'terminal__line' + (cls ? ' ' + cls : '');
      segments.forEach((seg) => {
        if (seg.cls) {
          const span = document.createElement('span');
          span.className = seg.cls;
          span.textContent = seg.text;
          div.appendChild(span);
        } else {
          div.appendChild(document.createTextNode(seg.text));
        }
      });
      outputEl.appendChild(div);
    };

    const appendPromptLine = (cmdText) => {
      appendSegments([
        { text: USER + '@' + HOST, cls: 'terminal__prompt' },
        { text: ':' },
        { text: formatPromptPath(cwd), cls: 'terminal__path' },
        { text: '$ ' + cmdText },
      ]);
    };

    const appendWelcome = () => {
      appendLine('Welcome to LinuxLearn Interactive Terminal (50 commands).', 'terminal__out');
      appendLine('Type `help` for a categorized list or `man <command>` for usage.', 'terminal__out--muted');
    };

    const scrollToBottom = () => {
      bodyEl.scrollTop = bodyEl.scrollHeight;
    };

    const expandAliases = (tokens) => {
      let current = [...tokens];
      const seen = new Set();
      let depth = 0;
      while (current.length && !current[0].op && depth < MAX_ALIAS_DEPTH) {
        const name = current[0].value;
        if (seen.has(name) || !Object.prototype.hasOwnProperty.call(aliases, name)) break;
        seen.add(name);
        const lexed = lex(aliases[name], env, lastExitCode);
        if (lexed.error || !lexed.tokens.length) break;
        current = [...lexed.tokens, ...current.slice(1)];
        depth++;
      }
      return current;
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
      draftInput = '';

      const lexed = lex(trimmed, env, lastExitCode);
      if (lexed.error) {
        lastExitCode = 2;
        appendLine(lexed.error, 'terminal__err');
        scrollToBottom();
        return;
      }

      let tokens = expandAliases(lexed.tokens);
      if (!tokens.length) {
        scrollToBottom();
        return;
      }

      let redirOp = null;
      let redirFile = null;
      const redirIdx = tokens.findIndex((t) => t.op === '>' || t.op === '>>');
      if (redirIdx !== -1) {
        redirOp = tokens[redirIdx].op;
        const targetTok = tokens[redirIdx + 1];
        if (!targetTok) {
          lastExitCode = 2;
          appendLine("bash: syntax error near unexpected token `newline'", 'terminal__err');
          scrollToBottom();
          return;
        }
        if (targetTok.op) {
          lastExitCode = 2;
          appendLine("bash: syntax error near unexpected token `" + targetTok.op + "'", 'terminal__err');
          scrollToBottom();
          return;
        }
        redirFile = targetTok.value;
        tokens = tokens.slice(0, redirIdx);
      }

      if (!tokens.length && redirOp) {
        const wErr = writeFile(redirFile, '', redirOp === '>>');
        lastExitCode = wErr ? 1 : 0;
        if (wErr) appendLine(wErr, 'terminal__err');
        scrollToBottom();
        return;
      }

      const cmd = tokens[0].value;
      const argTokens = tokens.slice(1);
      const args = argTokens.map((t) => t.value);
      const entry = Object.prototype.hasOwnProperty.call(COMMANDS, cmd) ? COMMANDS[cmd] : null;

      if (!entry) {
        lastExitCode = 127;
        appendLine(cmd + ': command not found', 'terminal__err');
        scrollToBottom();
        return;
      }

      const captured = [];
      let exitCode = 0;

      const ctx = {
        get fs() { return fs; },
        get env() { return env; },
        get aliases() { return aliases; },
        get history() { return history; },
        argMeta: argTokens,
        getCwd: () => cwd,
        getPrevCwd: () => prevCwd,
        setCwd: (next) => {
          prevCwd = cwd;
          cwd = next;
          updatePrompt();
        },
        getUptimeSeconds: () => Math.floor((Date.now() - sessionStart) / 1000),
        clearOutput: () => { outputEl.innerHTML = ''; },
        normalizePath,
        lookup,
        readFileText,
        writeFile,
        removeRecursive,
        copyRecursive,
        setExitCode: (code) => { exitCode = code; },
        out: (text, cls) => {
          const s = String(text);
          if (redirOp) captured.push(s);
          else appendLine(s, cls || 'terminal__out');
        },
        outPre: (text, cls) => {
          const s = String(text);
          if (redirOp) captured.push(s);
          else appendLine(s, 'terminal__line--pre ' + (cls || 'terminal__out'));
        },
        outSegments: (segments, cls) => {
          if (redirOp) captured.push(segments.map((seg) => seg.text).join(''));
          else appendSegments(segments, cls || 'terminal__out');
        },
        err: (text) => {
          exitCode = 1;
          appendLine(String(text), 'terminal__err');
        },
      };

      entry.handler(args, ctx);

      if (redirOp && redirFile) {
        const wErr = writeFile(redirFile, captured.join('\n'), redirOp === '>>');
        if (wErr) {
          exitCode = 1;
          appendLine(wErr, 'terminal__err');
        }
      }

      lastExitCode = exitCode;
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
        if (historyIdx === history.length) draftInput = inputEl.value;
        historyIdx = Math.max(0, historyIdx - 1);
        inputEl.value = history[historyIdx];
      } else if (e.key === 'ArrowDown') {
        if (!history.length) return;
        e.preventDefault();
        historyIdx = Math.min(history.length, historyIdx + 1);
        inputEl.value = historyIdx < history.length ? history[historyIdx] : draftInput;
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
        sessionStart = Date.now();
        fs = cloneState(initialFsSnapshot);
        env = cloneState(initialEnvSnapshot);
        aliases = cloneState(initialAliasSnapshot);
        cwd = HOME;
        prevCwd = HOME;
        history = [];
        historyIdx = -1;
        draftInput = '';
        lastExitCode = 0;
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
