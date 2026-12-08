#!/bin/sh
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
control_path="$project_dir/data/deployment/evolve-ssh.sock"
mkdir -p "$project_dir/data/deployment"
chmod 700 "$project_dir/data/deployment"

if ! ssh -S "$control_path" -O check yukina@35.252.204.250 >/dev/null 2>&1; then
  ssh -M -S "$control_path" -f -N \
    -i "$HOME/.ssh/google_compute_engine" \
    -o IdentitiesOnly=yes \
    -o HostKeyAlias=compute.6255850114252261698 \
    -o UserKnownHostsFile="$HOME/.ssh/google_compute_known_hosts" \
    -o StrictHostKeyChecking=yes \
    -o CheckHostIP=no \
    -o BatchMode=yes \
    -o ConnectTimeout=15 \
    -o ConnectionAttempts=1 \
    -o ExitOnForwardFailure=yes \
    -o ServerAliveInterval=30 \
    -o ServerAliveCountMax=3 \
    -o Compression=yes \
    -L 127.0.0.1:4173:127.0.0.1:4173 \
    yukina@35.252.204.250
fi

printf '%s\n' 'Logos server connection ready at http://127.0.0.1:4173'
if [ "${1:-}" != "--no-open" ]; then
  open http://127.0.0.1:4173
fi
