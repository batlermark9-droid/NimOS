#!/bin/sh
# NimOS global shell profile (loaded for all POSIX shells)

export NIM_VERSION="1.0.0"
export EDITOR="${EDITOR:-nvim}"
export PAGER="${PAGER:-less}"
export LESS="-R --mouse"
export HISTSIZE=10000
export HISTFILESIZE=20000

# Color ls
alias ls='ls --color=auto'
alias ll='ls -lah --color=auto'
alias la='ls -A --color=auto'

# Safety aliases
alias rm='rm -i'
alias cp='cp -i'
alias mv='mv -i'

# NimOS shortcuts
alias np='nim-pkg'
alias nc='nim-cache'
alias ni='nim-info'
alias nd='nim-dash'
alias nu='nim-update'

# Convenience
alias df='df -h'
alias du='du -sh'
alias free='free -h'
alias ports='ss -tuln'
alias myip='curl -s ifconfig.me'

# Colorize grep
alias grep='grep --color=auto'
alias egrep='egrep --color=auto'

# Git shortcuts
alias g='git'
alias gs='git status'
alias gp='git pull'
alias gd='git diff'

# PATH additions
export PATH="${PATH}:/usr/local/bin"

# Show MOTD only once per session (skip for sub-shells)
if [ -z "${NIM_SESSION_STARTED}" ]; then
    export NIM_SESSION_STARTED=1
    # nim-info is shown via fish config; for other shells show motd
    case "${SHELL##*/}" in
        fish) : ;;
        *) [ -f /etc/motd ] && cat /etc/motd ;;
    esac
fi
