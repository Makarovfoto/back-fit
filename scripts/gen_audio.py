"""Synthesize all cue and fact MP3s with ru-RU-DmitryNeural and write js/facts-durations.js."""
import asyncio
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
VOICE = "ru-RU-DmitryNeural"
RATE = "+0%"
PITCH = "+0Hz"
MIN_BYTES = 2048
MAX_CONCURRENCY = 4
MAX_RETRIES = 12
BACKOFF = [0.6, 1.2, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0, 10.0, 12.0, 12.0, 12.0]


def load_manifest():
    node_code = (
        "import { VOICE_CUES } from './js/voice-cues.js';"
        "import { FACTS } from './js/facts.js';"
        "console.log(JSON.stringify({ VOICE_CUES, FACTS }));"
    )
    res = subprocess.run(
        ["node", "--input-type=module", "-e", node_code],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(res.stdout)


def probe_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return round(float(res.stdout.strip()), 2)


def validate_or_clean_existing(jobs: list[dict]) -> int:
    # Remove any orphaned .tmp files first
    for sub in ("audio/cues", "audio/facts"):
        folder = ROOT / sub
        if folder.exists():
            for tmp in folder.glob("*.tmp"):
                tmp.unlink(missing_ok=True)

    existing = []
    removed = 0
    for job in jobs:
        p: Path = job["path"]
        if not p.exists():
            continue
        if p.stat().st_size <= MIN_BYTES:
            p.unlink(missing_ok=True)
            removed += 1
        else:
            existing.append(p)

    def check_one(path: Path) -> tuple[Path, bool]:
        try:
            dur = probe_duration(path)
            return path, dur > 0.3
        except Exception:
            return path, False

    if existing:
        with ThreadPoolExecutor(max_workers=8) as pool:
            for path, valid in pool.map(check_one, existing):
                if not valid:
                    path.unlink(missing_ok=True)
                    removed += 1
    return removed


async def synth_one(
    sem: asyncio.Semaphore, item: dict, progress: dict, total: int
) -> tuple[str, bool, bool]:
    out_path: Path = item["path"]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.exists() and out_path.stat().st_size > MIN_BYTES:
        progress["done"] += 1
        return item["key"], True, True

    tmp_path = out_path.with_suffix(".mp3.tmp")
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            async with sem:
                comm = edge_tts.Communicate(item["text"], VOICE, rate=RATE, pitch=PITCH)
                await comm.save(str(tmp_path))
            if tmp_path.exists() and tmp_path.stat().st_size > MIN_BYTES:
                tmp_path.replace(out_path)
                progress["done"] += 1
                if progress["done"] % 20 == 0 or progress["done"] == total:
                    print(f"Progress: {progress['done']} / {total}", flush=True)
                return item["key"], True, False
        except edge_tts.exceptions.NoAudioReceived:
            pass
        except Exception as exc:
            if attempt == MAX_RETRIES:
                print(f"ERR {item['key']}: {type(exc).__name__}: {exc}", flush=True)
        finally:
            if tmp_path.exists() and not out_path.exists():
                tmp_path.unlink(missing_ok=True)
        tmp_path.unlink(missing_ok=True)
        delay = BACKOFF[min(attempt - 1, len(BACKOFF) - 1)]
        await asyncio.sleep(delay)

    progress["done"] += 1
    return item["key"], False, False


async def main() -> None:
    data = load_manifest()
    cues = data["VOICE_CUES"]
    facts = data["FACTS"]

    jobs = []
    for cue_id, cue in cues.items():
        jobs.append(
            {
                "key": cue_id,
                "path": ROOT / cue["file"].lstrip("./"),
                "text": cue["text"],
                "is_fact": False,
            }
        )

    for f in facts:
        fid = f["id"]
        if f["kind"] == "quiz":
            jobs.append(
                {
                    "key": f"{fid}-q",
                    "path": ROOT / f["audioQ"].lstrip("./"),
                    "text": f["q"],
                    "is_fact": True,
                }
            )
            jobs.append(
                {
                    "key": f"{fid}-a",
                    "path": ROOT / f["audioA"].lstrip("./"),
                    "text": f["a"],
                    "is_fact": True,
                }
            )
        else:
            jobs.append(
                {
                    "key": fid,
                    "path": ROOT / f["audio"].lstrip("./"),
                    "text": f["text"],
                    "is_fact": True,
                }
            )

    cleaned = validate_or_clean_existing(jobs)
    print(
        f"Total jobs: {len(jobs)} ({len(cues)} cues, {len(jobs) - len(cues)} fact clips) | cleaned: {cleaned}",
        flush=True,
    )

    sem = asyncio.Semaphore(MAX_CONCURRENCY)
    progress = {"done": 0}
    results = await asyncio.gather(
        *(synth_one(sem, job, progress, len(jobs)) for job in jobs)
    )

    failed = [key for key, ok, _ in results if not ok]
    skipped = sum(1 for _, ok, sk in results if ok and sk)
    created = sum(1 for _, ok, sk in results if ok and not sk)
    print(f"Synth summary -> created: {created}, skipped: {skipped}, failed: {len(failed)}", flush=True)
    if failed:
        print("Failed keys:", ", ".join(failed), flush=True)
        raise SystemExit(1)

    fact_jobs = [j for j in jobs if j["is_fact"]]
    durations = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        for job, dur in zip(fact_jobs, pool.map(probe_duration, [j["path"] for j in fact_jobs])):
            durations[job["key"]] = dur

    dur_file = ROOT / "js" / "facts-durations.js"
    lines = ["// Auto-generated by scripts/gen_audio.py", "export const FACT_DURATIONS = {"]
    for k, v in durations.items():
        lines.append(f"  '{k}': {v},")
    lines.append("};")
    dur_file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    total_bytes = sum(j["path"].stat().st_size for j in jobs)
    cues_bytes = sum(j["path"].stat().st_size for j in jobs if not j["is_fact"])
    facts_bytes = sum(j["path"].stat().st_size for j in jobs if j["is_fact"])
    print(f"Wrote {dur_file.relative_to(ROOT)} ({len(durations)} durations)", flush=True)
    print(
        f"Sizes -> cues: {cues_bytes / (1024 * 1024):.2f} MB, "
        f"facts: {facts_bytes / (1024 * 1024):.2f} MB, "
        f"total: {total_bytes / (1024 * 1024):.2f} MB",
        flush=True,
    )


if __name__ == "__main__":
    asyncio.run(main())
