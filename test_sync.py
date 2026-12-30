import json, unittest, tempfile, pathlib, io
from unittest.mock import patch
import sync

class TestRefresh(unittest.TestCase):
    def test_rate_limit(self):
        with patch('sync.time.time',return_value=0):
            self.assertEqual(sync.retry_delay({'Retry-After':'Thu, 01 Jan 1970 00:00:20 GMT'},0),20)
        for code,delay,expected in [(403,'9',[]),(429,'100',[]),(429,'11',[11,11]),(503,'invalid',[2,4])]:
            with patch('sync.urllib.request.build_opener') as op,patch('sync.time.sleep') as sleep:
                op.return_value.open.side_effect=sync.urllib.error.HTTPError('test',code,'test',{'Retry-After':delay},None)
                with self.assertRaises(sync.urllib.error.HTTPError):
                    sync.sync('grk_'+'mock',lambda _:None)
                self.assertEqual([c.args[0] for c in sleep.call_args_list],expected)

    def test_invalid_entities(self):
        for value in ['<tag>', 'bad\nname', '__proto__']:
            with self.assertRaises(ValueError):
                sync.aggregate(dict(week_start='2026-12-27',question=dict(slug='x'),responses=[dict(status='ok',model_id=1,entities=[dict(name=value,role='answer')])]),'x')
    def test_cache_and_failed_refresh(self):
        date='2026-12-27'
        fault=None
        calls=[]
        class MockAPI:
            def open(self,req,timeout):
                calls.append(req.full_url)
                url=req.full_url.split('?')[0]
                if url.endswith('runs'):
                    result={'runs':[dict(status='completed',week_start=date)]}
                else:
                    row=dict(status='ok',model_id='m1',entities=[dict(role='answer',name='sample')]*2)
                    slug=url.split('/')[-2]
                    result=dict(week_start=date,question=dict(slug=slug),responses=[row,row])
                    if fault and fault[0]==slug:
                        if fault[1]=='timeout':raise TimeoutError
                        if fault[1]=='stale':result['week_start']='2026-12-27'
                        if fault[1]=='http':raise sync.urllib.error.HTTPError(url,502,'test',{},None)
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
            date='2027-01-03'
            for slug,error,expected in [('restaurant-brands-best-gyudon','timeout',TimeoutError),
                                        ('restaurant-brands-best-general-3','http',sync.urllib.error.HTTPError),
                                        ('restaurant-brands-best-general-3-ja','stale',ValueError)]:
                with self.subTest(slug=slug,error=error):
                    fault=(slug,error)
                    with self.assertRaises(expected):sync.sync(key,lambda _:None)
                    self.assertEqual(old,dest.read_bytes())
                    self.assertFalse(dest.with_suffix('.js.tmp').exists())
            fault=None
            sync.sync(key,lambda _:None)
            self.assertEqual(dest.read_bytes().count(date.encode()),13)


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
