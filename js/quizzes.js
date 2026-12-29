/* Interactive multiple-choice quiz module for LinuxLearn courses. */
(function () {
  const QUIZZES = {
    'quiz-linux-intro': [
      {
        question: 'Which command prints the username of the currently logged-in user?',
        options: ['pwd', 'whoami', 'ls -a', 'uname'],
        correctIndex: 1,
        explanation: 'whoami outputs the effective username of the current user.',
      },
      {
        question: 'What does the `pwd` command stand for?',
        options: ['Print Working Directory', 'Password', 'Process Watch Daemon', 'Path With Dots'],
        correctIndex: 0,
        explanation: 'pwd prints the full absolute path of your current working directory.',
      },
    ],
    'quiz-shell-nav': [
      {
        question: 'Which command moves you up one level to the parent directory?',
        options: ['cd ~', 'cd /', 'cd ..', 'cd -'],
        correctIndex: 2,
        explanation: '`..` represents the parent directory in Linux paths.',
      },
    ],
    'quiz-help-man': [
      {
        question: 'Which flag is commonly used with commands to display a quick usage summary?',
        options: ['--help', '--info', '--man', '--list'],
        correctIndex: 0,
        explanation: 'Most GNU/Linux utilities support `--help` for concise usage output.',
      },
    ],
    'quiz-fs-hierarchy': [
      {
        question: 'In the Linux Filesystem Hierarchy Standard, where are user home directories typically located?',
        options: ['/etc', '/var', '/home', '/bin'],
        correctIndex: 2,
        explanation: 'Standard user home directories live under `/home/<username>`.',
      },
    ],
    'quiz-files-dirs': [
      {
        question: 'Which command creates a new empty file if it does not already exist?',
        options: ['mkdir', 'touch', 'cat', 'echo'],
        correctIndex: 1,
        explanation: '`touch` creates an empty file or updates the timestamp of an existing one.',
      },
    ],
    'quiz-reading-redirection': [
      {
        question: 'What is the difference between `>` and `>>` in shell redirection?',
        options: [
          '`>` appends, `>>` overwrites',
          '`>` overwrites, `>>` appends',
          'Both do the exact same thing',
          '`>>` only works with directories',
        ],
        correctIndex: 1,
        explanation: '`>` replaces the file contents, while `>>` appends to the end of the file.',
      },
    ],
    'quiz-users-groups': [
      {
        question: 'Which file stores basic user account information on a Linux system?',
        options: ['/etc/passwd', '/etc/hosts', '/var/log/users', '/home/users'],
        correctIndex: 0,
        explanation: '`/etc/passwd` contains user account records (username, UID, GID, home, shell).',
      },
    ],
    'quiz-permissions': [
      {
        question: 'In `chmod 755 script.sh`, what permissions does the owner (7) receive?',
        options: ['Read and write only', 'Read and execute only', 'Read, write, and execute', 'Execute only'],
        correctIndex: 2,
        explanation: '4 (read) + 2 (write) + 1 (execute) = 7.',
      },
    ],
    'quiz-sudo-ownership': [
      {
        question: 'Which command changes the owner and/or group of a file?',
        options: ['chmod', 'chown', 'chgrp', 'usermod'],
        correctIndex: 1,
        explanation: '`chown user:group file` updates file ownership.',
      },
    ],
    'quiz-processes': [
      {
        question: 'Which signal does `kill -9 <PID>` send to a process?',
        options: ['SIGTERM', 'SIGHUP', 'SIGKILL', 'SIGINT'],
        correctIndex: 2,
        explanation: 'Signal 9 is `SIGKILL`, which forces immediate termination.',
      },
    ],
    'quiz-monitoring': [
      {
        question: 'Which command shows human-readable disk space usage for mounted filesystems?',
        options: ['df -h', 'du -s', 'free -m', 'top'],
        correctIndex: 0,
        explanation: '`df -h` reports filesystem disk space usage in human-readable units.',
      },
    ],
    'quiz-services': [
      {
        question: 'Which `systemctl` subcommand enables a service to start automatically at boot?',
        options: ['systemctl start', 'systemctl enable', 'systemctl status', 'systemctl reload'],
        correctIndex: 1,
        explanation: '`systemctl enable <service>` creates the symlink so the service starts on boot.',
      },
    ],
    'quiz-net-tools': [
      {
        question: 'Which modern command replaces `ifconfig` for viewing and configuring network interfaces?',
        options: ['ip addr', 'ping', 'netstat', 'route'],
        correctIndex: 0,
        explanation: '`ip addr` (from `iproute2`) is the modern standard on Linux.',
      },
    ],
    'quiz-dns-http': [
      {
        question: 'Which flag with `curl` fetches only the HTTP response headers?',
        options: ['-O', '-I', '-X', '-s'],
        correctIndex: 1,
        explanation: '`curl -I <url>` sends a HEAD request and prints the response headers.',
      },
    ],
    'quiz-ssh-scp': [
      {
        question: 'What is the default TCP port for SSH?',
        options: ['21', '22', '80', '443'],
        correctIndex: 1,
        explanation: 'SSH listens on TCP port 22 by default.',
      },
    ],
    'quiz-bash-basics': [
      {
        question: 'What is the purpose of `#!/bin/bash` at the top of a shell script?',
        options: [
          'It is a decorative comment',
          'It specifies the interpreter (shebang) used to run the script',
          'It makes the file executable automatically',
          'It imports standard libraries',
        ],
        correctIndex: 1,
        explanation: 'The shebang (`#!`) tells the kernel which interpreter to invoke.',
      },
    ],
    'quiz-conditionals-loops': [
      {
        question: 'In Bash, which keyword closes an `if` block?',
        options: ['end', 'endif', 'fi', 'done'],
        correctIndex: 2,
        explanation: 'Bash `if` statements are closed with `fi`.',
      },
    ],
    'quiz-cron-automation': [
      {
        question: 'In a crontab entry `0 2 * * * /backup.sh`, when does the job run?',
        options: ['Every 2 minutes', 'Every day at 02:00 AM', 'Every Monday at 2:00 PM', 'Every 2 hours'],
        correctIndex: 1,
        explanation: 'Minute `0`, Hour `2`, every day/month/weekday = 02:00 AM daily.',
      },
    ],
  };

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  const renderQuiz = (containerEl, quizId) => {
    if (!containerEl) return;
    const questions = QUIZZES[quizId];
    if (!questions || !questions.length) {
      containerEl.innerHTML = '';
      return;
    }

    const saved = window.LinuxProgress ? window.LinuxProgress.getQuizScore(quizId) : null;

    containerEl.innerHTML =
      '<div class="quiz-card" data-quiz-id="' + escapeHtml(quizId) + '">' +
        '<div class="quiz-card__head">' +
          '<h3>Knowledge Check</h3>' +
          (saved ? '<span class="quiz-card__saved">Best/Last: ' + saved.score + '/' + saved.total + '</span>' : '') +
        '</div>' +
        '<div class="quiz-card__questions">' +
          questions.map((q, qIdx) =>
            '<fieldset class="quiz-q" data-q-index="' + qIdx + '">' +
              '<legend class="quiz-q__prompt">' + (qIdx + 1) + '. ' + escapeHtml(q.question) + '</legend>' +
              '<div class="quiz-q__options">' +
                q.options.map((opt, oIdx) =>
                  '<label class="quiz-option">' +
                    '<input type="radio" name="quiz-' + escapeHtml(quizId) + '-' + qIdx + '" value="' + oIdx + '">' +
                    '<span>' + escapeHtml(opt) + '</span>' +
                  '</label>'
                ).join('') +
              '</div>' +
              '<p class="quiz-q__feedback" data-quiz-feedback aria-live="polite"></p>' +
            '</fieldset>'
          ).join('') +
        '</div>' +
        '<div class="quiz-card__actions">' +
          '<button class="btn btn--primary btn--sm" type="button" data-quiz-submit>Check Answers</button>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-quiz-retry>Retry Quiz</button>' +
          '<span class="quiz-card__result" data-quiz-result aria-live="polite"></span>' +
        '</div>' +
      '</div>';

    const submitBtn = containerEl.querySelector('[data-quiz-submit]');
    const retryBtn = containerEl.querySelector('[data-quiz-retry]');
    const resultEl = containerEl.querySelector('[data-quiz-result]');
    const qEls = Array.from(containerEl.querySelectorAll('.quiz-q'));

    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        let score = 0;
        qEls.forEach((qEl, idx) => {
          const q = questions[idx];
          const selected = qEl.querySelector('input[type="radio"]:checked');
          const fb = qEl.querySelector('[data-quiz-feedback]');
          qEl.classList.remove('is-correct', 'is-incorrect');

          if (!selected) {
            qEl.classList.add('is-incorrect');
            if (fb) fb.textContent = 'Select an option to check your answer.';
            return;
          }

          const isCorrect = Number(selected.value) === q.correctIndex;
          if (isCorrect) score += 1;
          qEl.classList.add(isCorrect ? 'is-correct' : 'is-incorrect');
          if (fb) fb.textContent = (isCorrect ? 'Correct! ' : 'Incorrect. ') + q.explanation;
        });

        if (resultEl) {
          resultEl.textContent = 'Score: ' + score + ' / ' + questions.length;
        }
        if (window.LinuxProgress) {
          window.LinuxProgress.saveQuizScore(quizId, score, questions.length);
        }
      });
    }

    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        qEls.forEach((qEl) => {
          qEl.classList.remove('is-correct', 'is-incorrect');
          qEl.querySelectorAll('input[type="radio"]').forEach((r) => { r.checked = false; });
          const fb = qEl.querySelector('[data-quiz-feedback]');
          if (fb) fb.textContent = '';
        });
        if (resultEl) resultEl.textContent = '';
      });
    }
  };

  window.LinuxQuizzes = {
    renderQuiz,
  };
})();
