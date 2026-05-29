import os
import signal
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
FRONTEND_DIR = ROOT / "frontend"
BACKEND_VENV_PY = BACKEND_DIR / ".venv" / "Scripts" / "python.exe"


def spawn_process(command: list[str], cwd: Path, env: dict[str, str] | None = None) -> subprocess.Popen:
    return subprocess.Popen(command, cwd=str(cwd), env=env)


def is_python_working(python_path: Path) -> bool:
    if not python_path.exists():
        return False
    try:
        result = subprocess.run(
            [str(python_path), "--version"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        return result.returncode == 0
    except Exception:
        return False


def stop_process(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return

    try:
        if os.name == "nt":
            proc.terminate()
        else:
            proc.send_signal(signal.SIGTERM)
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=5)


def wait_until_started(url: str, timeout_seconds: float = 10.0) -> bool:
    end = time.time() + timeout_seconds
    while time.time() < end:
        try:
            with urlopen(url, timeout=2):
                return True
        except Exception:
            time.sleep(0.25)
    return False


def is_reachable(url: str) -> bool:
    try:
        with urlopen(url, timeout=2):
            return True
    except URLError:
        return False
    except Exception:
        return False


def main() -> int:
    if not BACKEND_DIR.exists() or not FRONTEND_DIR.exists():
        print("Missing required folders: 'backend' and/or 'frontend'.")
        return 1

    if is_python_working(BACKEND_VENV_PY):
        backend_python = str(BACKEND_VENV_PY)
    else:
        if BACKEND_VENV_PY.exists():
            print(
                "Warning: backend/.venv python is not usable. "
                "Falling back to current Python interpreter."
            )
        backend_python = sys.executable
    frontend_python = sys.executable

    backend_cmd = [
        backend_python,
        "-m",
        "uvicorn",
        "main:app",
        "--host",
        "0.0.0.0",
        "--port",
        "8000",
    ]
    frontend_cmd = [frontend_python, "-m", "http.server", "8081"]

    backend_proc = None
    frontend_proc = None
    backend_started_by_script = False
    frontend_started_by_script = False
    try:
        backend_url = "http://localhost:8000/healthz"
        frontend_url = "http://localhost:8081/index.html"

        if is_reachable(backend_url):
            print("Backend already running on http://localhost:8000 (reusing existing process).")
        else:
            print("Starting backend on http://localhost:8000 ...")
            backend_proc = spawn_process(backend_cmd, BACKEND_DIR, env=os.environ.copy())
            backend_started_by_script = True

        if is_reachable(frontend_url):
            print("Frontend already running on http://localhost:8081 (reusing existing process).")
        else:
            print("Starting frontend on http://localhost:8081 ...")
            frontend_proc = spawn_process(frontend_cmd, FRONTEND_DIR)
            frontend_started_by_script = True

        backend_ok = wait_until_started(backend_url)
        frontend_ok = wait_until_started(frontend_url)

        if backend_ok and frontend_ok:
            print("Both services are running.")
            print("Backend:  http://localhost:8000")
            print("Frontend: http://localhost:8081/index.html")
        else:
            print("Warning: one or both services did not start in time.")

        print("Press Ctrl+C to stop services started by this script.")
        while True:
            if backend_started_by_script and backend_proc and backend_proc.poll() is not None:
                print("Backend process stopped unexpectedly.")
                return 1
            if frontend_started_by_script and frontend_proc and frontend_proc.poll() is not None:
                print("Frontend process stopped unexpectedly.")
                return 1
            time.sleep(0.5)

    except KeyboardInterrupt:
        print("\nStopping services...")
    finally:
        for proc, managed in (
            (backend_proc, backend_started_by_script),
            (frontend_proc, frontend_started_by_script),
        ):
            if managed and proc:
                stop_process(proc)

    print("Stopped.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
