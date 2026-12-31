# 의뢰서 파일 넣는 곳

관리자 페이지(`admin.html`) 3번 「의뢰서 파일」에서 파일을 고르면 이 폴더에 올라가고, 홈페이지의 다운로드 버튼에 자동으로 연결됩니다.

직접 넣을 때는 파일을 이 폴더에 올린 뒤 `js/site-data.js`의 `downloads`에 경로를 적습니다.

```js
"downloads": {
  "appraisal": "downloads/감정평가의뢰서.hwp",
  "desk": "downloads/탁상감정의뢰서.hwp"
},
```
