#!/usr/bin/env bash
set -euo pipefail

usage() {
    cat <<'EOF'
用法
  bash deploy/release.sh
  REGISTRY_IMAGE=仓库/镜像 bash deploy/release.sh
  DEPLOY_SSH=user@server bash deploy/release.sh

构建并推送 amd64 和 arm64 镜像，默认发布到 ghcr.io/fengfeng-666/xunwu-demo:release。
设置 DEPLOY_SSH 后，改为按目标服务器架构构建，并通过 SSH 发送镜像归档。
EOF
}

if [[ $# -gt 0 ]]; then
    if [[ $# -eq 1 && ( $1 == -h || $1 == --help ) ]]; then
        usage
        exit 0
    fi
    usage >&2
    exit 2
fi

repo_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
release_tmp=$(mktemp -d)
trap 'rm -f -- "$release_tmp/release.tar.gz"; rmdir -- "$release_tmp"' EXIT
release_tag="$(date -u +%Y%m%d-%H%M%S)-$(basename -- "$release_tmp" | tr '[:upper:]' '[:lower:]')"

if [[ -n ${DEPLOY_SSH:-} ]]; then
    remote=(ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes -- "$DEPLOY_SSH")
    server_platform=$("${remote[@]}" 'docker info --format "{{.OSType}}/{{.Architecture}}"')
    case "$server_platform" in
        linux/x86_64|linux/amd64) platform=linux/amd64 ;;
        linux/aarch64|linux/arm64) platform=linux/arm64 ;;
        *) printf '暂不支持服务器平台 %s\n' "$server_platform" >&2; exit 2 ;;
    esac
    release_image="xunwu-demo:$release_tag"
    archive="$release_tmp/release.tar.gz"
    docker buildx build --platform "$platform" --provenance=false --file "$repo_dir/deploy/Dockerfile" \
        --tag "$release_image" --load "$repo_dir"
    docker image save "$release_image" | gzip -c > "$archive"
    archive_digest=$(shasum -a 256 < "$archive")
    archive_digest=${archive_digest%% *}
    "${remote[@]}" "XUNWU_ARCHIVE_DIGEST=$archive_digest" '
        set -eu
        umask 077
        deploy_dir="$HOME/.local/share/xunwu-demo"
        mkdir -p "$deploy_dir"
        incoming=$(mktemp "$deploy_dir/.release.XXXXXX")
        trap "rm -f -- \"$incoming\"" EXIT
        cat > "$incoming"
        actual=$(sha256sum < "$incoming")
        test "${actual%% *}" = "$XUNWU_ARCHIVE_DIGEST"
        mv -f -- "$incoming" "$deploy_dir/release.tar.gz"
    ' < "$archive"
    printf '镜像 %s 已上传。登录服务器后运行 bash ~/update-xunwu.sh archive。\n' "$release_image"
    exit 0
fi

registry_image=${REGISTRY_IMAGE:-ghcr.io/fengfeng-666/xunwu-demo}
if [[ ! $registry_image =~ ^[a-z0-9][a-z0-9.-]*(:[0-9]+)?(/[a-z0-9]+([._-]+[a-z0-9]+)*)+$ ]]; then
    printf '镜像仓库格式无效，例如 ghcr.io/账号/xunwu-demo。\n' >&2
    exit 2
fi

docker buildx build --platform linux/amd64,linux/arm64 --file "$repo_dir/deploy/Dockerfile" \
    --tag "$registry_image:$release_tag" --tag "$registry_image:release" --push "$repo_dir"
printf '镜像已推送 %s:release（版本 %s）。登录服务器后运行更新脚本。\n' "$registry_image" "$release_tag"
