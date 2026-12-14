"""Check public receipt mirrors from the dedicated publishing branch."""

import argparse
import datetime as dt
import json
import os
import re
import sys
from urllib import error, parse, request


CHANNELS = ("facebook", "whatsapp", "x", "youtube")
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
LAST_DATE = dt.date(2027, 12, 31)
ENDPOINT = "https://api.github.com/repos/rkarthikeyan54254/sandhyakatha/contents"
BRANCH = "ops/publishing-receipts"
POST_PATHS = {
    "x": (r"x\.com", r"/the_vamsha/status/\d+/?"),
    "facebook": (r"(?:www\.)?(?:facebook\.com|fb\.watch)", r"/.+"),
    "youtube": (r"(?:www\.)?(?:youtube\.com|youtu\.be)", r"/.+"),
    "whatsapp": (r"(?:www\.)?whatsapp\.com", r"/channel/0029VbDPZyP8KMqsuZX2GJ10/\d+/?"),
}


def receipt(channel, day):
    url = f"{ENDPOINT}/receipts/{day}/{channel}.json?ref={parse.quote(BRANCH)}"
    headers = {"Accept": "application/vnd.github.raw+json", "User-Agent": "SandhyaKathaWatchdog"}
    if os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    try:
        with request.urlopen(request.Request(url, headers=headers), timeout=20) as response:
            return json.load(response)
    except error.HTTPError as exc:
        if exc.code == 404:
            return None
        raise


def matches(data, channel, day, now):
    if not isinstance(data, dict) or set(data) != {"channel", "date", "published_at", "evidence"}:
        return False
    if data["channel"] != channel or data["date"] != str(day):
        return False
    try:
        when = dt.datetime.fromisoformat(data["published_at"].replace("Z", "+00:00"))
        link = parse.urlsplit(data["evidence"])
    except (TypeError, ValueError, AttributeError):
        return False
    if when.tzinfo is None or when.astimezone(IST).date() != day or when > now:
        return False
    if re.fullmatch(r"sha256:[0-9a-f]{64}", data["evidence"]):
        return True
    host, path = POST_PATHS[channel]
    return bool(link.scheme == "https" and re.fullmatch(host, link.netloc) and re.fullmatch(path, link.path))


def check(day, now, read=receipt):
    missing = []
    for channel in CHANNELS:
        if not matches(read(channel, day), channel, day, now):
            missing.append(channel)
    if missing:
        print(f"{day} IST has no matching live receipt for {', '.join(missing)}.")
        print("Check each outstanding channel's actual feed and local ledger before retrying a submission.")
        return 1
    print(f"{day} IST has four verified publication receipts.")
    return 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    now = dt.datetime.now(IST)
    # If an evening Actions run enters the queue and starts just after midnight,
    # reconcile the previous evening rather than reporting the new day missing.
    day = args.date or (now - dt.timedelta(hours=6)).date()
    if day > LAST_DATE:
        return 0
    try:
        return check(day, now)
    except (OSError, ValueError) as exc:
        print(f"Coverage for {day} IST is unknown. Receipt verification failed ({type(exc).__name__}).")
        return 2


if __name__ == "__main__":
    sys.exit(main())
