#!/usr/bin/env bash
set -euo pipefail

usage() {
    cat <<'EOF'
用法
  bash update-server.sh
  REGISTRY_IMAGE=仓库/镜像 DEPLOY_PORT=8088 bash update-server.sh
  bash update-server.sh 镜像:标签
  bash update-server.sh archive
  bash update-server.sh verify /服务器路径/root.txt

默认从 ghcr.io/fengfeng-666/xunwu-demo:release 拉取，监听服务器 127.0.0.1:8088。
EOF
}

if [[ $# -eq 1 && ( $1 == -h || $1 == --help ) ]]; then
    usage
    exit 0
fi

deploy_dir="$HOME/.local/share/xunwu-demo"

if [[ ${1:-} == verify ]]; then
    if [[ $# -ne 2 || ! -f $2 || ! -s $2 ]]; then
        printf '请提供服务器上非空的 root.txt 文件。\n' >&2
        exit 2
    fi
    verify_dir="$deploy_dir/verify"
    mkdir -p "$verify_dir"
    chmod 755 "$verify_dir"
    incoming=$(mktemp "$verify_dir/.root.XXXXXX")
    trap 'rm -f -- "$incoming"' EXIT
    cp -- "$2" "$incoming"
    chmod 644 "$incoming"
    mv -f -- "$incoming" "$verify_dir/root.txt"
    printf 'root.txt 已更新。请在提交校验前检查公开域名下的 /root.txt。\n'
    exit 0
fi

if [[ $# -gt 2 ]]; then
    usage >&2
    exit 2
fi

registry_image=${REGISTRY_IMAGE:-ghcr.io/fengfeng-666/xunwu-demo}
requested_image=${1:-"$registry_image:release"}
release_port=${2:-${DEPLOY_PORT:-8088}}
if [[ ! $release_port =~ ^[1-9][0-9]{0,4}$ ]] || (( release_port > 65535 )); then
    printf 'DEPLOY_PORT 必须是 1–65535 的端口号。\n' >&2
    exit 2
fi

mkdir -p "$deploy_dir/verify"
chmod 755 "$deploy_dir/verify"
cd -- "$deploy_dir"
deploy_dir=$(pwd -P)

exec 9>"$deploy_dir/release.lock"
flock -w 120 9

compose() {
    XUNWU_IMAGE="$1" XUNWU_PORT="$2" docker compose \
        --project-name xunwu-demo --project-directory "$deploy_dir" -f - "${@:3}" <<'YAML'
services:
  web:
    image: ${XUNWU_IMAGE:?}
    restart: unless-stopped
    ports:
      - "127.0.0.1:${XUNWU_PORT:?}:8080"
    volumes:
      - ./verify:/var/lib/xunwu-verification:ro
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/"]
      interval: 2s
      timeout: 3s
      retries: 5
YAML
}

if [[ $requested_image == archive ]]; then
    archive="$deploy_dir/release.tar.gz"
    if [[ ! -s $archive ]]; then
        printf '没有收到镜像归档，请先在构建机上传。\n' >&2
        exit 1
    fi
    load_output=$(docker image load --input "$archive")
    printf '%s\n' "$load_output"
    release_image=$(awk '$1 == "Loaded" && $2 == "image:" {print $3}' <<< "$load_output")
    if [[ ! $release_image =~ ^xunwu-demo:[0-9]{8}-[0-9]{6}-[a-z0-9.]+$ ]]; then
        printf '归档中没有找到唯一的寻物发布镜像。\n' >&2
        exit 1
    fi
else
    pull_output=$(docker image pull -- "$requested_image")
    printf '%s\n' "$pull_output"
    digest=$(awk '$1 == "Digest:" {print $2; exit}' <<< "$pull_output")
    if [[ ! $digest =~ ^sha256:[a-f0-9]{64}$ ]]; then
        printf '没有读到镜像摘要，当前服务保持原样。\n' >&2
        exit 1
    fi
    repository=${requested_image%@*}
    if [[ ${repository##*/} == *:* ]]; then
        repository=${repository%:*}
    fi
    release_image="$repository@$digest"
    if ! docker image inspect -- "$release_image" >/dev/null 2>&1; then
        docker image pull -- "$release_image"
    fi
fi

previous_container=$(compose "$release_image" "$release_port" ps --all --quiet web)
if [[ -n $previous_container ]]; then
    previous_image=$(docker inspect --format '{{.Config.Image}}' "$previous_container")
    previous_port=$(docker inspect --format '{{(index (index .HostConfig.PortBindings "8080/tcp") 0).HostPort}}' "$previous_container")
fi

if compose "$release_image" "$release_port" up -d --wait --wait-timeout 40 --pull never web; then
    printf '服务器已通过健康检查，监听 127.0.0.1:%s。\n' "$release_port"
    exit 0
fi

compose "$release_image" "$release_port" logs --tail 30 web >&2 || true
if [[ -n $previous_container ]]; then
    printf '新版本启动失败，恢复上一镜像及端口 %s。\n' "$previous_port" >&2
    if ! compose "$previous_image" "$previous_port" up -d --wait --wait-timeout 40 --pull never web; then
        printf '上一版本恢复失败，请检查服务器上的 xunwu-demo 容器。\n' >&2
    fi
else
    compose "$release_image" "$release_port" rm --stop --force web || true
fi
exit 1
