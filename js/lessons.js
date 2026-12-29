/* Interactive W3Schools-style Linux curriculum, sidebar, and lesson renderer. */
(function () {
  const sidebarEl = document.getElementById('courses-sidebar');
  const paneEl = document.getElementById('lesson-pane');
  if (!sidebarEl || !paneEl) return;

  const DOMAINS = [
    { id: 'fundamentals', title: '1. Linux Fundamentals' },
    { id: 'filesystem', title: '2. Filesystem & File Management' },
    { id: 'permissions', title: '3. Users, Groups & Permissions' },
    { id: 'processes', title: '4. Processes & System Monitoring' },
    { id: 'networking', title: '5. Networking Basics' },
    { id: 'scripting', title: '6. Shell Scripting & Automation' },
  ];

  const CHAPTERS = [
    // 1. Linux Fundamentals
    {
      id: 'linux-intro',
      domainId: 'fundamentals',
      module: 'Getting Started',
      title: 'What is Linux & the Shell?',
      difficulty: 'Beginner',
      duration: '5 min',
      overview: [
        'Linux is an open-source Unix-like operating system kernel that powers servers, cloud infrastructure, containers, and developer workstations worldwide.',
        'The shell (commonly Bash or Zsh) is the command-line interpreter that reads your typed commands and asks the kernel to execute them.',
      ],
      syntaxTable: [
        { flag: 'whoami', meaning: 'Print the current logged-in username' },
        { flag: 'pwd', meaning: 'Print the full path of the current working directory' },
        { flag: 'date', meaning: 'Display the current system date and time' },
      ],
      examples: [
        { command: 'whoami', description: 'Check your active user account in the terminal.' },
        { command: 'pwd', description: 'Verify which directory you are currently in.' },
      ],
      quizId: 'quiz-linux-intro',
    },
    {
      id: 'shell-navigation',
      domainId: 'fundamentals',
      module: 'Getting Started',
      title: 'Navigating Directories (cd & ls)',
      difficulty: 'Beginner',
      duration: '6 min',
      overview: [
        'Every terminal session starts in a working directory (usually your home directory `~`). You move around the tree using `cd` and inspect contents with `ls`.',
        'Relative paths (`Projects`, `../Documents`) are resolved from your current location, while absolute paths (`/home/learner`) always start from root `/`.',
      ],
      syntaxTable: [
        { flag: 'ls -l', meaning: 'Long listing with permissions, owner, and size' },
        { flag: 'ls -a', meaning: 'Include hidden files starting with a dot (.)' },
        { flag: 'cd ..', meaning: 'Move up one directory to the parent' },
        { flag: 'cd ~', meaning: 'Jump directly to your home directory' },
      ],
      examples: [
        { command: 'ls -la', description: 'List all files, including hidden ones, in long format.' },
        { command: 'cd Projects', description: 'Enter the Projects directory inside your home folder.' },
      ],
      quizId: 'quiz-shell-nav',
    },
    {
      id: 'help-and-manuals',
      domainId: 'fundamentals',
      module: 'Getting Started',
      title: 'Getting Help in the Terminal',
      difficulty: 'Beginner',
      duration: '4 min',
      overview: [
        'You never need to memorize every flag. Linux ships with built-in documentation via `--help` flags, `man` pages, and `help` in interactive shells.',
      ],
      syntaxTable: [
        { flag: 'help', meaning: 'List supported commands in this interactive shell' },
        { flag: '<cmd> --help', meaning: 'Print quick usage summary on standard Linux systems' },
      ],
      examples: [
        { command: 'help', description: 'Display all commands supported in the LinuxLearn sandbox.' },
      ],
      quizId: 'quiz-help-man',
    },

    // 2. Filesystem & File Management
    {
      id: 'fs-hierarchy',
      domainId: 'filesystem',
      module: 'Filesystem Structure',
      title: 'The Linux Directory Tree',
      difficulty: 'Beginner',
      duration: '6 min',
      overview: [
        'Linux organizes all files and devices under a single inverted tree rooted at `/`. Unlike Windows, there are no drive letters like `C:`.',
        'Standard directories include `/home` for user files, `/etc` for system configuration, `/var` for logs, and `/bin` for essential binaries.',
      ],
      syntaxTable: [
        { flag: '/', meaning: 'Root directory — top of the entire filesystem' },
        { flag: '/home', meaning: 'Personal directories for regular users' },
        { flag: '/etc', meaning: 'System-wide configuration files' },
      ],
      examples: [
        { command: 'ls /', description: 'Inspect the top-level directories under root.' },
        { command: 'ls /home/learner', description: 'List the contents of your home directory.' },
      ],
      quizId: 'quiz-fs-hierarchy',
    },
    {
      id: 'files-and-dirs',
      domainId: 'filesystem',
      module: 'File Operations',
      title: 'Creating Files & Directories',
      difficulty: 'Beginner',
      duration: '5 min',
      overview: [
        'Use `mkdir` to create new directories and `touch` to create empty files quickly without opening an editor.',
      ],
      syntaxTable: [
        { flag: 'mkdir <name>', meaning: 'Create a new directory' },
        { flag: 'touch <file>', meaning: 'Create an empty file (or update timestamp)' },
      ],
      examples: [
        { command: 'mkdir labs', description: 'Create a new directory named labs.' },
        { command: 'touch labs/day1.txt', description: 'Create an empty file inside labs.' },
      ],
      quizId: 'quiz-files-dirs',
    },
    {
      id: 'reading-and-redirection',
      domainId: 'filesystem',
      module: 'File Operations',
      title: 'Reading Files & Output Redirection',
      difficulty: 'Intermediate',
      duration: '7 min',
      overview: [
        'The `cat` command prints file contents to standard output. Combined with `echo` and redirection (`>` or `>>`), you can create and append to text files directly from the shell.',
      ],
      syntaxTable: [
        { flag: 'cat <file>', meaning: 'Print file contents to the terminal' },
        { flag: '> file', meaning: 'Redirect output to file (overwrites existing content)' },
        { flag: '>> file', meaning: 'Append output to the end of file' },
      ],
      examples: [
        { command: 'cat notes.txt', description: 'Read the starter notes.txt file.' },
        { command: 'echo "Hello Linux" > greeting.txt', description: 'Write text into a new file.' },
      ],
      quizId: 'quiz-reading-redirection',
    },

    // 3. Users, Groups & Permissions
    {
      id: 'users-and-groups',
      domainId: 'permissions',
      module: 'Identity',
      title: 'Users, Groups & /etc/passwd',
      difficulty: 'Beginner',
      duration: '6 min',
      overview: [
        'Linux is a multi-user system. Every process and file belongs to a user (UID) and a primary group (GID).',
        'Account metadata is stored in `/etc/passwd`, while group memberships live in `/etc/group`.',
      ],
      syntaxTable: [
        { flag: 'whoami', meaning: 'Show current effective username' },
        { flag: 'id', meaning: 'Show UID, GID, and group memberships' },
      ],
      examples: [
        { command: 'whoami', description: 'Verify your current user identity.' },
      ],
      quizId: 'quiz-users-groups',
    },
    {
      id: 'file-permissions',
      domainId: 'permissions',
      module: 'Access Control',
      title: 'Understanding chmod & Permissions',
      difficulty: 'Intermediate',
      duration: '8 min',
      overview: [
        'Every file has three permission sets: Owner (u), Group (g), and Others (o). Each set has Read (4), Write (2), and Execute (1) bits.',
        'For example, `chmod 755 script.sh` grants `rwx` (7) to the owner and `r-x` (5) to group and others.',
      ],
      syntaxTable: [
        { flag: '4 (r)', meaning: 'Read permission' },
        { flag: '2 (w)', meaning: 'Write / modify permission' },
        { flag: '1 (x)', meaning: 'Execute (or enter directory) permission' },
      ],
      examples: [
        { command: 'ls -l README.md', description: 'View the permission string on README.md.' },
      ],
      quizId: 'quiz-permissions',
    },
    {
      id: 'sudo-and-ownership',
      domainId: 'permissions',
      module: 'Access Control',
      title: 'Ownership (chown) & Privilege Escalation',
      difficulty: 'Intermediate',
      duration: '6 min',
      overview: [
        'Administrative tasks require root privileges. Instead of logging in as `root`, use `sudo` to run single commands with elevated permissions.',
        'Use `chown user:group file` to transfer file ownership.',
      ],
      syntaxTable: [
        { flag: 'sudo <cmd>', meaning: 'Execute a command as root' },
        { flag: 'chown u:g file', meaning: 'Change file owner and group' },
      ],
      examples: [
        { command: 'ls -l Projects/hello.sh', description: 'Inspect ownership and permissions of hello.sh.' },
      ],
      quizId: 'quiz-sudo-ownership',
    },

    // 4. Processes & System Monitoring
    {
      id: 'managing-processes',
      domainId: 'processes',
      module: 'Process Control',
      title: 'Viewing & Signaling Processes',
      difficulty: 'Intermediate',
      duration: '7 min',
      overview: [
        'Every running program is a process with a unique Process ID (PID). Tools like `ps` and `top` let you inspect running processes, while `kill` sends signals to stop or reload them.',
      ],
      syntaxTable: [
        { flag: 'ps aux', meaning: 'List all running processes with CPU/memory usage' },
        { flag: 'kill <PID>', meaning: 'Send SIGTERM (graceful stop) to a process' },
        { flag: 'kill -9 <PID>', meaning: 'Send SIGKILL (forceful immediate stop)' },
      ],
      examples: [
        { command: 'echo "Use ps aux and kill -9 <PID> on a live host"', description: 'Note: process table commands run on full Linux hosts.' },
      ],
      quizId: 'quiz-processes',
    },
    {
      id: 'system-monitoring',
      domainId: 'processes',
      module: 'Resource Monitoring',
      title: 'Disk & Memory Usage (df, du, free)',
      difficulty: 'Intermediate',
      duration: '6 min',
      overview: [
        'Monitoring disk and memory prevents outages. `df -h` shows mounted filesystem space, `du -sh` measures directory sizes, and `free -h` reports RAM and swap.',
      ],
      syntaxTable: [
        { flag: 'df -h', meaning: 'Disk free space in human-readable units' },
        { flag: 'du -sh *', meaning: 'Summary size of each item in current directory' },
        { flag: 'free -h', meaning: 'Available and used RAM/swap' },
      ],
      examples: [
        { command: 'ls -l', description: 'Check file sizes in your current working directory.' },
      ],
      quizId: 'quiz-monitoring',
    },
    {
      id: 'systemd-services',
      domainId: 'processes',
      module: 'Service Management',
      title: 'Managing Services with systemd',
      difficulty: 'Advanced',
      duration: '8 min',
      overview: [
        'Modern Linux distributions use `systemd` as the init system and service manager. You control background daemons with `systemctl` and inspect logs with `journalctl`.',
      ],
      syntaxTable: [
        { flag: 'systemctl status <svc>', meaning: 'Check if a service is active and view recent logs' },
        { flag: 'systemctl restart <svc>', meaning: 'Restart a running service' },
        { flag: 'systemctl enable <svc>', meaning: 'Start the service automatically at boot' },
      ],
      examples: [
        { command: 'date', description: 'Check system time (useful when correlating journalctl logs).' },
      ],
      quizId: 'quiz-services',
    },

    // 5. Networking Basics
    {
      id: 'network-interfaces',
      domainId: 'networking',
      module: 'Network Configuration',
      title: 'Inspecting Interfaces (ip & ping)',
      difficulty: 'Beginner',
      duration: '6 min',
      overview: [
        'The `ip` command (`ip addr`, `ip route`) displays network interfaces, IP addresses, and routing tables. `ping` tests basic ICMP reachability.',
      ],
      syntaxTable: [
        { flag: 'ip addr', meaning: 'Show IP addresses and link status' },
        { flag: 'ip route', meaning: 'Display the kernel routing table' },
        { flag: 'ping -c 4 <host>', meaning: 'Send 4 ICMP echo requests' },
      ],
      examples: [
        { command: 'echo "ip addr && ping -c 4 1.1.1.1"', description: 'Typical connectivity check sequence on a Linux host.' },
      ],
      quizId: 'quiz-net-tools',
    },
    {
      id: 'dns-and-http',
      domainId: 'networking',
      module: 'Web & DNS',
      title: 'DNS Lookups & HTTP with curl',
      difficulty: 'Intermediate',
      duration: '7 min',
      overview: [
        '`dig` queries DNS records, while `curl` transfers data over HTTP/HTTPS—making it essential for testing APIs and inspecting response headers.',
      ],
      syntaxTable: [
        { flag: 'curl -I <url>', meaning: 'Fetch HTTP response headers only' },
        { flag: 'dig <domain>', meaning: 'Query DNS A/AAAA/MX records' },
      ],
      examples: [
        { command: 'echo "curl -I https://example.com"', description: 'Inspect HTTP status and headers from the CLI.' },
      ],
      quizId: 'quiz-dns-http',
    },
    {
      id: 'ssh-and-scp',
      domainId: 'networking',
      module: 'Remote Access',
      title: 'Secure Shell (SSH) & File Transfer',
      difficulty: 'Advanced',
      duration: '8 min',
      overview: [
        'SSH (port 22) provides encrypted remote terminal access. Companion tools `scp` and `rsync` copy files securely over SSH.',
      ],
      syntaxTable: [
        { flag: 'ssh user@host', meaning: 'Open an encrypted shell on a remote server' },
        { flag: 'scp file user@host:/path', meaning: 'Copy a file securely over SSH' },
      ],
      examples: [
        { command: 'echo "ssh learner@server.example.com"', description: 'Standard SSH login syntax.' },
      ],
      quizId: 'quiz-ssh-scp',
    },

    // 6. Shell Scripting & Automation
    {
      id: 'bash-basics',
      domainId: 'scripting',
      module: 'Shell Scripting',
      title: 'Shebang, Variables & Scripts',
      difficulty: 'Intermediate',
      duration: '7 min',
      overview: [
        'A Bash script is a plain text file starting with `#!/bin/bash`. Variables are assigned without spaces (`NAME="Linux"`) and referenced with `$NAME`.',
      ],
      syntaxTable: [
        { flag: '#!/bin/bash', meaning: 'Shebang line specifying the script interpreter' },
        { flag: 'chmod +x script.sh', meaning: 'Make the script executable' },
      ],
      examples: [
        { command: 'cat Projects/hello.sh', description: 'Inspect the starter shell script in Projects/.' },
      ],
      quizId: 'quiz-bash-basics',
    },
    {
      id: 'conditionals-and-loops',
      domainId: 'scripting',
      module: 'Control Flow',
      title: 'Conditionals (if/fi) & Loops',
      difficulty: 'Advanced',
      duration: '8 min',
      overview: [
        'Bash supports `if ... then ... fi` conditionals and `for` / `while` loops to automate repetitive file and system tasks.',
      ],
      syntaxTable: [
        { flag: 'if [ -f file ]; then ... fi', meaning: 'Check if a regular file exists' },
        { flag: 'for f in *.txt; do ... done', meaning: 'Iterate over matching files' },
      ],
      examples: [
        { command: 'ls Projects', description: 'List scripts in your Projects directory.' },
      ],
      quizId: 'quiz-conditionals-loops',
    },
    {
      id: 'cron-automation',
      domainId: 'scripting',
      module: 'Scheduling',
      title: 'Scheduling Jobs with Cron',
      difficulty: 'Advanced',
      duration: '7 min',
      overview: [
        '`cron` runs scheduled commands in the background. Each crontab line has five time fields: minute, hour, day-of-month, month, and day-of-week.',
      ],
      syntaxTable: [
        { flag: 'crontab -e', meaning: 'Edit the current user’s cron schedule' },
        { flag: '0 2 * * * cmd', meaning: 'Run cmd every day at 02:00 AM' },
      ],
      examples: [
        { command: 'date', description: 'Check current local time before scheduling a job.' },
      ],
      quizId: 'quiz-cron-automation',
    },
  ];

  const filterBtns = Array.from(document.querySelectorAll('[data-difficulty-filter]'));
  const progressBarEl = document.querySelector('[data-progress-bar]');
  const progressTextEl = document.querySelector('[data-progress-text]');
  const drawerToggleBtn = document.querySelector('[data-sidebar-toggle]');
  const drawerBackdropEl = document.querySelector('[data-sidebar-backdrop]');

  let activeFilter = 'All';
  let activeChapterId = CHAPTERS[0].id;
  const openDomains = new Set(DOMAINS.map((d) => d.id));

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  const getVisibleChapters = () => {
    if (activeFilter === 'All') return CHAPTERS;
    return CHAPTERS.filter((c) => c.difficulty === activeFilter);
  };

  const updateProgressBar = () => {
    const total = CHAPTERS.length;
    const completed = window.LinuxProgress
      ? CHAPTERS.filter((c) => window.LinuxProgress.isChapterComplete(c.id)).length
      : 0;
    const pct = total ? Math.round((completed / total) * 100) : 0;

    if (progressBarEl) {
      progressBarEl.style.width = pct + '%';
      progressBarEl.setAttribute('aria-valuenow', String(pct));
    }
    if (progressTextEl) {
      progressTextEl.textContent = completed + ' / ' + total + ' chapters completed (' + pct + '%)';
    }
  };

  const closeDrawer = () => {
    sidebarEl.classList.remove('is-open');
    if (drawerBackdropEl) drawerBackdropEl.hidden = true;
    if (drawerToggleBtn) drawerToggleBtn.setAttribute('aria-expanded', 'false');
  };

  const openDrawer = () => {
    sidebarEl.classList.add('is-open');
    if (drawerBackdropEl) drawerBackdropEl.hidden = false;
    if (drawerToggleBtn) drawerToggleBtn.setAttribute('aria-expanded', 'true');
  };

  const renderSidebar = () => {
    const visible = getVisibleChapters();
    const html = DOMAINS.map((domain) => {
      const domainChapters = visible.filter((c) => c.domainId === domain.id);
      if (!domainChapters.length) return '';
      const isOpen = openDomains.has(domain.id);

      return (
        '<div class="sidebar-group' + (isOpen ? ' is-open' : '') + '">' +
          '<button class="sidebar-group__toggle" type="button" data-domain-toggle="' + domain.id + '" aria-expanded="' + isOpen + '">' +
            '<span>' + escapeHtml(domain.title) + '</span>' +
            '<span class="sidebar-group__chev" aria-hidden="true">' + (isOpen ? '▾' : '▸') + '</span>' +
          '</button>' +
          '<ul class="sidebar-group__list"' + (isOpen ? '' : ' hidden') + '>' +
            domainChapters.map((ch) => {
              const done = window.LinuxProgress ? window.LinuxProgress.isChapterComplete(ch.id) : false;
              const active = ch.id === activeChapterId;
              return (
                '<li>' +
                  '<a class="sidebar-link' + (active ? ' is-active' : '') + (done ? ' is-complete' : '') + '" href="#' + ch.id + '" data-chapter-link="' + ch.id + '">' +
                    '<span class="sidebar-link__status" aria-hidden="true">' + (done ? '✓' : '') + '</span>' +
                    '<span class="sidebar-link__body">' +
                      '<span class="sidebar-link__title">' + escapeHtml(ch.title) + '</span>' +
                      '<span class="sidebar-link__meta">' + escapeHtml(ch.difficulty) + ' · ' + escapeHtml(ch.duration) + '</span>' +
                    '</span>' +
                  '</a>' +
                '</li>'
              );
            }).join('') +
          '</ul>' +
        '</div>'
      );
    }).join('');

    sidebarEl.innerHTML = html || '<p class="sidebar-empty">No chapters match this difficulty.</p>';

    sidebarEl.querySelectorAll('[data-domain-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-domain-toggle');
        if (openDomains.has(id)) openDomains.delete(id);
        else openDomains.add(id);
        renderSidebar();
      });
    });

    sidebarEl.querySelectorAll('[data-chapter-link]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const id = link.getAttribute('data-chapter-link');
        selectChapter(id, true);
        closeDrawer();
      });
    });
  };

  const renderLesson = () => {
    const chapter = CHAPTERS.find((c) => c.id === activeChapterId) || CHAPTERS[0];
    if (!chapter) return;

    const domain = DOMAINS.find((d) => d.id === chapter.domainId);
    const done = window.LinuxProgress ? window.LinuxProgress.isChapterComplete(chapter.id) : false;
    const visible = getVisibleChapters();
    const idx = visible.findIndex((c) => c.id === chapter.id);
    const prevChapter = idx > 0 ? visible[idx - 1] : null;
    const nextChapter = idx >= 0 && idx < visible.length - 1 ? visible[idx + 1] : null;

    paneEl.innerHTML =
      '<div class="lesson-header">' +
        '<div class="lesson-breadcrumb">' +
          escapeHtml(domain ? domain.title : '') + ' &rsaquo; ' + escapeHtml(chapter.module) + ' &rsaquo; ' + escapeHtml(chapter.title) +
        '</div>' +
        '<div class="lesson-header__row">' +
          '<div>' +
            '<h1>' + escapeHtml(chapter.title) + '</h1>' +
            '<div class="lesson-badges">' +
              '<span class="badge badge--' + chapter.difficulty.toLowerCase() + '">' + escapeHtml(chapter.difficulty) + '</span>' +
              '<span class="lesson-time">' + escapeHtml(chapter.duration) + '</span>' +
            '</div>' +
          '</div>' +
          '<button class="btn ' + (done ? 'btn--primary' : 'btn--ghost') + ' btn--sm" type="button" data-toggle-complete>' +
            (done ? 'Completed ✓' : 'Mark as Complete') +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="lesson-section">' +
        chapter.overview.map((p) => '<p>' + escapeHtml(p) + '</p>').join('') +
      '</div>' +

      (chapter.syntaxTable && chapter.syntaxTable.length
        ? '<div class="lesson-section">' +
            '<h2>Key Commands &amp; Flags</h2>' +
            '<div class="lesson-table-wrap"><table class="lesson-table"><thead><tr><th>Command / Flag</th><th>Description</th></tr></thead><tbody>' +
              chapter.syntaxTable.map((row) =>
                '<tr><td><code>' + escapeHtml(row.flag) + '</code></td><td>' + escapeHtml(row.meaning) + '</td></tr>'
              ).join('') +
            '</tbody></table></div>' +
          '</div>'
        : '') +

      '<div class="lesson-section">' +
        '<h2>Examples</h2>' +
        '<div class="example-list">' +
          chapter.examples.map((ex, i) =>
            '<div class="example-card">' +
              '<div class="example-card__code"><code>$ ' + escapeHtml(ex.command) + '</code></div>' +
              '<p class="example-card__desc">' + escapeHtml(ex.description) + '</p>' +
              '<div class="example-card__actions">' +
                '<button class="btn btn--ghost btn--sm" type="button" data-copy-cmd="' + i + '">Copy</button>' +
                '<button class="btn btn--primary btn--sm" type="button" data-try-cmd="' + i + '">Try in Terminal &rarr;</button>' +
              '</div>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</div>' +

      '<div class="lesson-section" id="lesson-terminal-wrap">' +
        '<h2>Try it Yourself</h2>' +
        '<div class="terminal terminal--interactive" id="courses-terminal" data-terminal>' +
          '<div class="terminal__bar">' +
            '<div class="terminal__dots" aria-hidden="true"><span></span><span></span><span></span></div>' +
            '<div class="terminal__title" data-term-title>learner@linuxlearn: ~</div>' +
            '<div class="terminal__actions">' +
              '<button class="terminal__btn" type="button" data-term-clear>Clear</button>' +
              '<button class="terminal__btn" type="button" data-term-reset>Reset</button>' +
            '</div>' +
          '</div>' +
          '<div class="terminal__body" data-term-body>' +
            '<div class="terminal__output" data-term-output aria-live="polite"></div>' +
            '<div class="terminal__input-line">' +
              '<span class="terminal__input-prefix"><span class="terminal__prompt">learner@linuxlearn</span>:<span class="terminal__path" data-term-path>~</span>$ </span>' +
              '<label class="sr-only" for="courses-term-input">Terminal command input</label>' +
              '<input class="terminal__input" id="courses-term-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-term-input>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="lesson-section" id="lesson-quiz-wrap"></div>' +

      '<nav class="lesson-pager" aria-label="Chapter navigation">' +
        (prevChapter
          ? '<button class="btn btn--ghost" type="button" data-nav-chapter="' + prevChapter.id + '">&larr; Previous: ' + escapeHtml(prevChapter.title) + '</button>'
          : '<span></span>') +
        (nextChapter
          ? '<button class="btn btn--primary" type="button" data-nav-chapter="' + nextChapter.id + '">Next: ' + escapeHtml(nextChapter.title) + ' &rarr;</button>'
          : '<span></span>') +
      '</nav>';

    const termEl = document.getElementById('courses-terminal');
    if (window.LinuxTerminal && termEl) {
      window.LinuxTerminal.init(termEl);
    }

    const quizWrap = document.getElementById('lesson-quiz-wrap');
    if (window.LinuxQuizzes && quizWrap && chapter.quizId) {
      window.LinuxQuizzes.renderQuiz(quizWrap, chapter.quizId);
    }

    const completeBtn = paneEl.querySelector('[data-toggle-complete]');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        if (window.LinuxProgress) {
          window.LinuxProgress.toggleChapterComplete(chapter.id);
        }
        updateProgressBar();
        renderSidebar();
        renderLesson();
      });
    }

    paneEl.querySelectorAll('[data-copy-cmd]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ex = chapter.examples[Number(btn.getAttribute('data-copy-cmd'))];
        if (!ex || !navigator.clipboard) return;
        try {
          await navigator.clipboard.writeText(ex.command);
          btn.textContent = 'Copied!';
          window.setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
        } catch {
          // Ignore clipboard errors.
        }
      });
    });

    paneEl.querySelectorAll('[data-try-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = chapter.examples[Number(btn.getAttribute('data-try-cmd'))];
        const targetTerm = document.getElementById('courses-terminal');
        if (!ex || !targetTerm) return;
        targetTerm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (window.LinuxTerminal) {
          window.LinuxTerminal.runCommand(targetTerm, ex.command);
        }
      });
    });

    paneEl.querySelectorAll('[data-nav-chapter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectChapter(btn.getAttribute('data-nav-chapter'), true);
      });
    });
  };

  const selectChapter = (chapterId, scrollTop) => {
    const found = CHAPTERS.find((c) => c.id === chapterId);
    if (!found) return;
    activeChapterId = found.id;
    openDomains.add(found.domainId);
    if (window.location.hash !== '#' + found.id) {
      window.history.replaceState(null, '', '#' + found.id);
    }
    renderSidebar();
    renderLesson();
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-difficulty-filter') || 'All';
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      const visible = getVisibleChapters();
      if (visible.length && !visible.some((c) => c.id === activeChapterId)) {
        activeChapterId = visible[0].id;
      }
      renderSidebar();
      renderLesson();
    });
  });

  if (drawerToggleBtn) {
    drawerToggleBtn.addEventListener('click', () => {
      if (sidebarEl.classList.contains('is-open')) closeDrawer();
      else openDrawer();
    });
  }
  if (drawerBackdropEl) {
    drawerBackdropEl.addEventListener('click', closeDrawer);
  }

  window.addEventListener('hashchange', () => {
    const hashId = window.location.hash.replace(/^#/, '');
    if (hashId && CHAPTERS.some((c) => c.id === hashId)) {
      selectChapter(hashId, false);
    }
  });

  const initialHash = window.location.hash.replace(/^#/, '');
  if (initialHash && CHAPTERS.some((c) => c.id === initialHash)) {
    activeChapterId = initialHash;
    const ch = CHAPTERS.find((c) => c.id === initialHash);
    if (ch) openDomains.add(ch.domainId);
  }

  updateProgressBar();
  renderSidebar();
  renderLesson();
})();
