#!/usr/bin/env python3
"""Publish only public, observed main-edition states. No generator imports or writes."""

import argparse
import datetime
import inspect
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
import time
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


SERVICE = "cosmicsig-sync.service"
TIMER = "cosmicsig-sync.timer"
SEED = r"0x[0-9a-f]{64}"
LOG_LIMIT = 11 * 1024 * 1024
MAX_SEEDS = 10000


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def public_seeds(base):
    origin = urlsplit(base)
    if (
        origin.scheme not in ("http", "https")
        or not origin.hostname
        or origin.username is not None
        or origin.path not in ("", "/")
        or origin.query
        or origin.fragment
    ):
        raise ValueError()
    url = base.rstrip("/") + "/api/cosmicgame/cst/list/all/0/999999"
    request = Request(url, headers={"Accept": "application/json"})
    with build_opener(NoRedirect).open(request, timeout=5) as response:
        limit = 16 * 1024 * 1024
        raw = response.read(limit + 1)
        if response.status != 200 or len(raw) > limit:
            raise ValueError()
    data = json.loads(raw)
    rows = data["CosmicSignatureTokenList"]
    if str(data["status"]) != "1" or not isinstance(rows, list) or not 0 < len(rows) <= MAX_SEEDS:
        raise ValueError()
    seeds = set()
    for row in rows:
        value = row["Seed"].lower().removeprefix("0x")
        if not re.fullmatch("[0-9a-f]{1,64}", value):
            raise ValueError()
        seeds.add("0x" + value.zfill(64))
    return seeds


def child_env():
    """Do not pass the generator's .env to systemctl, ssh or any SSH child."""
    keep = (
        "HOME",
        "USER",
        "LOGNAME",
        "SSH_AUTH_SOCK",
        "DBUS_SESSION_BUS_ADDRESS",
        "XDG_RUNTIME_DIR",
    )
    return {
        **{key: os.environ[key] for key in keep if key in os.environ},
        "PATH": "/usr/bin:/bin",
        "LC_ALL": "C",
    }


def system_units():
    fields = (
        "Id,LoadState,ActiveState,SubState,Result,MainPID,"
        "ExecMainStartTimestampMonotonic,InactiveEnterTimestampMonotonic"
    )
    output = subprocess.run(
        ["/usr/bin/systemctl", "--user", "show", "-p", fields, SERVICE, TIMER],
        timeout=3,
        check=True,
        capture_output=True,
        text=True,
        env=child_env(),
    ).stdout
    units = {}
    for block in output.strip().split("\n\n"):
        props = dict(line.split("=", 1) for line in block.splitlines() if "=" in line)
        units[props["Id"]] = props
    return units[SERVICE], units[TIMER]


def observed_job(proc, pid, repo, destination, seeds):
    """The worker must belong to the running sync, in the production checkout."""
    parent = proc / str(pid)
    command = (parent / "cmdline").read_bytes().split(b"\0")
    if (
        not pid
        or (parent / "cwd").resolve(strict=True) != repo
        or os.fsencode(repo / "run.py") not in command
        or b"--dry-run" in command
        or b"--preflight" in command
    ):
        return None
    children = (parent / "task" / str(pid) / "children").read_text().split()
    for child in children:
        folder = proc / child
        try:
            if (folder / "cwd").resolve(strict=True) != repo:
                continue
            name = (folder / "comm").read_text().strip()
            args = (folder / "cmdline").read_bytes().rstrip(b"\0").decode().split("\0")
            if not re.search(rf"^PPid:\s+{pid}$", (folder / "status").read_text(), re.M):
                continue
            if name in ("three_body_prob", "three_body_problem"):
                binary = (folder / "exe").resolve(strict=True)
                if binary not in (
                    repo / "target/release/three_body_problem",
                    repo / "three_body_problem",
                ):
                    continue
                seed = args[-3]
                if seed in seeds and args[-4:] == ["--seed", seed, "--output", seed]:
                    return seed, "rendering"
            if name == "scp" and Path(args[0]).name == "scp":
                target = args[-1]
                seed = target.removeprefix(destination + "/").split("/")[0]
                if (
                    seed in seeds
                    and target.startswith(destination + "/" + seed + "/")
                    and any(arg.startswith("output/" + seed + "/") for arg in args[1:-1])
                ):
                    return seed, "publishing"
        except (OSError, UnicodeError, IndexError):
            continue  # The child may have exited between reads.
    return None


def log_tail(path):
    """Read backwards to the last run marker, bounded even on unrotated files."""
    marker = b"CosmicSignature asset sync started"
    chunks = []
    try:
        with path.open("rb") as stream:
            cursor = os.fstat(stream.fileno()).st_size
            stop = max(0, cursor - LOG_LIMIT)
            while cursor > stop:
                size = min(cursor - stop, 65536)
                cursor -= size
                stream.seek(cursor)
                block = stream.read(size)
                following = chunks[-1][: len(marker)] if chunks else b""
                chunks.append(block)
                if marker in block + following:
                    # The timestamp can straddle this block's beginning.
                    stream.seek(max(0, cursor - 64))
                    chunks.append(stream.read(min(cursor, 64)))
                    break
    except FileNotFoundError:
        return b""
    return b"".join(reversed(chunks))


