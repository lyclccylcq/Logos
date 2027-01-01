#!/bin/sh
# Run on the operator's Mac. Only the existing, host-pinned deployment SSH
# identity can mint this link. No session or invitation is written to disk.
set -eu
link=$(ssh -T -i "$HOME/.ssh/google_compute_engine" \
  -o IdentitiesOnly=yes \
  -o HostKeyAlias=compute.6255850114252261698 \
  -o UserKnownHostsFile="$HOME/.ssh/google_compute_known_hosts" \
  -o StrictHostKeyChecking=yes -o CheckHostIP=no \
  -o BatchMode=yes -o ConnectTimeout=15 \
  yukina@35.252.204.250 \
  'cd /opt/logos/current && sudo -n -u logos /opt/logos/node/bin/node --env-file=/etc/logos/logos.env scripts/bootstrap-user.mjs --admin-link')
case "$link" in
  *[!a-zA-Z0-9.?%:/\#\&=_-]*) echo '管理台地址无效。' >&2; exit 1 ;;
  'https://35.252.204.250/#/join?invite='*'&username='*) ;;
  *) echo '无法确认管理台地址，请检查 Logos 服务器。' >&2; exit 1 ;;
esac
# Keep the single-use credential out of process arguments and terminal scrollback.
printf 'open location "%s"\n' "$link" | /usr/bin/osascript
