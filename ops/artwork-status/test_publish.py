"""Offline tests. No network, real generator processes or systemd required."""

import contextlib
import io
import json
import os
from pathlib import Path
import shlex
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import publish


A, B, C, D = ("0x" + c * 64 for c in "abcd")
PUBLIC = {A, B, C}
DEST = "render@media:/assets/new/cosmicsignature"
STAMP = "2026-12-17 18:01:08"
START = publish.datetime.datetime.fromisoformat(STAMP).timestamp()
SERVICE = {
    "LoadState": "loaded",
    "ActiveState": "activating",
    "MainPID": "123",
    "Result": "success",
    "ExecMainStartTimestampMonotonic": "100000000",
}
TIMER = {"LoadState": "loaded", "ActiveState": "active", "SubState": "running", "Result": "success"}


class ObservationTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.repo = Path(scratch.name).resolve()
        self.proc = self.repo / "proc"
        parent = self.proc / "123"
        task = parent / "task/123"
        task.mkdir(parents=True)
        (parent / "cwd").symlink_to(self.repo)
        (parent / "cmdline").write_bytes(b"python3\0" + os.fsencode(self.repo / "run.py") + b"\0")
        (task / "children").write_text("456 ")
        self.worker = self.proc / "456"
        self.worker.mkdir()
        binary = self.repo / "target/release/three_body_problem"
        binary.parent.mkdir(parents=True)
        binary.touch()
        (self.worker / "cwd").symlink_to(self.repo)
        (self.worker / "exe").symlink_to(binary)
        (self.worker / "comm").write_text("three_body_prob\n")
        (self.worker / "status").write_text("PPid:\t123\n")
        self.args("three_body_problem", "--seed", A, "--output", A)
        (self.repo / "imgcheck.log.1").write_text(
            f"{STAMP} [INFO ] CosmicSignature asset sync started\n"
            + "".join(
                f"{STAMP} [DEBUG] MISSING  {s}  (images/source/master.png)\n" for s in (A, B, C, D)
            )
        )
        self.log = self.repo / "imgcheck.log"
        self.log.write_text(
            f"{STAMP} [INFO ] [1/3] seed={C}\n"
            f"{STAMP} [ERROR] FAILURE  seed={C}\n"
            f"{STAMP} [INFO ] [2/3] seed={A}\n"
        )

    def args(self, *args):
        (self.worker / "cmdline").write_bytes(("\0".join(args) + "\0").encode())

    def states(self, service=SERVICE, timer=TIMER):
        with (
            patch("time.time", return_value=START + 400),
            patch("time.monotonic", return_value=500),
        ):
            return publish.observe(PUBLIC, self.repo, self.repo, DEST, service, timer, self.proc)

    def test_live_oneshot_and_rotated_queue_exclude_failed_and_private_seeds(self):
        self.assertEqual(self.states(), {A: "rendering", B: "queued"})
        (self.worker / "comm").write_text("three_body_problem")
        self.assertEqual(self.states()[A], "rendering")
        self.args("three_body_problem", "--seed", D, "--output", D)
        self.assertEqual(self.states(), {})

    def test_current_run_marker_straddles_read_boundary_and_skips_rotated_file(self):
        (self.repo / "imgcheck.log.1").unlink()
        (self.repo / "imgcheck.log.1").mkdir()  # fails immediately if opened
        marker = "CosmicSignature asset sync started"
        body = f"{STAMP} [DEBUG] MISSING  {B}  (images/web/full.webp)\n"
        for overlap in (0, 12, 38):
            with self.subTest(overlap=overlap):
                self.log.write_text(
                    f"{STAMP} [INFO ] " + (marker + "\n" + body).ljust(65536 + overlap)
                )
                self.assertEqual(self.states(), {A: "rendering", B: "queued"})

    def test_wrong_parent_directory_or_unrelated_command_cannot_report_progress(self):
        (self.worker / "status").write_text("PPid:\t999")
        self.assertEqual(self.states(), {})
        (self.worker / "status").write_text("PPid:\t123")
        (self.worker / "cwd").unlink()
        (self.worker / "cwd").symlink_to(self.proc)
        self.assertEqual(self.states(), {})
        (self.worker / "cwd").unlink()
        (self.worker / "cwd").symlink_to(self.repo)
        self.args("three_body_problem", "--seed", A, "--output", B)
        self.assertEqual(self.states(), {})

    def test_scp_requires_matching_local_and_remote_seed(self):
        (self.worker / "comm").write_text("scp")
        self.args("scp", "-r", "output/" + A + "/videos", DEST + "/" + A + "/")
        self.assertEqual(self.states(), {A: "publishing", B: "queued"})
        self.args("scp", "output/" + A + "/videos", DEST + "/" + B + "/")
        self.assertEqual(self.states(), {})

    def test_failed_stale_and_paused_schedules_do_not_queue(self):
        for service in (dict(SERVICE, Result="timeout"), dict(SERVICE, ActiveState="failed")):
            self.assertEqual(self.states(service), {})
        self.assertEqual(self.states(timer=dict(TIMER, ActiveState="inactive")), {A: "rendering"})
        stale = dict(SERVICE, ExecMainStartTimestampMonotonic="5000000")
        self.assertEqual(self.states(stale), {A: "rendering"})
        (self.repo / "cosmicsig-deploy").mkdir()
        (self.repo / "cosmicsig-deploy/paused").touch()
        self.assertEqual(self.states(), {A: "rendering"})

    def test_only_recent_budget_deferral_is_queued_between_runs(self):
        idle = dict(SERVICE, ActiveState="inactive", InactiveEnterTimestampMonotonic="450000000")
        self.assertEqual(self.states(idle), {})
        with self.log.open("a") as handle:
            handle.write(f"{STAMP} [INFO ] Run budget reached; 1 seeds wait for the next run\n")
        self.assertEqual(self.states(idle), {B: "queued"})
        self.assertEqual(self.states(dict(idle, InactiveEnterTimestampMonotonic="101000000")), {})

    def test_ember_only_and_prior_plans_are_not_the_main_queue(self):
        self.log.write_text(
            f"{STAMP} [INFO ] CosmicSignature asset sync started\n"
            f"{STAMP} [DEBUG] MISSING  {B}  (metadata/ember.json, videos/web/ember_medium.mp4)\n"
        )
        self.assertEqual(self.states(), {A: "rendering"})


class MediaTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name).resolve() / "new/cosmicsignature"
        self.root.mkdir(parents=True)
        self.file = self.root / "generation-status.json"
        self.request = {
            "root": str(self.root),
            "mode": "publish",
            "seeds": [A, B, C],
            "jobs": {A: "rendering", B: "queued", D: "rendering"},
        }

    def package(self, seed):
        folder = self.root / seed
        for path in [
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
            *[f"spectral/{i:02d}_500nm.png" for i in range(64)],
        ]:
            file = folder / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(b"{}")

    def test_check_never_writes_and_ready_requires_entire_original_package(self):
        self.package(A)
        for mode in ("preflight", "check"):
            counts = publish.media(dict(self.request, mode=mode))
            self.assertEqual(
                counts, {"ready": 1, "queued": 1, "unknown": 1, "rendering": 0, "publishing": 0}
            )
            self.assertFalse(self.file.exists())
        publish.media(self.request)
        data = json.loads(self.file.read_bytes())
        self.assertEqual(set(data), {"version", "updatedAt", "items"})
        self.assertEqual(data["items"], {A: "ready", B: "queued"})
        self.assertEqual(self.file.stat().st_mode & 0o777, 0o644)
        with self.assertRaises(FileExistsError):
            publish.media(dict(self.request, mode="preflight"))
        for path in (
            "metadata/assets.json",
            "videos/web/main.mp4",
            "images/web/preview.webp",
            "images/web/full.webp",
            "spectral/04_500nm.png",
        ):
            src = self.root / A / path
            src.unlink()
            self.assertEqual(publish.media(self.request)["ready"], 0)
            src.write_bytes(b"{}")

    def test_unrelated_files_traversal_and_symlinks_are_refused(self):
        self.file.write_text('{"other":"private"}')
        with self.assertRaises(FileExistsError):
            publish.media(self.request)
        self.assertEqual(self.file.read_text(), '{"other":"private"}')
        self.file.unlink()
        self.file.symlink_to(self.root / "missing")
        with self.assertRaises(FileExistsError):
            publish.media(self.request)
        with self.assertRaises(ValueError):
            publish.media(dict(self.request, root=str(self.root.parent)))
        self.file.unlink()
        with self.assertRaises(ValueError):
            publish.media(dict(self.request, seeds=["../private"]))

    def test_failed_swap_preserves_last_good_snapshot_and_cleans_up(self):
        publish.media(self.request)
        before = self.file.read_bytes()
        with patch("os.replace", side_effect=OSError), self.assertRaises(OSError):
            publish.media(dict(self.request, jobs={}))
        self.assertEqual(self.file.read_bytes(), before)
        self.assertEqual(list(self.root.iterdir()), [self.file])

    def test_single_remote_command_has_private_data_only_on_stdin(self):
        env = {
            "COSMICSIG_API_URL": "http://test.local",
            "COSMICSIG_SSH_HOST": "media",
            "COSMICSIG_SSH_USER": "render",
            "COSMICSIG_REMOTE_DIR": str(self.root),
        }

        def fake_ssh(command, **kwargs):
            self.assertIn("-oStrictHostKeyChecking=yes", command)
            self.assertIn("-oBatchMode=yes", command)
            self.assertNotIn("COSMICSIG_API_URL", kwargs["env"])
            self.assertNotIn(str(self.root), str(command))
            self.assertNotIn(A, str(command))
            self.assertLessEqual(kwargs["timeout"], 12)
            args = shlex.split(command[-1])
            self.assertEqual(args[:3], ["python3", "-IB", "-c"])
            compile(args[-1], "<worker>", "exec")
            return subprocess.CompletedProcess(
                command, 0, json.dumps(publish.media(json.loads(kwargs["input"])))
            )

        with (
            patch.dict(os.environ, env),
            patch.object(publish, "public_seeds", return_value=PUBLIC),
            patch.object(publish, "system_units", return_value=({}, {})),
            patch.object(subprocess, "run", side_effect=fake_ssh) as run,
            contextlib.redirect_stdout(io.StringIO()) as out,
        ):
            publish.publish("check")
        self.assertEqual(run.call_count, 1)
        self.assertEqual(json.loads(out.getvalue())["unknown"], 3)
        self.assertFalse(self.file.exists())