def planned(repo, started):
    """Read the last plan across one log rotation. Forget every attempted seed."""
    raw = log_tail(repo / "imgcheck.log")
    if b"CosmicSignature asset sync started" not in raw:
        raw = log_tail(repo / "imgcheck.log.1") + b"\n" + raw
    text = raw.decode(errors="replace")
    start = text.rfind("CosmicSignature asset sync started")
    if start < 0:
        return set(), False
    header = text[text.rfind("\n", 0, start) + 1 : start]
    log_time = datetime.datetime.fromisoformat(header[:19]).timestamp()
    if abs(log_time - started) > 60:
        return set(), False
    run = text[start:]
    waiting = set()
    for match in re.finditer(rf"^.*?\[DEBUG\] MISSING  ({SEED})  \((.+)\)$", run, re.M):
        parts = match[2].split(", ")
        if any(not Path(part).name.startswith("ember") for part in parts):
            waiting.add(match[1])
    attempts = re.findall(rf"\[\d+/\d+\] seed=({SEED})", run)
    return waiting.difference(attempts), "Run budget reached;" in run


def observe(seeds, repo, state_dir, destination, service, timer, proc=Path("/proc")):
    """Only a live, evidenced plan can make an incomplete package 'queued'."""
    if service.get("LoadState") != "loaded" or service.get("Result") != "success":
        return {}
    state = service.get("ActiveState")
    running = state in ("activating", "active")
    mono = time.monotonic()
    start = int(service.get("ExecMainStartTimestampMonotonic", "0")) / 1e6
    if start <= 0 or not 0 <= mono - start <= 36 * 3600 + 360:
        return {}
    if not running:
        ended = int(service.get("InactiveEnterTimestampMonotonic", "0")) / 1e6
        if state != "inactive" or ended < start or not 0 <= mono - ended <= 360:
            return {}
    job = observed_job(proc, int(service["MainPID"]), repo, destination, seeds) if running else None
    items = dict([job]) if job else {}
    if (
        timer.get("LoadState") != "loaded"
        or timer.get("ActiveState") != "active"
        or timer.get("SubState") not in ("waiting", "running")
        or timer.get("Result") != "success"
        or os.path.lexists(state_dir / "cosmicsig-deploy/paused")
    ):
        return items
    try:
        waiting, deferred = planned(repo, time.time() - (mono - start))
    except (OSError, ValueError, OverflowError):
        return items
    if job or (not running and deferred):
        items.update({seed: "queued" for seed in (waiting & seeds) - items.keys()})
    return items


def media(request):
    """Runs on the media host. Only its fixed status document may be replaced."""
    import fcntl
    import json
    import os
    from pathlib import Path
    import re
    import stat
    import tempfile
    import time

    root = Path(request["root"])
    mode = request["mode"]
    if (
        not root.is_absolute()
        or root.resolve(strict=True) != root
        or root.parts[-2:] != ("new", "cosmicsignature")
        or mode not in ("preflight", "check", "publish")
    ):
        raise ValueError()
    filename = root / "generation-status.json"
    statuses = ("queued", "rendering", "publishing", "ready")

    def valid(seed):
        return re.fullmatch("0x[0-9a-f]{64}", seed) is not None

    def canonical(value):
        return (json.dumps(value, separators=(",", ":"), sort_keys=True) + "\n").encode()

    def ready(seed):
        folder = root / seed
        files = (
            "images/source/master.png",
            "images/web/preview.webp",
            "images/web/full.webp",
            "videos/web/main.mp4",
            "videos/web/spectral_sweep.mp4",
            "videos/hq/main.mp4",
            "videos/hq/spectral_sweep.mp4",
            "metadata/generation.json",
            "metadata/nft_traits.json",
            "metadata/assets.json",
        )
        try:
            for sub in (
                "",
                "images",
                "images/source",
                "images/web",
                "videos",
                "videos/web",
                "videos/hq",
                "metadata",
                "spectral",
            ):
                if not stat.S_ISDIR((folder / sub).lstat().st_mode):
                    return False
            for path in files:
                info = (folder / path).lstat()
                if not stat.S_ISREG(info.st_mode) or not info.st_size:
                    return False
            bins = {
                int(match[1])
                for entry in os.scandir(folder / "spectral")
                if (match := re.fullmatch(r"(\d{2})_\d+nm\.png", entry.name))
                and entry.is_file(follow_symlinks=False)
            }
            return set(range(64)) <= bins
        except FileNotFoundError:
            return False

    if not os.access(root, os.W_OK | os.X_OK):
        raise PermissionError()
    descriptor = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
        now = int(time.time())
        previous = None
        if os.path.lexists(filename):
            previous = filename.lstat()
            if (
                mode == "preflight"
                or not stat.S_ISREG(previous.st_mode)
                or previous.st_uid != os.geteuid()
                or previous.st_nlink != 1
                or previous.st_size > 1048576
            ):
                raise FileExistsError()
            raw = filename.read_bytes()
            old = json.loads(raw)
            if (
                set(old) != {"version", "items", "updatedAt"}
                or old["version"] != 1
                or type(old["updatedAt"]) is not int
                or old["updatedAt"] > now
                or not isinstance(old["items"], dict)
                or raw != canonical(old)
                or not all(valid(k) and v in statuses for k, v in old["items"].items())
            ):
                raise FileExistsError()
        items = {}
        for seed in request["seeds"]:
            if not valid(seed):
                raise ValueError()
            state = request["jobs"].get(seed)
            if ready(seed):
                items[seed] = "ready"
            elif state in statuses[:3]:
                items[seed] = state
        body = canonical({"version": 1, "updatedAt": now, "items": items})
        if mode == "publish":
            fd, tmp = tempfile.mkstemp(dir=root, prefix=".generation-status-", suffix=".part")
            try:
                with os.fdopen(fd, "wb") as stream:
                    stream.write(body)
                    stream.flush()
                    os.fchmod(fd, 0o644)
                    os.fsync(fd)
                if previous is None:
                    os.link(tmp, filename)
                elif os.path.samestat(previous, filename.lstat()):
                    os.replace(tmp, filename)
                else:
                    raise FileExistsError()
            finally:
                Path(tmp).unlink(missing_ok=True)
        return {
            **{s: list(items.values()).count(s) for s in statuses},
            "unknown": len(request["seeds"]) - len(items),
        }
    finally:
        os.close(descriptor)


