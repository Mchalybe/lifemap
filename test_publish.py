"""Check public URL generation offline, with no API key or deployment."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import shutil, unittest, xml.etree.ElementTree as ET
import publish

class PublicPages(unittest.TestCase):
    def test_fixed_cover(self):
        with TemporaryDirectory() as tmp,patch.object(publish,'WEB',Path(tmp)):
            target=Path(tmp)/'cover.png'
            publish.ensure_home_cover()
            self.assertEqual(target.read_bytes(),(publish.ROOT/'docs'/'cover.png').read_bytes())
            target.write_bytes(b'custom preview')
            publish.ensure_home_cover()
            self.assertEqual(target.read_bytes(),b'custom preview')

    def test_public(self):
        with TemporaryDirectory() as tmp:
            web=Path(tmp)
            for name in ('index.html','app.js','geo.js','feed.js'):
                shutil.copyfile(publish.WEB/name,web/name)
            base='https://example.org/life'
            with patch.object(publish,'WEB',web),patch.object(publish,'BASE',base),patch.object(publish,'cover') as render:
                publish.build()
                self.assertEqual((web/'cover.png').read_bytes(),(publish.ROOT/'docs'/'cover.png').read_bytes())
                (web/'cover.png').write_bytes(b'custom preview')
                publish.build()
                self.assertEqual((web/'cover.png').read_bytes(),b'custom preview')
                self.assertNotIn('cover',[call.args[0] for call in render.call_args_list])
            urls=[e.text for e in ET.parse(web/'sitemap.xml').iter() if e.tag.endswith('}loc')]
            pages=list(web.glob('*.html'))
            self.assertEqual(len(urls),len(pages))
            self.assertGreaterEqual(len(pages),200)
            self.assertIn(base+'/sitemap.xml',(web/'robots.txt').read_text(encoding='utf8'))
            for page in pages:
                html=page.read_text(encoding='utf8')
                self.assertNotIn('src="maps-config.js"',html)
                if page.name.startswith('station-'):
                    self.assertIn('역 주변 식당',html)
                    self.assertIn('출구와 출발점',html)
                    self.assertIn('dine=1',html)
                url=base+'/'+('' if page.name=='index.html' else page.name)
                self.assertIn(url,urls)
                self.assertEqual(html.count('rel="canonical"'),1)
                self.assertIn('rel="canonical" href="'+url+'"',html)
                self.assertIn('property="og:image" content="'+base+'/',html)
                self.assertNotIn('noindex',html.lower())
            index=(web/'index.html').read_text(encoding='utf8')
            self.assertEqual(index.count('id="trialStart"'),1)
            self.assertEqual(index.count('id="staticResult"'),1)
            self.assertIn('도쿄 카페 · 도보 5분 표본 비교',index)
            print(len(pages),'static pages verified')
if __name__=='__main__':unittest.main()
