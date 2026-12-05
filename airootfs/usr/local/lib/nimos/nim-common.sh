# shellcheck shell=bash
# NimOS shared helpers (sourced by nim-install and nim-desktop)

# Desktop environments: name -> packages / display manager
desktop_label() {
    case "$1" in
        xfce)     echo "XFCE (light, classic)" ;;
        plasma)   echo "KDE Plasma (full-featured)" ;;
        gnome)    echo "GNOME (polished, heavy)" ;;
        lxqt)     echo "LXQt (lightest full desktop)" ;;
        mate)     echo "MATE (traditional)" ;;
        cinnamon) echo "Cinnamon (familiar, Windows-like)" ;;
        sway)     echo "Sway (tiling, keyboard-driven, Wayland)" ;;
        none)     echo "None (console only)" ;;
    esac
}

desktop_pkgs() {
    case "$1" in
        xfce)     echo "xfce4 xfce4-goodies lightdm lightdm-gtk-greeter network-manager-applet pavucontrol" ;;
        plasma)   echo "plasma-meta sddm konsole dolphin kate" ;;
        gnome)    echo "gnome gdm" ;;
        lxqt)     echo "lxqt sddm network-manager-applet" ;;
        mate)     echo "mate mate-extra lightdm lightdm-gtk-greeter network-manager-applet" ;;
        cinnamon) echo "cinnamon lightdm lightdm-gtk-greeter gnome-terminal network-manager-applet" ;;
        sway)     echo "sway foot wofi waybar swaylock swayidle brightnessctl grim slurp xdg-desktop-portal-wlr network-manager-applet greetd greetd-tuigreet" ;;
        none)     echo "" ;;
    esac
}

desktop_dm() {
    case "$1" in
        xfce|mate|cinnamon) echo lightdm ;;
        plasma|lxqt)        echo sddm ;;
        gnome)              echo gdm ;;
        sway)               echo greetd ;;
        *)                  echo "" ;;
    esac
}

# greetd needs a config that starts sway
desktop_extra_config() { # $1 = desktop, $2 = root dir ("" for the running system)
    if [[ "$1" == sway ]]; then
        mkdir -p "$2/etc/greetd"
        cat > "$2/etc/greetd/config.toml" <<'EOT'
[terminal]
vt = 1

[default_session]
command = "tuigreet --time --remember --cmd sway"
user = "greeter"
EOT
    fi
}

# GPU detection (sets GPU_NVIDIA / GPU_AMD / GPU_INTEL to 0 or 1)
gpu_detect() {
    GPU_NVIDIA=0; GPU_AMD=0; GPU_INTEL=0
    local gl; gl="$(lspci -nn 2>/dev/null | grep -E 'VGA compatible|3D controller|Display controller' || true)"
    grep -qi '\[10de:' <<<"$gl" && GPU_NVIDIA=1
    grep -qi '\[1002:' <<<"$gl" && GPU_AMD=1
    grep -qi '\[8086:' <<<"$gl" && GPU_INTEL=1
    GPU_LIST="$gl"
}