def publish(mode):
    host = os.environ["COSMICSIG_SSH_HOST"]
    user = os.environ["COSMICSIG_SSH_USER"]
    root = os.environ["COSMICSIG_REMOTE_DIR"].rstrip("/")
    if (
        not re.fullmatch("[A-Za-z0-9][A-Za-z0-9._-]*", host)
        or user == "root"
        or not re.fullmatch("[a-zA-Z_][a-zA-Z_0-9-]*", user)
        or not root.endswith("/new/cosmicsignature")
        or not root.startswith("/")
        or ".." in root
    ):
        raise ValueError()
    seeds = public_seeds(os.environ["COSMICSIG_API_URL"])
    home = Path.home()
    repo = home / "Dev/CS-Image-Generation"
    state_dir = Path(os.environ.get("XDG_STATE_HOME", home / ".local/state"))
    service, timer = system_units()
    jobs = observe(seeds, repo, state_dir, user + "@" + host + ":" + root, service, timer)
    # Only a fixed Python program goes through the SSH command shell. The
    # configured destination and all external data travel as JSON on stdin.
    program = (
        "import json,os,sys\nif os.geteuid()==0: sys.exit(1)\n"
        + inspect.getsource(media)
        + "\nprint(json.dumps(media(json.load(sys.stdin))))"
    )
    command = [
        "/usr/bin/ssh",
        "-T",
        "-oBatchMode=yes",
        "-oConnectTimeout=4",
        "-oStrictHostKeyChecking=yes",
        "-oUpdateHostKeys=no",
        "-oForwardAgent=no",
        "-oClearAllForwardings=yes",
        "-oPermitLocalCommand=no",
        "-l",
        user,
        host,
        "python3 -IB -c " + shlex.quote(program),
    ]
    payload = {"root": root, "mode": mode, "seeds": sorted(seeds), "jobs": jobs}
    result = subprocess.run(
        command,
        input=json.dumps(payload),
        capture_output=True,
        text=True,
        timeout=12,
        check=True,
        env=child_env(),
    )
    counts = json.loads(result.stdout)
    fields = ("ready", "queued", "rendering", "publishing", "unknown")
    if any(type(counts[k]) is not int or not 0 <= counts[k] <= len(seeds) for k in fields):
        raise ValueError()
    if sum(counts[k] for k in fields) != len(seeds):
        raise ValueError()
    print(json.dumps({k: counts[k] for k in fields}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument(
        "--preflight",
        action="store_const",
        dest="mode",
        const="preflight",
        help="Read-only first-install check. Fail if any target exists.",
    )
    modes.add_argument(
        "--check",
        "--dry-run",
        action="store_const",
        dest="mode",
        const="check",
        help="Check and count current states without publishing.",
    )
    modes.add_argument(
        "--publish",
        action="store_const",
        dest="mode",
        const="publish",
        help="Publish the observed snapshot atomically.",
    )
    args = parser.parse_args()
    try:
        if os.geteuid() == 0:
            raise PermissionError()
        publish(args.mode)
    except Exception:
        print("Artwork status unavailable. Check configuration and access.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
