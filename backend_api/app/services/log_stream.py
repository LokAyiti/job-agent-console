"""In-memory log buffer used by the SSE /api/logs/stream endpoint.

The buffer captures log records emitted by the application so the frontend can
stream them in real time. It is intentionally capped to avoid unbounded memory
growth in long-running containers.
"""
from __future__ import annotations

import asyncio
import re
import threading
import time
from collections import deque
from dataclasses import dataclass
from typing import AsyncIterator

from loguru import logger


@dataclass(frozen=True)
class LogRecord:
    timestamp: str
    level: str
    message: str


_SECRET_PATTERNS = [
    re.compile(r'(api[_-]?key\s*[:=]\s*)["\']?[\w\-]{8,}["\']?', re.IGNORECASE),
    re.compile(r'(password\s*[:=]\s*)["\']?[^\s"\']+["\']?', re.IGNORECASE),
    re.compile(r'(token\s*[:=]\s*)["\']?[^\s"\']+["\']?', re.IGNORECASE),
    re.compile(r'(bearer\s+)[\w\-\.]+', re.IGNORECASE),
    re.compile(r'(client[_-]?secret\s*[:=]\s*)["\']?[^\s"\']+["\']?', re.IGNORECASE),
]


def _mask_secrets(message: str) -> str:
    """Replace likely secret values with [REDACTED]."""
    masked = message
    for pattern in _SECRET_PATTERNS:
        masked = pattern.sub(r"\1[REDACTED]", masked)
    return masked


class LogBuffer:
    """Thread-safe ring buffer of log records plus an asyncio broadcaster."""

    def __init__(self, max_size: int = 500):
        self._max_size = max(max_size, 10)
        self._records: deque[LogRecord] = deque(maxlen=self._max_size)
        self._lock = threading.Lock()
        self._queues: set[asyncio.Queue[LogRecord | None]] = set()
        self._broadcaster_lock = threading.Lock()
        self._handler_id: int | None = None
        self._start_time = time.time()

    def install(self) -> None:
        """Install a loguru sink that feeds this buffer."""
        if self._handler_id is not None:
            return

        def sink(message):
            record = message.record
            ts = time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime(record["time"].timestamp()))
            text = _mask_secrets(record["message"])
            log_record = LogRecord(timestamp=ts, level=record["level"].name, message=text)
            self._append(log_record)

        self._handler_id = logger.add(sink, level="INFO", enqueue=True)

    def _append(self, record: LogRecord) -> None:
        with self._lock:
            self._records.append(record)
        self._broadcast(record)

    def _broadcast(self, record: LogRecord) -> None:
        with self._broadcaster_lock:
            queues = list(self._queues)
        for queue in queues:
            try:
                queue.put_nowait(record)
            except asyncio.QueueFull:
                pass
            except RuntimeError:
                pass

    def records(self) -> list[LogRecord]:
        with self._lock:
            return list(self._records)

    def subscribe(self) -> asyncio.Queue[LogRecord | None]:
        queue: asyncio.Queue[LogRecord | None] = asyncio.Queue(maxsize=self._max_size)
        for record in self.records():
            try:
                queue.put_nowait(record)
            except asyncio.QueueFull:
                break
        with self._broadcaster_lock:
            self._queues.add(queue)
        return queue

    def unsubscribe(self, queue: asyncio.Queue[LogRecord | None]) -> None:
        with self._broadcaster_lock:
            self._queues.discard(queue)
        try:
            queue.put_nowait(None)
        except Exception:
            pass

    async def stream(self, queue: asyncio.Queue[LogRecord | None]) -> AsyncIterator[LogRecord]:
        while True:
            record = await queue.get()
            if record is None:
                break
            yield record

    def uptime_seconds(self) -> float:
        return time.time() - self._start_time


log_buffer = LogBuffer()


def get_log_buffer() -> LogBuffer:
    return log_buffer
