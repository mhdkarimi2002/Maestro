"""Record the Academy's own bounded loopback fixture in a fresh network namespace."""
import pathlib
import socket
import struct
import subprocess
import sys
import time

root = pathlib.Path(__file__).resolve().parents[1]
with socket.socket(socket.AF_PACKET, socket.SOCK_RAW, socket.htons(3)) as capture:
    capture.bind(("lo", 0))
    capture.settimeout(0.2)
    result = subprocess.run([sys.executable, root / "fixtures/stream.py"], check=True, timeout=8)
    packets = []
    limit = time.monotonic() + 1
    while time.monotonic() < limit and len(packets) < 100:
        try:
            frame, (_, _, direction, *_) = capture.recvfrom(65535)
        except TimeoutError:
            break
        if direction != socket.PACKET_OUTGOING and frame[12:14] == b"\x08\x00" and frame[23] == 6:
            packets.append((time.time_ns(), frame))
if len(packets) < 7:
    raise RuntimeError("Incomplete TCP capture")
destination = root / "fixtures/tcp-loopback.pcap"
with destination.open("wb") as file:
    file.write(struct.pack("<IHHIIII", 0xa1b2c3d4, 2, 4, 0, 0, 65535, 1))
    # Timestamp deltas reflect capture drain time, so do not use this sample for RTT measurement.
    for ns, frame in packets:
        sec, fractional = divmod(ns, 1_000_000_000)
        file.write(struct.pack("<IIII", sec, fractional // 1000, len(frame), len(frame)))
        file.write(frame)
print(f"Recorded {len(packets)} loopback packets in {destination.name}")
