"""Build public sharing tags from the same title, description and image as the page."""
from html import escape, unescape
from pathlib import Path
from urllib.parse import urlsplit
import re


def public_card(html, filename, base):
    """Change only the head. Preserve video metadata, query versions and unrelated tags."""
    head, marker, body = html.partition('</head>')
    if not marker:
        raise ValueError(filename + ' missing document head')

    def field(pattern):
        matches = re.findall(pattern, head)
        if len(matches) != 1 or not matches[0].strip():
            raise ValueError(filename + ' missing or duplicate field ' + pattern)
        return unescape(matches[0])

    def asset(src):
        parts = urlsplit(src)
        return base + '/' + Path(parts.path).name + ('?' + parts.query if parts.query else '')

    title = field(r'<title>([^<]+)</title>')
    description = field(r'<meta name="description" content="([^"]+)"')
    image = asset(field(r'<meta property="og:image" content="([^"]+)"'))
    canonical = base + '/' + ('' if filename == 'index.html' else filename)
    video = filename == 'demo.html'
    alt = title if video else title.removesuffix(' | 생활 번역기') + ' 안내 카드'
    width, height, mime = (1280, 720, 'image/jpeg') if video else (1200, 630, 'image/png')
    og = {
        'type': 'video.other' if video else 'website', 'url': canonical,
        'site_name': '생활 번역기', 'locale': 'ko_KR', 'title': title,
        'description': description, 'image': image, 'image:type': mime,
        'image:width': width, 'image:height': height, 'image:alt': alt,
    }
    twitter = {'card': 'summary_large_image', 'title': title, 'description': description,
               'image': image, 'image:alt': alt}
    tags = ['<link rel="canonical" href="' + escape(canonical) + '">']
    for attr, prefix, values in [('property', 'og:', og), ('name', 'twitter:', twitter)]:
        tags.extend(f'<meta {attr}="{prefix}{key}" content="{escape(str(value))}">' for key, value in values.items())
    # Both handcrafted pages and generated pages may already contain a subset.
    head = re.sub(r'<link rel="canonical" href="[^"]*">', '', head)
    for attr, prefix, values in [('property', 'og:', og), ('name', 'twitter:', twitter)]:
        keys = '|'.join(re.escape(prefix + key) for key in values)
        head = re.sub(f'<meta {attr}="(?:{keys})" content="[^"]*">', '', head)
    if video:
        old = field(r'<meta property="og:video" content="([^"]+)"')
        head = head.replace('property="og:video" content="' + escape(old) + '"',
                            'property="og:video" content="' + escape(asset(old)) + '"')
    head = head.replace('</title>', '</title>' + ''.join(tags), 1)
    return head + marker + body


def build_cards(web, base):
    if not base:
        return  # Local previews have no canonical host.
    parts = urlsplit(base)
    if parts.scheme != 'https' or not parts.hostname or parts.username or parts.password or parts.query or parts.fragment:
        raise ValueError('SITE_URL must be a public HTTPS site root')
    for path in sorted(web.glob('*.html')):
        original = path.read_bytes()
        updated = public_card(original.decode('utf-8'), path.name, base.rstrip('/')).encode('utf-8')
        if updated != original:
            path.write_bytes(updated)
