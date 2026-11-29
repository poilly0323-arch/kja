# kja

GitHub Pages로 서비스하는 진아님의 사이트입니다. `main` 브랜치에 push하면
GitHub Pages가 자동으로 다시 빌드·배포합니다.

- 사이트 주소: https://poilly0323-arch.github.io/kja/
- 시작 페이지: `index.html` (정적 HTML 한 파일, 외부 의존성 없음)

## 파일 구조

```
index.html    시작 페이지
README.md     이 문서
```

## 배포 방식

이 저장소는 **Settings → Pages → Source: Deploy from a branch / main / (root)**
방식으로 배포됩니다. `main` 브랜치 루트에 있는 파일이 그대로 사이트가 됩니다.

1. `index.html`을 고친다
2. `main` 브랜치에 commit / push
3. 1~2분 뒤 사이트 주소에 반영 (Actions 탭의 `pages build and deployment`에서 진행 상황 확인)

## React / Vite 앱으로 확장하기

빌드가 필요한 앱(Vite 등)은 Pages 소스를 **GitHub Actions**로 바꾸고
배포 워크플로(`.github/workflows/deploy.yml`)를 저장소에 추가하면 됩니다.
워크플로 예시는 작업 공간의 `deploy-workflow-for-later.yml` 파일에 있습니다.

- `npm run build` 결과물 디렉터리(`dist`)를 아티팩트로 올리도록 되어 있습니다.
- `vite.config.js`의 `base`는 `/kja/`로 지정해야 합니다(프로젝트 사이트이므로).
