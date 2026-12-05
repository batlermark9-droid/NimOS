# NimOS global fish config
set -gx NIM_VERSION "1.0.0"
set -gx EDITOR nvim
set -gx PAGER less
fish_add_path /usr/local/bin

abbr -a ll 'ls -lah --color=auto'
abbr -a la 'ls -A --color=auto'
abbr -a df 'df -h'
abbr -a du 'du -sh'
abbr -a free 'free -h'
abbr -a np 'nim-pkg'
abbr -a ni 'nim-info'
abbr -a nd 'nim-dash'
abbr -a nu 'nim-update'

if status is-interactive
    nim-info 2>/dev/null
end
