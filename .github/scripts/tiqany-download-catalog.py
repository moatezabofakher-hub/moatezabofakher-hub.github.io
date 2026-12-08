"""Publish the latest signed-installer release slot declarations to the static site."""
import base64
import hashlib
import json
import os
import re
import time
from datetime import datetime, timezone
from urllib.error import HTTPError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen

REPOSITORY = 'moatezabofakher-hub/moatezabofakher-hub.github.io'
OWNER = REPOSITORY.split('/')[0]
CATALOG = 'downloads/releases.json'
BOT = 'github-actions[bot]'
SLOTS = {
    'main-android': {'apk'}, 'main-win64': {'exe'},
    'employee-android': {'apk'}, 'employee-win64': {'exe'}, 'employee-win32': {'exe'},
    'guarantee-android': {'apk'}, 'guarantee-win64': {'exe', 'msi'},
}
TAG = re.compile(r'(' + '|'.join(SLOTS) + r')-v([0-9]+(?:\.[0-9]+){0,3})(?:-b([0-9]+))?')
SHA = re.compile(r'sha256:([a-fA-F0-9]{64})')
MAX_SIZE = 1536 * 1024 * 1024
# The migration job is allowed only these four immutable original publisher artifacts.
MIGRATION = {
    'main-android': ('main-android-v3.5.187-b203', 'Tiqany-Acc-Main-3.5.187-Build203.apk', 6915554, 'd3017e8c6a634f64b80e9b38f4967c6628e0341904ee615a072a87df3f0f1c4b'),
    'employee-android': ('employee-android-v3.5.187-b203', 'Tiqany-Acc-Agent-3.5.187-Build203.apk', 5451923, '8bd93a2b69c8b483e2e5839cfe0b471cdb54f6104c75ca7aa5f76b8180d1a711'),
    'guarantee-android': ('guarantee-android-v0.11.34', 'Al-Thamman-0.11.34.apk', 3379514, '7f63ad74f1cd31c9d0181b4c4c0f50465d1c22c1109a48edc1c941524972d9ae'),
    'guarantee-win64': ('guarantee-win64-v0.11.34', 'Al-Thamman-Windows-Setup-0.11.34-x64-Signed.msi', 160665600, '67107544ca78c5ff41c4200c639859e0ec99e6895da499c0088aa773ff2205fd'),
}

def api(method, path, payload=None):
    # The job token is used only with this repository's GitHub API, never during a public download.
    url = 'https://api.github.com/repos/' + REPOSITORY + '/' + path
    headers = {'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
               'Authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'User-Agent': 'Tiqany-release-catalog'}
    data = None if payload is None else json.dumps(payload).encode()
    if data is not None:
        headers['Content-Type'] = 'application/json'
    for attempt in range(4):
        try:
            with urlopen(Request(url, data=data, headers=headers, method=method), timeout=60) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise
            time.sleep(2 ** attempt)

def pages(path):
    page = 1
    while True:
        batch = api('GET', path + f'?per_page=100&page={page}')
        if not isinstance(batch, list):
            raise ValueError('Unexpected response from GitHub release listing')
        yield from batch
        if len(batch) < 100:
            return
        page += 1

def public_digest(url, size):
    with urlopen(Request(url, headers={'User-Agent': 'Tiqany-release-catalog'}), timeout=180) as response:
        digest = hashlib.sha256()
        received = 0
        while chunk := response.read(1024 * 1024):
            received += len(chunk)
            if received > size:
                raise ValueError('Public release asset exceeded its declared size')
            digest.update(chunk)
        if received != size:
            raise ValueError('Incomplete read for public release asset')
        return digest.hexdigest()

def make_entry(release, match, assets):
    key, version, build = match.groups()
    tag = release['tag_name']
    author = (release.get('author') or {}).get('login', '')
    if author not in {OWNER, BOT}:
        return None
    installers = [a for a in assets if a.get('state') == 'uploaded'
                  and a.get('name', '').rsplit('.', 1)[-1].lower() in SLOTS[key]]
    if len(installers) != 1:
        return None
    item = installers[0]
    name, size = item['name'], item['size']
    uploader = (item.get('uploader') or {}).get('login', '')
    if uploader not in {OWNER, BOT} or not 0 < size <= MAX_SIZE:
        return None
    if any(ord(c) < 32 or c in '/\\' for c in name):
        return None
    url = item.get('browser_download_url', '')
    link = urlsplit(url)
    expected_path = '/' + REPOSITORY + '/releases/download/' + tag + '/' + name
    if (link.scheme, link.netloc, unquote(link.path), link.query, link.fragment) != ('https', 'github.com', expected_path, '', ''):
        return None
    migrated = BOT in (author, uploader)
    pin = MIGRATION.get(key)
    if migrated and (not pin or pin[:3] != (tag, name, size)):
        return None
    listed = item.get('digest')
    checksum = SHA.fullmatch(listed or '')
    if checksum:
        sha = checksum[1].lower()
    elif listed is None or listed == '':
        sha = public_digest(url, size)
    else:
        return None
    if migrated and sha != pin[3]:
        return None
    label = version + (' · بناء ' + build if build else '')
    return {
        'id': str(item['id']), 'key': key, 'name': name, 'version': label, 'size': size,
        'sha256': sha, 'url': url,
        'updatedAt': max(release['published_at'], item.get('updated_at') or release['published_at'])
    }

def catalog():
    live = [r for r in pages('releases') if not r['draft'] and not r['prerelease'] and r.get('published_at')]
    # An older release edited later must not displace the most recently published valid release.
    live.sort(key=lambda r: (r['published_at'], r['id']), reverse=True)
    result = {}
    for release in live:
        match = TAG.fullmatch(release.get('tag_name', ''))
        if not match or match[1] in result or (release.get('author') or {}).get('login') not in {OWNER, BOT}:
            continue
        # Query the assets endpoint separately so an embedded partial page cannot hide duplicate installers.
        assets = pages('releases/' + str(int(release['id'])) + '/assets')
        entry = make_entry(release, match, assets)
        if entry:
            result[entry['key']] = entry
    return result

def current():
    try:
        file = api('GET', 'contents/' + CATALOG + '?ref=main')
    except HTTPError as error:
        if error.code == 404:
            return None, None
        raise
    body = json.loads(base64.b64decode(file['content']))
    if not isinstance(body.get('releases'), dict):
        raise ValueError('Existing public catalog is not in the expected format')
    return file['sha'], body['releases']

def main():
    if os.environ.get('GITHUB_REPOSITORY') != REPOSITORY:
        raise SystemExit('Run in the accounting website repository')
    for attempt in range(5):
        previous_sha, previous = current()
        releases = catalog()
        if previous == releases:
            print('Public catalog is current.')
            return
        generated_at = datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z')
        document = {'generatedAt': generated_at, 'releases': releases}
        content = (json.dumps(document, ensure_ascii=False, indent=2) + '\n').encode()
        change = {'branch': 'main', 'message': 'Refresh the signed application download catalog',
                  'content': base64.b64encode(content).decode()}
        if previous_sha:
            change['sha'] = previous_sha
        try:
            api('PUT', 'contents/' + CATALOG, change)
        except HTTPError as error:
            if error.code not in (409, 422) or attempt == 4:
                raise
            time.sleep(attempt + 1)
            continue
        print('Updated the public catalog with', len(releases), 'release slots.')
        return

if __name__ == '__main__':
    main()
