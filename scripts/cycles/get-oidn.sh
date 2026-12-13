#!/bin/sh
# Intel Open Image Denoise, official x86-64 Linux release. SHA-256 supplied
# by https://github.com/RenderKit/oidn/releases/expanded_assets/v2.4.1
set -eu
mkdir -p .cache/cycles
cd .cache/cycles
tarball=oidn-2.4.1.x86_64.linux.tar.gz
if [ ! -f "$tarball" ]; then
    curl --fail --silent --show-error -L "https://github.com/RenderKit/oidn/releases/download/v2.4.1/$tarball" -o "$tarball.part"
    mv "$tarball.part" "$tarball"
fi
echo "b69ca2443a226ef692ca46bdc4f89995b1e99091f2665b906cbe07e9673e48cc  $tarball" | sha256sum -c -
tar -xzf "$tarball"
