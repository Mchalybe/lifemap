import json, unittest, tempfile, pathlib, io
from unittest.mock import patch
import sync

class TestRefresh(unittest.TestCase):
    def test_invalid_entities(self):
        for value in ['<tag>', 'bad\nname', '__proto__']:
            with self.assertRaises(ValueError):
                sync.aggregate(dict(week_start='2026-12-27',question=dict(slug='x'),responses=[dict(status='ok',model_id=1,entities=[dict(name=value,role='answer')])]),'x')
    def test_cache_and_failed_refresh(self):
        date='2026-12-27'
        calls=[]
        class MockAPI:
            def open(self,req,timeout):
                calls.append(req.full_url)
                url=req.full_url.split('?')[0]
                if url.endswith('runs'):
                    result={'runs':[dict(status='completed',week_start=date)]}
                else:
                    row=dict(status='ok',model_id='m1',entities=[dict(role='answer',name='sample')]*2)
                    result=dict(week_start=date,question=dict(slug=url.split('/')[-2]),responses=[row,row])
                return io.BytesIO(json.dumps({'data':result}).encode())
        with tempfile.TemporaryDirectory() as root, patch.object(sync,'ROOT',pathlib.Path(root)), patch('sync.urllib.request.build_opener',return_value=MockAPI()), patch('sync.time.sleep'):
            web=sync.ROOT/'docs'
            web.mkdir()
            key='grk_'+'mock'
            sync.sync('  '+key+'  ',lambda _:None)
            dest=web/'feed.js'
            old=dest.read_bytes()
            self.assertEqual(len(calls),13)
            self.assertNotIn(key.encode(),old)
            self.assertIn(b'"sample":1',old)
            sync.sync(key,lambda _:None)
            self.assertEqual(len(calls),15)
            with patch.object(MockAPI,'open',side_effect=TimeoutError):
                with self.assertRaises(TimeoutError):sync.sync(key,lambda _:None)
            self.assertEqual(old,dest.read_bytes())


    def test_reject_missing_model(self):
        with self.assertRaises(ValueError):
            sync.aggregate(dict(week_start='2026-12-27',question=dict(slug='x'),responses=[dict(model_id=None,status='ok',entities=[])]),'x')

    def test_reject_regression_and_leak(self):
        web=sync.ROOT/'docs'
        with tempfile.TemporaryDirectory() as root,patch.object(sync,'ROOT',pathlib.Path(root)),patch('sync.urllib.request.build_opener') as op:
            d=sync.ROOT/'docs'
            d.mkdir()
            saved=(web/'feed.js').read_bytes()
            target=d/'feed.js'
            target.write_bytes(saved)
            op.return_value.open.return_value=io.BytesIO(b'{"runs":[{"week_start":"2000-01-01","status":"completed"}]}')
            with self.assertRaises(ValueError):sync.sync('grk_'+'sample',lambda _:None)
            self.assertEqual(target.read_bytes(),saved)
            import guard
            with self.assertRaises(ValueError):guard.check('data.js',b'grk_'+b'a'*30)

if __name__=='__main__':unittest.main()
