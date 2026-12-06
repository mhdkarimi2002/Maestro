#!/usr/bin/env python3
"""Offline synthetic F01 observation helper; no network or host inspection."""
import argparse
import ipaddress
import json

def capture(header: str, address: str, prefix: int) -> dict:
    data = bytes.fromhex(header)
    if len(data) != 4:
        raise ValueError("expected exactly four header octets")
    if not 0 <= prefix <= 32:
        raise ValueError("IPv4 prefix must be between 0 and 32")
    ip = ipaddress.IPv4Address(address)
    mask = ((0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF) if prefix else 0
    return {
        "header": data.hex(),
        "length": int.from_bytes(data[0:2], "big"),
        "identifier": int.from_bytes(data[2:4], "big"),
        "wrong_length": int.from_bytes(data[0:2], "little"),
        "address": str(ip),
        "prefix": prefix,
        "mask": str(ipaddress.IPv4Address(mask)),
        "network": str(ipaddress.IPv4Address(int(ip) & mask)),
    }

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("header", help="four hex octets")
    parser.add_argument("address", help="synthetic IPv4 address")
    parser.add_argument("prefix", type=int)
    args = parser.parse_args()
    try:
        record = capture(args.header, args.address, args.prefix)
    except ValueError as exc:
        parser.error(str(exc))
    print(json.dumps(record, sort_keys=True))

if __name__ == "__main__":
    main()
