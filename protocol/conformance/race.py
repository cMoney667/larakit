#!/usr/bin/env python3
"""Sends the same edit many times at once to a running test application. Exactly one may win.

Usage: race.py http://localhost:8765/admin   (it changes post 2 of that application)
"""
import http.cookiejar, json, sys, threading, urllib.error, urllib.parse, urllib.request

base, rounds, users = sys.argv[1].rstrip("/"), 20, 12
jar = http.cookiejar.CookieJar()
urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar)).open(base).read()
cookie = "; ".join(f"{c.name}={c.value}" for c in jar)
token = next((urllib.parse.unquote(c.value) for c in jar if c.name == "XSRF-TOKEN"), "")


def call(method, body=None, version=""):
    headers = {"Accept": "application/json", "Content-Type": "application/json", "Cookie": cookie,
               "X-XSRF-TOKEN": token, "Sec-Fetch-Site": "same-origin"}
    if version:
        headers["X-Larakit-Version"] = version
    data = None if body is None else json.dumps(body).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(base + "/api/posts/2", data, headers, method=method), timeout=60) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, {}


for n in range(rounds):
    version = call("GET")[1]["version"]
    got = [None] * users
    start = threading.Barrier(users)

    def edit(i):
        start.wait()
        got[i] = call("PUT", {"title": f"Race {n}-{i}", "status": "draft", "note": ""}, version)[0]

    threads = [threading.Thread(target=edit, args=(i,)) for i in range(users)]
    [t.start() for t in threads]
    [t.join() for t in threads]
    title = call("GET")[1]["values"]["title"]
    if sorted(got) != [200] + [409] * (users - 1) or title != f"Race {n}-{got.index(200)}":
        sys.exit(f"FAILED in round {n}: {got}, stored {title!r}")
print(f"ok: {rounds} rounds, {users} users, one winner each")
