# 의뢰서 파일 넣는 곳

1. 감정평가의뢰서, 탁상감정의뢰서 파일(hwp, pdf, docx 등)을 이 폴더에 넣습니다.
2. `js/main.js` 맨 위의 `DOWNLOAD_FILES`에 파일 경로를 적습니다.

```js
const DOWNLOAD_FILES = {
  appraisal: 'downloads/감정평가의뢰서.hwp', // 감정평가의뢰서
  desk: 'downloads/탁상감정의뢰서.hwp',      // 탁상감정의뢰서
};
```

경로를 비워 두면 다운로드 버튼을 눌렀을 때 "준비 중" 안내가 나옵니다.
