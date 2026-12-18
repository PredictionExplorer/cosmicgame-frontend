# Artwork status publisher

A user timer samples the existing generator every 30 seconds. It makes one read of the public token list and one SSH call to the media host. It never starts or stops renders, takes the sync lock, or changes artwork.

## Install

Use the existing generator service account, with Linux systemd user services, Python 3.10+ on both machines, and a trusted SSH host key already installed. The timer reads the generator’s existing `~/Dev/CS-Image-Generation/.env`. It needs `COSMICSIG_API_URL` (HTTP or HTTPS origin), `COSMICSIG_SSH_HOST`, `COSMICSIG_SSH_USER` and `COSMICSIG_REMOTE_DIR` (canonical absolute directory ending in `/new/cosmicsignature`). Use non-root accounts. Only the public snapshot is world-readable.

From this directory, run the offline tests and a read-only first-install check.

```sh
python3 -B -m unittest discover -v
systemd-run --user --wait --pipe --collect \
  -p "EnvironmentFile=$HOME/Dev/CS-Image-Generation/.env" \
  /usr/bin/python3 -IB "$PWD/publish.py" --preflight
```

The check prints counts and refuses any existing target. Investigate a failure before proceeding. For later checks use `--check` or `--dry-run` with the same command.

```sh
install -D -m 0700 publish.py "$HOME/.local/lib/cosmic-art-status/publish.py"
install -d "$HOME/.config/systemd/user"
install -m 0644 cosmic-art-status.{service,timer} "$HOME/.config/systemd/user/"
systemctl --user daemon-reload
systemctl --user enable --now cosmic-art-status.timer
systemctl --user list-timers cosmic-art-status.timer
journalctl --user -u cosmic-art-status.service -n 10
```

## Interpret the snapshot

`/images/new/cosmicsignature/generation-status.json` contains `version: 1`, Unix seconds in `updatedAt`, and an `items` map keyed by canonical public seeds. An absent item means unknown. Always check freshness, including after errors. The image route caches for an hour, so request a time-bucket query string and verify freshness on each configured media origin. The publisher updates only the generator’s configured destination.

- **Ready** requires the original package’s ten nonempty files including the manifest, WebPs and films, and all 64 spectral bins. This is a presence check. Separate Ember work does not hide a published original.
- **Rendering** requires the sync service’s direct renderer child and matching working directory, executable and seed arguments. **Publishing** requires a live transfer to the same seed and configured destination.
- **Queued** requires the current run’s plan, a healthy timer, and an unattempted original. Between runs, only a recent budget deferral counts. The observer checks both current and rotated logs. A deployment pause suppresses queue predictions.

The script stages and atomically promotes only its status file. An API, SSH or destination failure leaves the previous snapshot to expire. No logs or private configuration are published. Disable the observer independently with `systemctl --user disable --now cosmic-art-status.timer`.
