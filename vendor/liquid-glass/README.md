# Liquid Glass 4.0.3 (MIT · github.com/bilalgursen/liquid-glass · liquidglass.onemorethink.dev)

`glass4.js` = 원본 엔진 + React 19 를 한 파일로 묶은 것 (다리 = entry.tsx). 부르는 곳은 `caveduck/kit.js` `glassBar` 하나 — 드래그 바 · 꾸미기 바가 처음 뜰 때만 받음 (bang · white 같이).
WebGL2 가 없거나 받는 동안엔 caveduck.css 의 반투명 알약 그대로.
다시 묶기: https://liquidglass.onemorethink.dev/r/button-group.json 의 files + entry.tsx 를 src/ 에 → npm i react@19 react-dom@19 esbuild →
`npx esbuild src/entry.tsx --bundle --minify --format=esm --target=es2020,safari15 --define:process.env.NODE_ENV='"production"' --jsx=automatic --outfile=glass4.js` → kit.js 의 `glass4.js?v=` 를 손으로 +1 (vendor 는 ver.py 가 안 봄)
