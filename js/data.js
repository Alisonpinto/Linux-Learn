// Local site data. Mirrors data/commands.json and data/courses.json so the
// site also works when opened directly from the file system (file://).
// Keep in sync with the JSON files when editing content.
window.LINUXLEARN_DATA = {
  commands: [
  {
    "id": "ls",
    "name": "ls",
    "description": "List directory contents",
    "syntax": "ls [options] [path]",
    "example": "ls -la /home"
  },
  {
    "id": "cd",
    "name": "cd",
    "description": "Change directory",
    "syntax": "cd [path]",
    "example": "cd ~/Documents"
  },
  {
    "id": "pwd",
    "name": "pwd",
    "description": "Display current directory",
    "syntax": "pwd",
    "example": "pwd"
  },
  {
    "id": "mkdir",
    "name": "mkdir",
    "description": "Create directories",
    "syntax": "mkdir [options] directory",
    "example": "mkdir -p projects/linux"
  },
  {
    "id": "touch",
    "name": "touch",
    "description": "Create files or update timestamps",
    "syntax": "touch file",
    "example": "touch notes.txt"
  },
  {
    "id": "cp",
    "name": "cp",
    "description": "Copy files",
    "syntax": "cp [options] source destination",
    "example": "cp -r src/ backup/"
  },
  {
    "id": "mv",
    "name": "mv",
    "description": "Move or rename files",
    "syntax": "mv source destination",
    "example": "mv old.txt new.txt"
  },
  {
    "id": "rm",
    "name": "rm",
    "description": "Remove files",
    "syntax": "rm [options] file",
    "example": "rm -i temp.log"
  },
  {
    "id": "cat",
    "name": "cat",
    "description": "Display file contents",
    "syntax": "cat [file]",
    "example": "cat /etc/hostname"
  },
  {
    "id": "grep",
    "name": "grep",
    "description": "Search text",
    "syntax": "grep [options] pattern [file]",
    "example": "grep -i error /var/log/syslog"
  },
  {
    "id": "chmod",
    "name": "chmod",
    "description": "Change file permissions",
    "syntax": "chmod [mode] file",
    "example": "chmod 755 script.sh"
  },
  {
    "id": "sudo",
    "name": "sudo",
    "description": "Execute commands with elevated privileges",
    "syntax": "sudo command",
    "example": "sudo apt update"
  }
],
  courses: [
  {
    "id": "linux-fundamentals",
    "title": "Linux Fundamentals",
    "description": "Understand what Linux is, how distributions differ, and how the system is built from the kernel up.",
    "icon": "fundamentals",
    "difficulty": "Beginner",
    "chapters": [
      "Introduction to Linux",
      "Linux Distributions",
      "Linux Architecture",
      "Linux Kernel",
      "Installing Linux",
      "Boot Process"
    ],
    "objectives": [
      "Explain what Linux is and where it is used",
      "Compare major Linux distributions",
      "Describe the layers of a Linux system",
      "Install Linux on a virtual machine"
    ]
  },
  {
    "id": "command-line-shell",
    "title": "Command Line & Shell",
    "description": "Work confidently in the terminal with Bash, pipes, redirection, and command chaining.",
    "icon": "terminal",
    "difficulty": "Beginner",
    "chapters": [
      "Terminal Basics",
      "Navigating the Shell",
      "Bash Essentials",
      "Pipes and Redirection",
      "Command Chaining"
    ],
    "objectives": [
      "Navigate the filesystem from the terminal",
      "Use pipes and redirection",
      "Chain commands with operators"
    ]
  },
  {
    "id": "file-system-storage",
    "title": "File System & Storage",
    "description": "Learn the directory layout, file operations, permissions, partitions, and mounting.",
    "icon": "storage",
    "difficulty": "Beginner",
    "chapters": [
      "Directory Structure",
      "File Operations",
      "Permissions",
      "Partitions and Mounting"
    ],
    "objectives": [
      "Read the Linux directory hierarchy",
      "Manage files and directories safely",
      "Set and interpret permissions",
      "Mount and inspect storage devices"
    ]
  },
  {
    "id": "users-groups-security",
    "title": "Users, Groups & Security",
    "description": "Manage accounts and groups, use sudo responsibly, and secure remote access with SSH.",
    "icon": "security",
    "difficulty": "Intermediate",
    "chapters": [
      "User Management",
      "Groups",
      "Sudo",
      "SSH",
      "Security Fundamentals"
    ],
    "objectives": [
      "Create and manage user accounts",
      "Use sudo with least privilege",
      "Connect securely with SSH"
    ]
  },
  {
    "id": "system-administration",
    "title": "System Administration",
    "description": "Manage processes, packages, services with systemd, logs, and basic monitoring.",
    "icon": "admin",
    "difficulty": "Intermediate",
    "chapters": [
      "Processes",
      "Package Management",
      "systemd and Services",
      "Logs",
      "Monitoring"
    ],
    "objectives": [
      "Inspect and control processes",
      "Install and update packages",
      "Manage services with systemd",
      "Read system logs"
    ]
  },
  {
    "id": "networking-automation",
    "title": "Networking & Automation",
    "description": "Understand IP addressing, DNS, networking tools, Bash scripting, and scheduled jobs.",
    "icon": "network",
    "difficulty": "Advanced",
    "chapters": [
      "IP Addressing",
      "DNS",
      "Networking Commands",
      "Bash Scripting",
      "Cron Jobs"
    ],
    "objectives": [
      "Inspect network configuration",
      "Resolve and debug DNS issues",
      "Write reusable Bash scripts",
      "Schedule recurring tasks with cron"
    ]
  }
]
};
