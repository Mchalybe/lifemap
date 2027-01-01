"""Offline checks for every production sharing card, including handwritten pages."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
import unittest

from PIL import Image
from share_meta import public_card

WEB = Path(__file__).resolve().parent / 'docs'
BASE = 'https://mchalybe.github.io/lifemap'


class Head(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tags, self.counts, self.title, self.in_title = {}, Counter(), '', False
        self.feed(text.partition('</head>')[0])
        self.close()

    def handle_starttag(self, name, pairs):
        attrs = dict(pairs)
        if name == 'title':
            self.in_title = True
            self.counts['title'] += 1
        elif name == 'link' and attrs.get('rel') == 'canonical':
            self.counts['canonical'] += 1
            self.tags['canonical'] = attrs.get('href')
        elif name == 'meta':
            key = attrs.get('property') or attrs.get('name')
            if key:
                self.counts[key] += 1
                self.tags[key] = attrs.get('content')

    def handle_endtag(self, name):
        if name == 'title':
            self.in_title = False

    def handle_data(self, text):
        if self.in_title:
            self.title += text


class ShareTests(unittest.TestCase):
    def test_all_public_cards(self):
        sitemap = [n.text for n in ElementTree.parse(WEB/'sitemap.xml').iter() if n.tag.endswith('}loc')]
        seen = {key: set() for key in ['canonical', 'og:title', 'description', 'og:image']}
        pages = sorted(WEB.glob('*.html'))
        self.assertGreaterEqual(len(pages), 203)
        for path in pages:
            with self.subTest(page=path.name):
                text = path.read_text(encoding='utf8')
                head = Head(text)
                t = head.tags
                for key in ['title','canonical','description','og:url','og:type','og:site_name','og:locale',
                            'og:title','og:description','og:image','og:image:width','og:image:height',
                            'og:image:type','og:image:alt','twitter:card','twitter:title','twitter:description',
                            'twitter:image','twitter:image:alt']:
                    self.assertEqual(head.counts[key], 1, key)
                    self.assertTrue((head.title if key == 'title' else t[key]).strip(), key)
                self.assertEqual(t['canonical'], BASE+'/' + ('' if path.name == 'index.html' else path.name))
                self.assertEqual(t['og:url'], t['canonical'])
                self.assertEqual(t['og:site_name'], '생활 번역기')
                self.assertEqual(t['og:locale'], 'ko_KR')
                self.assertEqual(t['og:title'], head.title)
                self.assertEqual(t['og:description'], t['description'])
                self.assertEqual(t['twitter:card'], 'summary_large_image')
                for k in ('title','description','image','image:alt'):
                    self.assertEqual(t['twitter:'+k], t['og:'+k])
                for k in seen:
                    self.assertNotIn(t[k], seen[k])
                    seen[k].add(t[k])
                video = path.name == 'demo.html'
                self.assertEqual(t['og:type'], 'video.other' if video else 'website')
                if video:
                    self.assertEqual(head.counts['og:video'], 1)
                    self.assertEqual(t['og:video'].split('?')[0], BASE+'/lifemap.mp4')
                    self.assertEqual(t['og:video:type'], 'video/mp4')
                asset = {'index':'cover.png','demo':'demo.jpg'}.get(path.stem,path.stem+'.png')
                self.assertEqual(t['og:image'].split('?')[0], BASE+'/'+asset)
                with Image.open(WEB/asset) as image:
                    self.assertEqual(image.size, (int(t['og:image:width']),int(t['og:image:height'])))
                    self.assertEqual(Image.MIME[image.format], t['og:image:type'])
                    image.verify()
                self.assertEqual(public_card(text,path.name,BASE),text)
        self.assertCountEqual(sitemap,seen['canonical'])
        print(len(pages),'unique page URLs, Open Graph cards and image assets verified')

    def test_retarget_video_and_preserve_body(self):
        content = (WEB/'demo.html').read_text(encoding='utf8')
        base = 'https://example.org/preview'
        result = public_card(content,'demo.html',base)
        self.assertEqual(result.partition('</head>')[2],content.partition('</head>')[2])
        for k in ['og:image','twitter:image','og:video','og:url','canonical']:
            url = Head(result).tags[k]
            self.assertTrue(url.startswith(base+'/'))
            self.assertEqual(urlsplit(url).query,urlsplit(Head(content).tags[k]).query)


if __name__ == '__main__':
    unittest.main()
