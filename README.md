# 생활 번역기

한국에서 자주 가는 브랜드와 선호 이유를 바탕으로 일본 역 주변의 매장을 비교합니다.

[직접 사용](https://mchalybe.github.io/lifemap/) · [84초 시연 영상](https://mchalybe.github.io/lifemap/demo.html) · [질문별 집계와 출처](https://mchalybe.github.io/lifemap/measurements.html)

## 로컬 실행

Python 3.11 이상에서 아래 명령을 실행한 뒤 http://127.0.0.1:8000 을 엽니다. 저장된 집계 데이터로 실행되며 키가 필요하지 않습니다.

```sh
python -m http.server 8000 --directory docs --bind 127.0.0.1
```

## 데이터 갱신

출처: GenRank.com

### 사용한 API

| 요청 | 사용 목적 |
| --- | --- |
| `GET https://www.genrank.com/api/v2/runs?language={lang}` | 한국과 일본의 최신 측정 회차 확인 |
| `GET https://www.genrank.com/api/v2/questions/{slug}/results?language={lang}` | 질문별 AI 응답과 브랜드 언급 집계 |

`lang`은 한국어 `ko` 또는 일본어 `ja`입니다. 질문 식별자는 `sync.py`에서 관리합니다. 응답에 브랜드가 등장한 AI 수는 실제 방문자 수나 만족도와 다릅니다. 역 주변의 매장, 메뉴 가격, 도보 안내는 별도 자료로 비교합니다.

GitHub Pages는 정적 사이트입니다. 예약 갱신 외에 아래 명령으로 로컬에서도 검증할 수 있습니다. 인증 정보를 소스, 웹 파일, 커밋에 넣지 마세요.

sync.py가 GenRank API 응답을 집계해 docs/feed.js에 저장합니다. 브라우저에서 API 키를 사용하지 않습니다. 갱신에는 Node.js 20 이상과 Python 패키지가 필요합니다. Windows 기본 글꼴 맑은 고딕을 사용할 수 없는 환경에서는 FONT_PATH에 한국어 TTF 경로를 지정합니다. SITE_URL은 배포 주소로 설정합니다.

```sh
python -m pip install -r requirements.txt
python -m unittest test_sync test_publish
python sync.py
```

키는 터미널의 숨김 입력 또는 GENRANK_API_KEY 환경 변수로만 제공합니다. 갱신 후 python guard.py로 검사하고 docs 디렉터리만 정적 호스팅에 배포합니다. 지도와 매장 자료의 출처 및 경로 안내 한계는 앱 내 표기를 참고하세요.

## 자동 갱신과 검증

GitHub Actions의 LifeMap refresh가 한국 시간 매일 10시 17분과 22시 17분에 최신 완료 회차를 확인합니다. GitHub 일정 실행은 지연될 수 있습니다. Actions에서 Run workflow를 선택해 수동으로도 확인할 수 있습니다.

- 저장소의 Actions secret 이름은 `GENRANK_API_KEY`입니다. 키는 API 호출 단계에만 전달됩니다.
- 날짜가 바뀐 국가의 질문을 갱신합니다. 측정 주 불일치, 빈 결과, 인증 오류가 나면 마지막 정상 집계본과 실패 안내를 사용합니다. 식당 보충 질문은 별도로 재시도하고 기존 측정 주를 유지합니다.
- 빌드 후 전체 페이지의 메타데이터와 링크, 자바스크립트 문법, 공동 최다 언급과 역 중복 집계, 인증정보 노출 여부를 검사합니다. 통과한 docs만 Pages에 배포합니다.
- 일본 체인별 도보 범위는 역 대표점부터 분당 75m를 가정합니다. AI 언급은 체인 단위이며 개별 매장 평가가 아닙니다. 역 찾기에서 취향을 충족하는 역을 최다 언급 체인과 나머지 후보까지 포함한 경우로 나눠 볼 수 있습니다.
