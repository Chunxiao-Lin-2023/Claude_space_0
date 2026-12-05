#!/bin/bash
# PawPals (猫猫咕咕) launcher for macOS / Linux.
# First run creates a private Python environment (~/.desktop_cats_venv) and installs PySide6 there.
# Run "./run.command debug" to keep the cats attached to this Terminal so errors stay visible.
cd "$(dirname "$0")" || exit 1
if [ ! -f desktop_cats.pyw ] || [ ! -f desktopcats/app.py ]; then
  echo "文件不完整：请先完整解压 zip 包，再双击解压出来的 run.command。"
  read -n 1 -s -r -p "按任意键关闭…"; exit 1
fi
VENV="$HOME/.desktop_cats_venv"
LOG="$HOME/.desktop_cats"; mkdir -p "$LOG"
if [ ! -x "$VENV/bin/python" ]; then
  if ! command -v python3 >/dev/null 2>&1; then
    echo "需要 Python 3.9+：请从 https://www.python.org/downloads/ 安装后再双击本文件。"
    read -n 1 -s -r -p "按任意键关闭…"; exit 1
  fi
  echo "首次运行：正在准备环境（约 1 分钟）…"
  python3 -m venv "$VENV" || { echo "创建虚拟环境失败"; read -n 1; exit 1; }
fi
if ! "$VENV/bin/python" -c "import PySide6.QtWidgets" 2>/dev/null; then
  "$VENV/bin/python" -m pip install --upgrade pip >/dev/null
  "$VENV/bin/python" -m pip install PySide6-Essentials || { echo "安装 PySide6 失败"; read -n 1; exit 1; }
fi
if ! "$VENV/bin/python" desktop_cats.pyw --check; then
  echo; echo "启动检查失败（上面是错误信息，也保存在 ~/.desktop_cats/error.log）。"
  read -n 1 -s -r -p "按任意键关闭…"; exit 1
fi
if [ "$1" = "debug" ]; then
  shift
  exec "$VENV/bin/python" desktop_cats.pyw "$@"
fi
nohup "$VENV/bin/python" desktop_cats.pyw "$@" >"$LOG/launch.log" 2>&1 &
echo "已经启动啦～ 这个窗口可以关掉了。"
sleep 2
