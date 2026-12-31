from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import publish
from directory_pages import build_directory
from release_check import verify_directory


class DirectoryTests(unittest.TestCase):
    def test_public_navigation(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            def preview(name,*_):
                (root/(name+'.png')).touch()
            def page(name):
                publish.page(name,name+' <소개>',name+' & 안내','<a href="directory.html">찾기</a>')
            with patch.object(publish,'WEB',root),patch.object(publish,'cover',preview):
                for name in ('index','guide','station-0','category-0','brand-0','q-cafe','measurements'):
                    page(name)
                build_directory(root,[{'city':'도쿄','title':'신주쿠','jp':'新宿'}],{},preview,publish.url,'')
            body=(root/'directory.html').read_text(encoding='utf8')
            self.assertIn('도쿄 · 신주쿠역',body)
            self.assertIn('新宿',body)
            self.assertIn('data-desc="brand-0 &amp; 안내"',body)
            self.assertNotIn('<소개>',body)
            verify_directory(root,'')
            (root/'directory.html').write_text(body.replace('href="brand-0.html"','href="missing.html"'),encoding='utf8')
            with self.assertRaisesRegex(ValueError,'Directory page links'):
                verify_directory(root,'')
