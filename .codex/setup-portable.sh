#!/usr/bin/env bash

# Non-root managed Linux environments cannot install Nix system-wide.
# Keep downloaded tools and writable caches inside the checkout instead.
set -euo pipefail

readonly REPO_ROOT="$(git rev-parse --show-toplevel)"
readonly TOOL_ROOT="${REPO_ROOT}/.codex/.runtime"
readonly NODE_VERSION="$(cat "${REPO_ROOT}/.node-version")"
readonly NODE_ROOT="${TOOL_ROOT}/node-v${NODE_VERSION}"
readonly PNPM_VERSION="12.30.1" # Keep aligned with package.json and flake.nix.
readonly BETTERLEAKS_VERSION="1.4.1" # Matches the nixpkgs revision in flake.lock.

cd "${REPO_ROOT}"
[[ "$(uname -s)" == "Linux" ]] || { echo "Portable setup requires Linux." >&2; exit 1; }
# Node hashes are from https://nodejs.org/dist/v26.13.0/SHASUMS256.txt.
case "$(uname -m)" in
  x86_64)
    ARCH=x64
    NODE_SHA256=d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997
    PNPM_SHA256=49bb526fbc273538be733746d044ac016f20b12c74bf57dd35f5296c433ca2c2
    BETTERLEAKS_SHA256=2635ff988d9194cd3070155138589081a54a3438d79ca9b83268addd2fd844cc
    ;;
  aarch64)
    ARCH=arm64
    NODE_SHA256=406fe3fbde1c054adff8b297c16fdb5af6659db327c1ac8acd46b56ef1af9a92
    PNPM_SHA256=678a1e17b3c7e2c47222b6b0c64e461bac9aa5a392c093fe86842591a9c48322
    BETTERLEAKS_SHA256=23ed05ce217c21d39e723c6d970a9fd0b9e9b686eae1aebf9d778fb7a77acc92
    ;;
  *) echo "Unsupported Linux architecture: $(uname -m)" >&2; exit 1 ;;
esac

mkdir -p "${TOOL_ROOT}"/{bin,pnpm,cache,config,data}
readonly DOWNLOAD_DIR="$(mktemp -d)"
trap 'rm -rf "${DOWNLOAD_DIR}"' EXIT

if [[ ! -x "${NODE_ROOT}/bin/node" ]] ||
  [[ "$("${NODE_ROOT}/bin/node" --version)" != "v${NODE_VERSION}" ]]; then
  curl -fsSL --retry 3 "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${ARCH}.tar.xz" -o "${DOWNLOAD_DIR}/node.tar.xz"
  printf '%s  %s\n' "${NODE_SHA256}" "${DOWNLOAD_DIR}/node.tar.xz" | sha256sum -c -
  mkdir -p "${NODE_ROOT}"
  tar -xJf "${DOWNLOAD_DIR}/node.tar.xz" -C "${NODE_ROOT}" --strip-components=1
fi
export PATH="${NODE_ROOT}/bin:${PATH}"
[[ "$(node --version)" == "v${NODE_VERSION}" ]] || {
  echo "Pinned Node.js is not available on PATH." >&2
  exit 1
}
[[ "$(node -p 'require("./package.json").packageManager')" == "pnpm@${PNPM_VERSION}" ]] || {
  echo "Update the portable pnpm version and checksum to match package.json." >&2
  exit 1
}

if [[ ! -x "${TOOL_ROOT}/pnpm/pnpm" ]] ||
  [[ "$("${TOOL_ROOT}/pnpm/pnpm" --pm-on-fail=ignore --version 2>/dev/null || true)" != "${PNPM_VERSION}" ]]; then
  curl -fsSL --retry 3 "https://github.com/pnpm/pnpm/releases/download/v${PNPM_VERSION}/pnpm-linux-${ARCH}.tar.gz" -o "${DOWNLOAD_DIR}/pnpm.tar.gz"
  printf '%s  %s\n' "${PNPM_SHA256}" "${DOWNLOAD_DIR}/pnpm.tar.gz" | sha256sum -c -
  rm -rf "${TOOL_ROOT}/pnpm"
  mkdir -p "${TOOL_ROOT}/pnpm"
  tar -xzf "${DOWNLOAD_DIR}/pnpm.tar.gz" -C "${TOOL_ROOT}/pnpm"
fi
chmod +x "${TOOL_ROOT}/pnpm/pnpm"
ln -sfn ../pnpm/pnpm "${TOOL_ROOT}/bin/pnpm"

if [[ ! -x "${TOOL_ROOT}/bin/betterleaks" ]] ||
  [[ "$("${TOOL_ROOT}/bin/betterleaks" version)" != "${BETTERLEAKS_VERSION}" ]]; then
  curl -fsSL --retry 3 "https://github.com/betterleaks/betterleaks/releases/download/v${BETTERLEAKS_VERSION}/betterleaks_${BETTERLEAKS_VERSION}_linux_${ARCH}.tar.gz" -o "${DOWNLOAD_DIR}/betterleaks.tgz"
  printf '%s  %s\n' "${BETTERLEAKS_SHA256}" "${DOWNLOAD_DIR}/betterleaks.tgz" | sha256sum -c -
  tar -xzf "${DOWNLOAD_DIR}/betterleaks.tgz" -C "${TOOL_ROOT}/bin" betterleaks
fi

readonly ENV_FILE="${TOOL_ROOT}/env.sh"
{
  printf 'export PATH=%q:%q:%q:$PATH\n' "${TOOL_ROOT}/bin" "${NODE_ROOT}/bin" "${REPO_ROOT}/node_modules/.bin"
  printf 'export XDG_CACHE_HOME=%q\n' "${TOOL_ROOT}/cache"
  printf 'export XDG_CONFIG_HOME=%q\n' "${TOOL_ROOT}/config"
  printf 'export XDG_DATA_HOME=%q\n' "${TOOL_ROOT}/data"
} > "${ENV_FILE}"

# Login shells read .profile; noninteractive bash returns early from .bashrc.
# Add this before that return so subsequent agent shells and hooks inherit it.
printf -v SOURCE_LINE '[ ! -r %q ] || . %q' "${ENV_FILE}" "${ENV_FILE}"
for PROFILE in "${HOME}/.profile" "${HOME}/.bashrc"; do
  [[ -e "${PROFILE}" ]] || touch "${PROFILE}"
  if ! grep -qxF "${SOURCE_LINE}" "${PROFILE}"; then
    PROFILE_TEMP="$(mktemp)"
    printf '%s\n' "${SOURCE_LINE}" > "${PROFILE_TEMP}"
    cat "${PROFILE}" >> "${PROFILE_TEMP}"
    cat "${PROFILE_TEMP}" > "${PROFILE}"
    rm "${PROFILE_TEMP}"
  fi
done
# shellcheck disable=SC1090
source "${ENV_FILE}"
[[ "$(pnpm --version)" == "${PNPM_VERSION}" ]] || {
  echo "Pinned pnpm is not available on PATH." >&2
  exit 1
}

pnpm install --frozen-lockfile
pnpm run hooks:install
pnpm run guard:betterleaks-canary
node --version
pnpm --version
betterleaks version
echo "Portable setup complete. Browser installation is separate on non-root Linux."
