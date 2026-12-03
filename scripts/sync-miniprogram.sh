#!/bin/sh
# 把共用的核心逻辑复制进小程序目录（小程序只能 require 自己目录里的文件）。
# 改了 core/ 之后运行：sh scripts/sync-miniprogram.sh
set -e
cd "$(dirname "$0")/.."
mkdir -p miniprogram/core
cp core/oinp-core.js core/draws.js miniprogram/core/
echo "已同步 core/ → miniprogram/core/"