class InputTests(unittest.TestCase):
    def test_only_valid_public_api_rows_with_normalized_seeds(self):
        with patch.object(publish, "build_opener") as opener:
            response = opener.return_value.open.return_value.__enter__.return_value
            response.status = 200
            response.read.return_value = json.dumps(
                {"status": 1, "CosmicSignatureTokenList": [{"Seed": "A"}, {"Seed": "0xA"}]}
            )
            self.assertEqual(publish.public_seeds("http://test.local"), {"0x" + "0" * 63 + "a"})
            response.read.return_value = json.dumps(
                {"status": 1, "CosmicSignatureTokenList": [{"Seed": "../unsafe"}]}
            )
            with self.assertRaises(ValueError):
                publish.public_seeds("http://test.local")
            for bad in (
                "file:///etc/hosts",
                "https://user:pass@test.local",
                "http://test.local?hidden",
            ):
                with self.assertRaises(ValueError):
                    publish.public_seeds(bad)

    def test_no_private_errors_or_fallbacks(self):
        with (
            patch("sys.argv", ["publish.py", "--check"]),
            patch.object(publish, "publish", side_effect=OSError("private")),
            contextlib.redirect_stderr(io.StringIO()) as err,
        ):
            self.assertEqual(publish.main(), 1)
            self.assertNotIn("private", err.getvalue())


if __name__ == "__main__":
    unittest.main()
