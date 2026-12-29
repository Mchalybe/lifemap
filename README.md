# 생활 번역기

한국에서 자주 가는 브랜드와 선호 이유를 바탕으로 일본 역 주변의 매장을 비교합니다.

## 로컬 실행

Python 3.11 이상에서 아래 명령을 실행한 뒤 http://127.0.0.1:8000 을 엽니다. 저장된 집계 데이터로 실행되며 키가 필요하지 않습니다.

```sh
python -m http.server 8000 --directory docs --bind 127.0.0.1
```

## 데이터 갱신

출처: GenRank.com

sync.py가 GenRank API 응답을 집계해 docs/feed.js에 저장합니다. 브라우저에서 API 키를 사용하지 않습니다. 갱신에는 Node.js 20 이상과 Python 패키지가 필요합니다. Windows 기본 글꼴 맑은 고딕을 사용할 수 없는 환경에서는 FONT_PATH에 한국어 TTF 경로를 지정합니다. SITE_URL은 배포 주소로 설정합니다.

```sh
python -m pip install -r requirements.txt
python -m unittest test_sync test_publish
python sync.py
```

키는 터미널의 숨김 입력 또는 GENRANK_API_KEY 환경 변수로만 제공합니다. 갱신 후 python guard.py로 검사하고 docs 디렉터리만 정적 호스팅에 배포합니다. 지도와 매장 자료의 출처 및 경로 안내 한계는 앱 내 표기를 참고하세요.
