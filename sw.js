/* 서비스 워커 — 잠긴 파일 풀기 + 코드 파일 바로 열기 (둘 다 white 와 같이 쓰는 공통 엔진) */
importScripts('vault-core.js?v=5', 'sw-open.js?v=1');
try { importScripts('sw-code.js?v=1'); } catch (e) {}
