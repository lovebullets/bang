/* luvlinks viewer */
(function () {
"use strict";
const __sns = (function () {
/* 러브링크 — SNS 아이콘 줄의 브랜드 아이콘 (Simple Icons, CC0 — https://simpleicons.org). 24×24 path 하나씩, c 는 브랜드 색.
   브랜드 이름 · 로고는 각 회사의 상표예요 — 그 계정으로 가는 링크 표시로만 써요 */
const SNS = {
  x: { n: 'X', c: '#000000', p: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z' },
  instagram: { n: '인스타그램', c: '#FF0069', p: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  threads: { n: '스레드', c: '#000000', p: 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z' },
  bluesky: { n: '블루스카이', c: '#0285FF', p: 'M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z' },
  discord: { n: '디스코드', c: '#5865F2', p: 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z' },
  youtube: { n: '유튜브', c: '#FF0000', p: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' },
  tiktok: { n: '틱톡', c: '#000000', p: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  twitch: { n: '트위치', c: '#9146FF', p: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z' },
  pixiv: { n: '픽시브', c: '#0096FA', p: 'M4.935 0A4.924 4.924 0 0 0 0 4.935v14.13A4.924 4.924 0 0 0 4.935 24h14.13A4.924 4.924 0 0 0 24 19.065V4.935A4.924 4.924 0 0 0 19.065 0zm7.81 4.547c2.181 0 4.058.676 5.399 1.847a6.118 6.118 0 0 1 2.116 4.66c.005 1.854-.88 3.476-2.257 4.563-1.375 1.092-3.225 1.697-5.258 1.697-2.314 0-4.46-.842-4.46-.842v2.718c.397.116 1.048.365.635.779H5.79c-.41-.41.19-.65.644-.779V7.666c-1.053.81-1.593 1.51-1.868 2.031.32 1.02-.284.969-.284.969l-1.09-1.73s3.868-4.39 9.553-4.39zm-.19.971c-1.423-.003-3.184.473-4.27 1.244v8.646c.988.487 2.484.832 4.26.832h.01c1.596 0 2.98-.593 3.93-1.533.952-.948 1.486-2.183 1.492-3.683-.005-1.54-.504-2.864-1.42-3.86-.918-.992-2.274-1.645-4.002-1.646Z' },
  spotify: { n: '스포티파이', c: '#1ED760', p: 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z' },
  soundcloud: { n: '사운드클라우드', c: '#FF5500', p: 'M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z' },
  kakaotalk: { n: '카카오톡', c: '#FFCD00', p: 'M22.125 0H1.875C.8394 0 0 .8394 0 1.875v20.25C0 23.1606.8394 24 1.875 24h20.25C23.1606 24 24 23.1606 24 22.125V1.875C24 .8394 23.1606 0 22.125 0zM12 18.75c-.591 0-1.1697-.0413-1.7317-.1209-.5626.3965-3.813 2.6797-4.1198 2.7225 0 0-.1258.0489-.2328-.0141s-.0876-.2282-.0876-.2282c.0322-.2198.8426-3.0183.992-3.5333-2.7452-1.36-4.5701-3.7686-4.5701-6.5135C2.25 6.8168 6.6152 3.375 12 3.375s9.75 3.4418 9.75 7.6875c0 4.2457-4.3652 7.6875-9.75 7.6875zM8.0496 9.8672h-.8777v3.3417c0 .2963-.2523.5372-.5625.5372s-.5625-.2409-.5625-.5372V9.8672h-.8777c-.3044 0-.552-.2471-.552-.5508s.2477-.5508.552-.5508h2.8804c.3044 0 .552.2471.552.5508s-.2477.5508-.552.5508zm10.9879 2.9566a.558.558 0 0 1 .108.4167.5588.5588 0 0 1-.2183.371.5572.5572 0 0 1-.3383.1135.558.558 0 0 1-.4493-.2236l-1.3192-1.7479-.1952.1952v1.2273a.5635.5635 0 0 1-.5627.5628.563.563 0 0 1-.5625-.5625V9.3281c0-.3102.2523-.5625.5625-.5625s.5625.2523.5625.5625v1.209l1.5694-1.5694c.0807-.0807.1916-.1252.312-.1252.1404 0 .2814.0606.3871.1661.0985.0984.1573.2251.1654.3566.0082.1327-.036.2542-.1241.3425l-1.2818 1.2817 1.3845 1.8344zm-8.3502-3.5023c-.095-.2699-.3829-.5475-.7503-.5557-.3663.0083-.6542.2858-.749.5551l-1.3455 3.5415c-.1708.5305-.0217.7272.1333.7988a.8568.8568 0 0 0 .3576.0776c.2346 0 .4139-.0952.4678-.2481l.2787-.7297 1.7152.0001.2785.7292c.0541.1532.2335.2484.4681.2484a.8601.8601 0 0 0 .3576-.0775c.1551-.0713.3041-.2681.1329-.7999l-1.3449-3.5398zm-1.3116 2.4433l.5618-1.5961.5618 1.5961H9.3757zm5.9056 1.3836c0 .2843-.2418.5156-.5391.5156h-1.8047c-.2973 0-.5391-.2314-.5391-.5156V9.3281c0-.3102.2576-.5625.5742-.5625s.5742.2523.5742.5625v3.3047h1.1953c.2974 0 .5392.2314.5392.5156z' },
  github: { n: '깃허브', c: '#181717', p: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12' },
  tumblr: { n: '텀블러', c: '#36465D', p: 'M14.563 24c-5.093 0-7.031-3.756-7.031-6.411V9.747H5.116V6.648c3.63-1.313 4.512-4.596 4.71-6.469C9.84.051 9.941 0 9.999 0h3.517v6.114h4.801v3.633h-4.82v7.47c.016 1.001.375 2.371 2.207 2.371h.09c.631-.02 1.486-.205 1.936-.419l1.156 3.425c-.436.636-2.4 1.374-4.156 1.404h-.178l.011.002z' },
  kofi: { n: 'Ko-fi', c: '#FF6433', p: 'M11.351 2.715c-2.7 0-4.986.025-6.83.26C2.078 3.285 0 5.154 0 8.61c0 3.506.182 6.13 1.585 8.493 1.584 2.701 4.233 4.182 7.662 4.182h.83c4.209 0 6.494-2.234 7.637-4a9.5 9.5 0 0 0 1.091-2.338C21.792 14.688 24 12.22 24 9.208v-.415c0-3.247-2.13-5.507-5.792-5.87-1.558-.156-2.65-.208-6.857-.208m0 1.947c4.208 0 5.09.052 6.571.182 2.624.311 4.13 1.584 4.13 4v.39c0 2.156-1.792 3.844-3.87 3.844h-.935l-.156.649c-.208 1.013-.597 1.818-1.039 2.546-.909 1.428-2.545 3.064-5.922 3.064h-.805c-2.571 0-4.831-.883-6.078-3.195-1.09-2-1.298-4.155-1.298-7.506 0-2.181.857-3.402 3.012-3.714 1.533-.233 3.559-.26 6.39-.26m6.547 2.287c-.416 0-.65.234-.65.546v2.935c0 .311.234.545.65.545 1.324 0 2.051-.754 2.051-2s-.727-2.026-2.052-2.026m-10.39.182c-1.818 0-3.013 1.48-3.013 3.142 0 1.533.858 2.857 1.949 3.897.727.701 1.87 1.429 2.649 1.896a1.47 1.47 0 0 0 1.507 0c.78-.467 1.922-1.195 2.623-1.896 1.117-1.039 1.974-2.364 1.974-3.897 0-1.662-1.247-3.142-3.039-3.142-1.065 0-1.792.545-2.338 1.298-.493-.753-1.246-1.298-2.312-1.298' },
  patreon: { n: '패트리온', c: '#000000', p: 'M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z' },
};
const SNS_KEYS = Object.keys(SNS);
const snsSvg = (k) => (SNS[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SNS[k].p}"/></svg>` : '');

return {get SNS() { return SNS; }, get SNS_KEYS() { return SNS_KEYS; }, get snsSvg() { return snsSvg; }};
})();
const __bgm = (function () {
/* 러브링크 — 배경 음악 플레이어 (러브인포의 BGM 과 같은 모양 · 같은 약속).
   문서의 bgm 칸 하나를 받아 #bgm 을 그리고 소리를 낸다. view.js 가 normalize · rerender 에서 부르고, editor.js 가 자리 끌어 놓기를 켠다.
   bgm: { tracks: [{ url, title, artist }], style, pos, posM, c, bgc, txc, img, gate, loop, shuf, vol } */


const STYLES = ['pill', 'dot', 'bar', 'amp', 'px', 'card', 'mq', 'min', 'ring', 'term', 'dot1', 'note', 'txt', 'bars'];
const SIMPLE = ['dot1', 'note', 'txt', 'bars'];   // 심플 플레이어 — 버튼 하나뿐 · 재생 중엔 포인트색
const CELLS = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];
const MAX_TRACKS = 30;
const STYLE_NAMES = [
  ['pill', '알약 — 판 + 제목 + ▶'], ['dot', '동그라미 — 음표 버튼만'], ['bar', '하단 한 줄 — 맨 아래 얇은 줄'], ['min', '미니멀 — BGM 글자 + 네모 버튼'],
  ['ring', '링 — 진행이 도는 동그라미 버튼'], ['term', '터미널 — $ play 제목'], ['mq', '글자 한 줄 — 흐르는 제목만'], ['px', '픽셀 — 8비트 게임기'],
  ['amp', '레트로 — 디스플레이 + 버튼'], ['card', '앨범 카드 — 커버 이미지 + 제목 (접을 수 있습니다)'],
  ['dot1', '점 하나 — 작은 점 + BGM'], ['note', '음표 — 선 음표 하나'], ['txt', '글자만 — play ▸'], ['bars', '막대 셋 — 작은 이퀄라이저'],
];
const HEX = /^#[0-9a-f]{6}$/i;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function ytId(u) {
  const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/);
  return m ? m[1] : null;
}
const trackOk = (u) => !!ytId(u) || /^https:\/\/[^\s"'<>]+$/i.test(String(u || ''));

/* 자리 — 9칸 이름 또는 직접 놓은 { x, y }(화면 비율 % · 가운데 기준). 모르는 값은 왼쪽 아래 */
function posNorm(p, fb = 'bl') {
  if (p && typeof p === 'object') { const x = +p.x, y = +p.y; return Number.isFinite(x) && Number.isFinite(y) ? { x: +Math.min(100, Math.max(0, x)).toFixed(1), y: +Math.min(100, Math.max(0, y)).toFixed(1) } : fb; }
  return CELLS.includes(p) ? p : fb;
}
/* 문서의 bgm 칸을 완전한 모양으로 — 없는 칸은 기본값, 이상한 값은 버린다 */
function normalize(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  const ts = (Array.isArray(b.tracks) ? b.tracks : []).filter((t) => t && typeof t === 'object' && trackOk(t.url)).slice(0, MAX_TRACKS)
    .map((t) => ({ url: String(t.url).trim(), title: String(t.title ?? '').slice(0, 40), artist: String(t.artist ?? '').slice(0, 40) }));
  const hx = (v) => (typeof v === 'string' && HEX.test(v) ? v : '');
  const vol = typeof b.vol === 'number' && isFinite(b.vol) ? Math.min(100, Math.max(5, Math.round(b.vol))) : 100;
  return {
    tracks: ts, style: STYLES.includes(b.style) ? b.style : 'pill',
    pos: posNorm(b.pos), posM: b.posM == null || b.posM === '' ? '' : posNorm(b.posM, ''),
    c: hx(b.c), bgc: hx(b.bgc), txc: hx(b.txc), img: safeImg(b.img),
    gate: b.gate !== false, loop: b.loop !== false, shuf: b.shuf === true, vol,
  };
}

/* ---------- 재생 ---------- */
const P = { el: null, audio: null, yt: null, ytEnded: false, playing: false, url: '', i: 0, cfg: null, arm: false, seq: 0, ctx: null };
const isPlaying = () => P.playing;
const index = () => P.i;
const gid = (i) => document.getElementById(i);
const pageKey = () => { try { return location.hostname + location.pathname; } catch (e) { return ''; } };
const offKey = () => 'll_bgm_off_' + pageKey();
const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { } }, del: (k) => { try { sessionStorage.removeItem(k); } catch (e) { } } };
const cfg = () => P.cfg || normalize({});
const tracks = () => cfg().tracks;
const isMo = () => innerWidth <= 640;
/* 폰은 따로 정한 자리(posM)가 있으면 그걸, 없으면 PC 의 9칸 자리를 따라가요. PC 가 직접 놓은 자리면 좁은 폰에서 다른 걸 가릴 수 있어 왼쪽 아래 */
function posFor(c, mo = isMo()) {
  if (mo) { if (c.posM) return c.posM; return typeof c.pos === 'string' ? c.pos : 'bl'; }
  return c.pos;
}
function cur() { const ts = tracks(); if (!ts.length) return null; if (P.i >= ts.length || P.i < 0) P.i = 0; return ts[P.i]; }
function ytCmd(func, args) { try { P.yt && P.yt.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) { } }
/* 시작 볼륨 — 아이폰 · 아이패드는 audio.volume 을 무시해서, 직접 올린 mp3(파이어베이스 저장소 · CORS 열림)만 Web Audio 로 낮춰요 */
const vol = () => cfg().vol / 100;
const IOS_VOL = (() => { try { const a = document.createElement('audio'); a.volume = 0.5; return a.volume === 1; } catch (e) { return false; } })();
const wantGain = (url) => IOS_VOL && vol() < 1 && !!(window.AudioContext || window.webkitAudioContext) && /^https:\/\/firebasestorage\.googleapis\.com\//.test(String(url || ''));
function applyVol() {
  const v = vol();
  if (P.audio) { try { P.audio.volume = v; } catch (e) { } if (P.audio._g) P.audio._g.gain.value = v; }
  if (P.yt) ytCmd('setVolume', [Math.round(v * 100)]);
}
function tear() {
  if (P.audio) { try { P.audio.pause(); P.audio.removeAttribute('src'); P.audio.load(); } catch (e) { } P.audio = null; }
  if (P.yt) { P.yt.remove(); P.yt = null; }
  P.playing = false; P.url = ''; P.ytEnded = false;
}
/* 자유 CSS 고리 — 재생 중인 곡 이름 · 부른 사람을 :root 의 --ll-track · --ll-artist 로(멈추면 빈 글자), body 엔 .ll-playing */
const cssQ = (v) => '"' + String(v || '').replace(/[\\"]/g, '\\$&').replace(/[\r\n\f]+/g, ' ') + '"';
function trackVars(title, artist) {
  const r = document.documentElement.style;
  r.setProperty('--ll-track', cssQ(title)); r.setProperty('--ll-artist', cssQ(artist));
  document.body.classList.toggle('ll-playing', !!(title || artist));
}
function paint() {
  const el = P.el; if (!el) return;
  const ts = tracks(), t = cur() || {};
  el.classList.toggle('on', P.playing);
  el.classList.toggle('yt', !!ytId(t.url));
  const title = t.title || '♪', artist = t.artist || '';
  trackVars(P.playing ? t.title || '' : '', P.playing ? artist : '');
  const b = el.querySelector('.bgm-i b'); if (b) b.textContent = title;
  const a = el.querySelector('.bgm-i .bgm-a'); if (a) a.textContent = artist ? (el.dataset.style === 'bar' ? ' · ' : '') + artist : '';
  const tip = el.querySelector('.bgm-tip'); if (tip) tip.textContent = '♪ ' + title;
  const mq = el.querySelector('.bgm-mqt'); if (mq) { const x = '♪ ' + title + (artist ? ' · ' + artist : '') + (ts.length > 1 ? ' · ' + (P.i + 1) + '/' + ts.length : '') + '  '; mq.textContent = x + x; }
  const n = el.querySelector('.bgm-n'); if (n) n.textContent = ts.length > 1 ? (P.i + 1) + '/' + ts.length : '';
  const pg = el.querySelector('.bgm-prog i'); if (pg && (!P.audio || P.audio.src !== t.url)) pg.style.width = '0';
  const sty = el.dataset.style;
  const glyph = P.playing ? (sty === 'bar' ? 'PAUSE' : sty === 'min' ? '■' : '❚❚') : (sty === 'bar' ? 'PLAY' : '▶');
  if (SIMPLE.includes(sty)) {   /* 심플 — 글자 대신 색 · 제목만 */
    el.querySelectorAll('.bgm-btn').forEach((x) => { x.setAttribute('aria-label', (P.playing ? '음악 멈추기' : '음악 재생') + ' · ' + title); x.title = title; });
    const ti = el.querySelector('.bgm-ti'); if (ti) ti.textContent = title;
    const tx = el.querySelector('.bgm-tx'); if (tx) { tx.textContent = ''; if (P.playing) { tx.append('■'); const u = document.createElement('u'); u.textContent = title; tx.append(u); } else tx.textContent = 'play ▸'; }
  } else el.querySelectorAll('.bgm-btn').forEach((x) => { const tgt = sty === 'ring' ? x.querySelector('span') || x : x; tgt.textContent = glyph; x.setAttribute('aria-label', P.playing ? '음악 멈추기' : '음악 재생'); });
  const fb = el.querySelector('.bgm-fold'); if (fb) { const f = el.classList.contains('fold'); fb.textContent = f ? '▴' : '▾'; fb.setAttribute('aria-label', f ? '플레이어 펼치기' : '플레이어 접기'); }
  if (sty === 'ring' && (!P.audio || P.audio.src !== t.url)) el.style.setProperty('--p', '0');
  if (sty === 'dot') { const d = el.querySelector('.bgm-dot'); if (d) d.textContent = '♪'; }
}
function play() {
  const c = cfg(), t = cur();
  if (!t) return;
  const one = c.tracks.length === 1, loopOne = one && c.loop;
  const yid = ytId(t.url);
  if (yid) {
    if (P.audio) { try { P.audio.pause(); } catch (e) { } }
    if (!P.yt) {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube.com/embed/' + yid + '?autoplay=1&playsinline=1&enablejsapi=1' + (loopOne ? '&loop=1&playlist=' + yid : '') + '&origin=' + encodeURIComponent(location.origin);
      f.allow = 'autoplay; encrypted-media';
      f.title = 'BGM';
      f.style.cssText = 'position:fixed;width:1px;height:1px;left:-9px;bottom:0;opacity:0;pointer-events:none;border:0;';
      f.onload = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'bgm', channel: 'widget' }), '*'); } catch (e) { } };
      document.body.appendChild(f);
      P.yt = f;
    } else if (P.url !== t.url) ytCmd('loadVideoById', [yid]);
    else ytCmd('playVideo');
    P.ytEnded = false;
  } else {
    if (P.yt) ytCmd('pauseVideo');
    const wg = wantGain(t.url);
    if (P.audio && !!P.audio._g !== wg) { try { P.audio.pause(); } catch (e) { } P.audio = null; }   // Web Audio 로 묶인 소리는 CORS 없는 주소를 못 내서, 볼륨 방식이 바뀌면 새로
    if (!P.audio) {
      const a = new Audio();
      a.preload = 'auto';
      if (wg) {
        try {
          a.crossOrigin = 'anonymous';
          const AC = window.AudioContext || window.webkitAudioContext;
          P.ctx = P.ctx || new AC();
          const g = P.ctx.createGain();
          P.ctx.createMediaElementSource(a).connect(g);
          g.connect(P.ctx.destination);
          a._g = g;
        } catch (e) { console.log('[LUVLINKS] bgm gain err', e); a.removeAttribute('crossorigin'); a._g = null; }
      }
      a.ontimeupdate = () => { if (!P.el || !a.duration) return; const pct = a.currentTime / a.duration * 100; const b = P.el.querySelector('.bgm-prog i'); if (b) b.style.width = pct + '%'; P.el.style.setProperty('--p', pct.toFixed(1)); };
      a.onended = () => ended();
      P.audio = a;
    }
    const a = P.audio, seq = (P.seq = P.seq + 1);
    a.loop = loopOne;
    applyVol();
    if (a._g && P.ctx && P.ctx.state !== 'running') P.ctx.resume().catch(() => {});
    if (a.src !== t.url) { a.src = t.url; a.load(); }
    a.play().catch(() => { if (P.seq !== seq || P.audio !== a || !a.paused) return; P.playing = false; paint(); });
  }
  P.url = t.url;
  P.playing = true;
  ss.del(offKey());
  paint();
}
/* 첫 터치에 켜기 — 방문자가 화면 어디든 처음 누르는 순간. 플레이어 자체를 누른 건 제외(▶ 가 제 역할을 하도록), 이 페이지에서 끈 적 있으면 안 켜요 */
function tap(e) {
  if (!P.arm || P.playing) { P.arm = false; return; }
  if (e && e.target && e.target.closest && (e.target.closest('#bgm') || e.target.closest('.editor') || e.target.closest('.sheet'))) return;
  P.arm = false;
  if (ss.get(offKey()) === '1') return;
  play();
}
/* 1110: 터치는 click(손가락 뗄 때)에서 — iOS 사파리는 pointerdown 을 오디오 재생 허용 제스처로 안 쳐서 켜진 척만 하고 소리가 안 났음. 마우스는 전처럼 누르는 순간 */
document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') tap(e); }, true);
document.addEventListener('click', tap, true);
function arm() { const c = cfg(); P.arm = !!(c.tracks.length && c.gate && !P.playing && ss.get(offKey()) !== '1'); }
function pause(byUser) {
  if (!P.playing) return;
  if (P.audio) P.audio.pause();
  if (P.yt) ytCmd('pauseVideo');
  P.playing = false;
  if (byUser) ss.set(offKey(), '1');
  paint();
}
function ended() {
  const n = tracks().length;
  if (n > 1) { step(1, true); return; }
  P.playing = false; paint();
}
function step(dir, auto) {
  const c = cfg(), n = c.tracks.length;
  if (!n) return;
  let j;
  if (c.shuf && n > 1) { do { j = Math.floor(Math.random() * n); } while (j === P.i); }
  else {
    j = P.i + dir;
    if (j >= n) {
      if (auto && !c.loop) { if (P.audio) try { P.audio.pause(); } catch (e) { } P.playing = false; P.i = 0; paint(); return; }
      j = 0;
    }
    if (j < 0) j = n - 1;
  }
  P.i = j;
  play();
}
window.addEventListener('message', (e) => {
  if (!P.yt || e.source !== P.yt.contentWindow || !/^https:\/\/(www\.)?youtube(-nocookie)?\.com$/.test(e.origin)) return;
  let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { return; } }
  if (!d || typeof d !== 'object') return;
  if (P.yt._vol !== vol() && (d.event === 'onReady' || d.event === 'initialDelivery' || d.event === 'infoDelivery')) { P.yt._vol = vol(); ytCmd('setVolume', [Math.round(vol() * 100)]); }
  const state = d.event === 'onStateChange' ? d.info : (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number' ? d.info.playerState : null);
  if (state === null) return;
  if (state === 1) P.ytEnded = false;
  if (state === 0 && !P.ytEnded && P.playing) { P.ytEnded = true; ended(); }
});

/* ---------- 자리 ---------- */
/* 직접 놓은 자리 다듬기 — 화면 밖으로 나가면 안쪽으로, 「편집」 단추 줄과 겹치면 그 아래로. 저장값은 그대로, 보이는 자리만 */
function freeClamp(x, y, el) {
  const W = innerWidth, H = innerHeight, r = el.getBoundingClientRect();
  if (!W || !H || !r.width) return { x, y, why: '' };
  const hw = r.width / 2 + 8, hh = r.height / 2 + 8;
  const lo = (v, n) => Math.min(100 - n, Math.max(n, v));
  let nx = lo(x, hw / W * 100), ny = lo(y, hh / H * 100), why = (nx !== x || ny !== y) ? 'edge' : '';
  /* 피할 것은 「편집」 단추처럼 화면에 실제로 보이는 단추만 — 예전엔 단추 줄(.topbar) 전체 폭을 피해서, 위쪽 어디에 놓아도 아래로 밀려났어요 */
  const obs = [...document.querySelectorAll('.topbar > *')].filter((c) => !c.hidden && c.offsetParent !== null).map((c) => c.getBoundingClientRect()).filter((m) => m.width && m.height);
  for (const m of obs) {
    const L = nx / 100 * W - hw, Rr = nx / 100 * W + hw, T = ny / 100 * H - hh, B = ny / 100 * H + hh;
    if (Rr > m.left && L < m.right && B > m.top && T < m.bottom) { ny = lo((m.bottom + hh) / H * 100, hh / H * 100); why = 'menu'; }
  }
  return { x: +nx.toFixed(1), y: +ny.toFixed(1), why };
}
/* 직접 놓은 자리 넣기 — --fx 는 CSS 가 편집 중에 페이지와 같이 비켜 줄 때 써요(index.html body.editing #bgm) */
function putFree(el, x, y) { el.style.left = x + '%'; el.style.top = y + '%'; el.style.setProperty('--fx', x); }
/* PC 편집 중엔 페이지가 편집창 폭의 절반(210px)만큼 왼쪽으로 가 있어서, 플레이어도 그만큼 같이 비켜 보여요 — 끌 때는 그만큼 되돌려 저장 */
const edShift = () => (document.body.classList.contains('editing') && matchMedia('(min-width: 900px)').matches ? 210 : 0);
function freeFit(el) {
  if (!el || el.dataset.cell !== 'free') return;
  const p = freeClamp(parseFloat(el.style.left), parseFloat(el.style.top), el);
  if (p.why) putFree(el, p.x, p.y);
}
/* 끌어 놓기 — 편집기 「끌어서 놓기」가 켜지면(html.ll-bgm-drag) 플레이어를 끌 수 있고, 놓으면 onDrop({ x, y, mo, why }) 로 알려요 */
let onDrop = null;
function setDrag(on, cb) { onDrop = on ? cb || onDrop : null; document.documentElement.classList.toggle('ll-bgm-drag', !!on); }
function dragArm(el) {
  el.onpointerdown = (e) => {
    if (!document.documentElement.classList.contains('ll-bgm-drag') || e.button) return;
    e.preventDefault(); e.stopPropagation();
    const r0 = el.getBoundingClientRect(), ox = e.clientX - (r0.left + r0.width / 2), oy = e.clientY - (r0.top + r0.height / 2);
    let fx = 0, fy = 0, moved = false; const sh = edShift();
    try { el.setPointerCapture(e.pointerId); } catch (err) { }
    el.classList.add('dragging');
    const mv = (ev) => {
      moved = true; fx = (ev.clientX - ox + sh) / innerWidth * 100; fy = (ev.clientY - oy) / innerHeight * 100;
      el.dataset.cell = 'free'; el.dataset.row = 'free'; putFree(el, fx, fy); el.style.right = 'auto'; el.style.bottom = 'auto';
    };
    const up = () => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('dragging');
      if (!moved) return;
      const p = freeClamp(fx, fy, el);
      if (onDrop) onDrop({ x: p.x, y: p.y, mo: isMo(), why: p.why });
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
}

/* ---------- 그리기 — 문서의 bgm 칸을 받아 #bgm 을 만들거나 고쳐요. 같은 곡이 나오는 중이면 소리는 안 끊겨요 ---------- */
function render(c) {
  P.cfg = c = normalize(c);
  const ts = c.tracks;
  if (!ts.length) { tear(); P.i = 0; trackVars('', ''); if (P.el) { P.el.remove(); P.el = null; } document.body.classList.remove('has-bgmbar', 'has-bgm', 'has-bgm-tall', 'has-bgm-card'); reserveTop(); P.arm = false; return; }
  if (P.url) {
    const k = ts.findIndex((t) => t.url === P.url);
    if (k < 0) { tear(); P.i = 0; } else P.i = k;
  }
  if (P.i >= ts.length) P.i = 0;
  if (P.audio) P.audio.loop = ts.length === 1 && c.loop;
  if (!P.el) { P.el = document.createElement('div'); P.el.id = 'bgm'; document.body.appendChild(P.el); }
  const el = P.el;
  const style = c.style;
  el.dataset.style = style;
  const pos = posFor(c), free = typeof pos === 'object';
  el.dataset.cell = style === 'bar' ? '' : free ? 'free' : pos;
  el.dataset.row = style === 'bar' ? 'b' : free ? 'free' : pos[0];
  el.dataset.pos = free ? (pos.x >= 50 ? 'r' : 'l') : (pos[1] === 'r' ? 'r' : 'l');
  if (free && style !== 'bar') { putFree(el, pos.x, pos.y); el.style.right = 'auto'; el.style.bottom = 'auto'; }
  else { el.style.left = ''; el.style.top = ''; el.style.right = ''; el.style.bottom = ''; el.style.removeProperty('--fx'); }
  el.dataset.multi = ts.length > 1 ? '1' : '';
  /* 플레이어 색 — 정한 색만 이 플레이어 안에서 페이지 색 대신 써요 */
  /* 흐린 글자(--mute · --dim)는 글자 색을, 멈춘 아이콘(--ico — 점 · 음표 · play · 막대)은 포인트 색(없으면 글자 색)을 옅게 따라가요 — 안 정하면 페이지 색 그대로 */
  const fade = (v, n) => (v ? `color-mix(in srgb, ${v} ${n}%, transparent)` : '');
  [['--pri', c.c], ['--card', c.bgc], ['--tx', c.txc], ['--mute', fade(c.txc, 55)], ['--dim', fade(c.txc, 72)], ['--ico', fade(c.c || c.txc, 55)]].forEach(([k, v]) => { if (v) el.style.setProperty(k, v); else el.style.removeProperty(k); });
  document.body.classList.toggle('has-bgmbar', style === 'bar');
  document.body.classList.toggle('has-bgm', style !== 'bar');
  const fold = style === 'card' && ss.get('ll_bgm_fold_' + pageKey()) === '1';
  el.classList.toggle('fold', fold);
  document.body.classList.toggle('has-bgm-tall', style === 'amp');
  document.body.classList.toggle('has-bgm-card', style === 'card' && !fold);
  const multi = ts.length > 1;
  const nx = multi ? '<button type="button" class="bgm-nx" aria-label="다음 곡" title="다음 곡">»</button>' : '';
  const pv = multi ? '<button type="button" class="bgm-pv" aria-label="이전 곡" title="이전 곡">«</button>' : '';
  const ib = '<span class="bgm-i"><b></b><span class="bgm-a"></span></span>';
  const btn = '<button type="button" class="bgm-btn"></button>';
  const num = '<span class="bgm-n"></span>';
  const prog = '<span class="bgm-prog"><i></i></span>';
  const eq = '<span class="bgm-eq"><i></i><i></i><i></i><i></i></span>';
  const ctl = '<span class="bgm-ctl">' + pv + btn + nx + '</span>';
  const cov = c.img;
  if (style === 'pill') el.innerHTML = '<span class="bgm-disc"></span>' + ib + nx + btn;
  else if (style === 'dot') el.innerHTML = '<span class="bgm-side">' + (multi || ts[0].title ? '<span class="bgm-tip"></span>' : '') + nx + '</span><button type="button" class="bgm-btn bgm-dot"></button>';
  else if (style === 'amp') el.innerHTML = '<div class="bgm-lcd"><span class="bgm-led"></span>' + eq + ib + '</div><div class="bgm-row">' + ctl + prog + num + '</div>';
  else if (style === 'px') el.innerHTML = '<span class="bgm-px"></span>' + ib + num + ctl;
  else if (style === 'card') el.innerHTML = '<div class="bgm-cov' + (cov ? ' has' : '') + '"' + (cov ? ' style="background-image:url(' + esc('"' + cov + '"') + ')"' : '') + '>♪' + eq + num + '</div><button type="button" class="bgm-fold" aria-label="플레이어 접기"></button>' + ib + prog + ctl;
  else if (style === 'min') el.innerHTML = ib + btn + nx;
  else if (style === 'ring') el.innerHTML = '<span class="bgm-side">' + ib + nx + '</span><button type="button" class="bgm-btn"><span></span></button>';
  else if (style === 'term') el.innerHTML = '<span class="bgm-ps">$ play</span>' + ib + '<i class="bgm-cur"></i>' + num + pv + btn + nx;
  else if (style === 'mq') el.innerHTML = btn + '<span class="bgm-mq"><span class="bgm-mqt"></span></span>' + nx;
  else if (style === 'dot1') el.innerHTML = '<button type="button" class="bgm-btn"><i class="bgm-d1"></i><span class="bgm-lb">BGM</span></button>';
  else if (style === 'note') el.innerHTML = '<button type="button" class="bgm-btn"><i class="bgm-nt"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.2V3.2l7-1.4v8.6"/><circle cx="4.4" cy="12.2" r="1.7"/><circle cx="11.4" cy="10.4" r="1.7"/></svg></i><span class="bgm-ti"></span></button>';
  else if (style === 'txt') el.innerHTML = '<button type="button" class="bgm-btn"><span class="bgm-tx"></span></button>';
  else if (style === 'bars') el.innerHTML = '<button type="button" class="bgm-btn"><span class="bgm-b3"><i></i><i></i><i></i></span></button>';
  else el.innerHTML = eq + ib + num + '<span class="bgm-sp"></span>' + prog + pv + btn + nx;
  el.querySelectorAll('.bgm-btn').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); P.playing ? pause(true) : play(); }; });
  el.querySelectorAll('.bgm-nx').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); step(1); }; });
  el.querySelectorAll('.bgm-pv').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); step(-1); }; });
  if (style === 'dot') { const tip = el.querySelector('.bgm-tip'); if (tip) tip.onclick = () => el.querySelector('.bgm-btn').click(); }
  if (style === 'mq') el.querySelector('.bgm-mq').onclick = () => el.querySelector('.bgm-btn').click();
  if (style === 'term') el.querySelector('.bgm-i').onclick = () => el.querySelector('.bgm-btn').click();
  if (style === 'card') {
    el.querySelector('.bgm-fold').onclick = (e) => {
      e.stopPropagation();
      const f = !el.classList.contains('fold');
      el.classList.toggle('fold', f);
      document.body.classList.toggle('has-bgm-card', !f);
      f ? ss.set('ll_bgm_fold_' + pageKey(), '1') : ss.del('ll_bgm_fold_' + pageKey());
      requestAnimationFrame(reserveTop);
      paint();
    };
  }
  paint();
  arm();
  if (free && style !== 'bar') requestAnimationFrame(() => freeFit(el));
  requestAnimationFrame(reserveTop);
  dragArm(el);
}
/* 폰 ↔ PC 폭이 바뀌면(회전 · 창 크기) 자리를 다시 — 폰 자리와 PC 자리가 따로라서 */
try { matchMedia('(max-width: 640px)').addEventListener('change', () => { if (P.el && P.cfg) render(P.cfg); }); } catch (e) { }
let rsT = 0;
/* 위쪽 9칸(왼쪽 위 · 위 가운데 · 오른쪽 위)이면 플레이어 높이만큼 페이지를 내려요 — 프로필 카드 · 「편집」 단추를 덮지 않게 (직접 놓은 자리는 그대로) */
function reserveTop() {
  const el = P.el, b = document.body, on = !!(el && el.dataset.row === 't' && el.dataset.style !== 'bar');
  b.classList.toggle('bgm-top', on);
  if (on) b.style.setProperty('--bgm-top', Math.ceil(el.getBoundingClientRect().bottom + 10) + 'px'); else b.style.removeProperty('--bgm-top');
}
window.addEventListener('resize', () => { requestAnimationFrame(reserveTop); if (!P.el || P.el.dataset.cell !== 'free') return; clearTimeout(rsT); rsT = setTimeout(() => { if (P.el && P.cfg) render(P.cfg); }, 200); });

return {get STYLES() { return STYLES; }, get SIMPLE() { return SIMPLE; }, get CELLS() { return CELLS; }, get MAX_TRACKS() { return MAX_TRACKS; }, get STYLE_NAMES() { return STYLE_NAMES; }, get ytId() { return ytId; }, get trackOk() { return trackOk; }, get posNorm() { return posNorm; }, get normalize() { return normalize; }, get isPlaying() { return isPlaying; }, get index() { return index; }, get posFor() { return posFor; }, get applyVol() { return applyVol; }, get play() { return play; }, get pause() { return pause; }, get step() { return step; }, get freeClamp() { return freeClamp; }, get onDrop() { return onDrop; }, get setDrag() { return setDrag; }, get render() { return render; }, get reserveTop() { return reserveTop; }};
})();
const B = __bgm;
const { SNS, snsSvg } = __sns;
/* 러브링크 — 화면 그리기 모듈. Firebase 를 모르고, 문서(state) 하나를 받아 그린다.
   app.js(공개 페이지) · editor.js(편집기) · tests(하네스)가 같이 쓴다. 배경 음악 플레이어는 bgm.js. */





/* ===== 기본값 — 새 페이지가 이 모양으로 시작한다 ===== */
const DEFAULTS = {
  v: 1,
  layout: 'coverflow',     // 'coverflow' (가로 카드) | 'stack' (세로 리스트) | 'page' (한 페이지 — 링크 블록마다 카드 한 장)
  skin: 'glass',           // 'glass' | 'notepad' | 'win98' | 'terminal' | 'pager' | 'cyber'
  tone: 'auto',            // 'auto' (기기 설정 따름) | 'light' | 'dark'
  profileStyle: 'glass',   // 'glass' | 'insta' | 'window' | 'idcard' | 'pass' | 'cyber' | 'mini' | 'bare' | 'photo' | 'type'
  profileSize: 'sm',       // 'sm' | 'md' | 'lg'
  show: { profile: true, controls: true, dots: true, now: true, footer: true },
  controls: { navStyle: 'round', navSize: 'md', navIcon: 'chevron_left', dotStyle: 'dot', tap: '', intro: '', vswipe: '', cursor: '', cursorC: '', cursorImg: '', cursorHot: 'c', trail: '', side: '', sideV: '', lbs: '', vblk: '', lbxAv: '', lfx: '', tilt: '', clock: '', dn: '', dnA: '07:00', dnB: '19:00', dnTone: '1' },   // cursor 커서 모양(CURSORS · img 는 내 사진) · cursorC 커서 색 · cursorHot 내 사진의 가리키는 점(c 가운데 · tl 왼쪽 위) · trail 커서 꾸밈(TRAILS)   // tap 누르면 반짝(heart · star · spark) · intro 링크 등장(rise · unfold) · side 한 페이지의 넓은 화면 양옆 배치('' 끔 · l 프로필 왼쪽 · r 오른쪽)
  colors: { bg: '', win: '', bar: '', fg: '', ink: '', line: '', bgImage: '', bgImageM: '', bgImageN: '', bgImageMN: '', bgDim: 0, bgBlur: 0, bgPat: '', cr: -1, cs: -1 },   // bgPat 배경 무늬 · cr 카드 모서리(px, -1 = 스킨 기본) · cs 그림자 세기(0~100, -1 = 스킨 기본)   // 비우면 스킨 기본색. 바탕 / 카드 본체 / 포인트(네온 · 타이틀바) / 글자 / 기기 글자(종이 · 터미널 · LCD) / 선. 칸은 COLOR_SLOTS. bgImage 는 배경 사진(Storage 주소) · bgDim 어둡게 % · bgBlur 흐리게 px
  profile: {
    name: '', handle: '', bio: '', role: '', tags: '',
    avatar: '', avatarIcon: 'sentiment_satisfied',
    avatarZoom: 1, avatarX: 50, avatarY: 50,   // 사진 맞추기 — 확대(1~3) · 가로 · 세로 위치(0~100%)
    title: '', favicon: '',   // 브라우저 탭 제목(비우면 이름 — luvlinks) · 탭 아이콘(Storage 주소)
    cover: '', coverY: 50, coverFade: 0,    // 글래스 카드 헤더 사진(Storage 주소) · 세로 위치(0~100%) · 아래로 번지는 정도(0 = 없음 ~ 100)
    footer: '',
    bub: '', bubSt: 'note',
    pin: '', secs: [], fold: '',   // 카드에 더 적기 — 고정 글(한 줄) · 자유 칸 [{ h 소제목, t 글 }] 6개까지 · fold '' 접어 두기(「⌄」로 펼침) · 'off' 늘 펼침 · 'flip' 뒤집기(카드 뒷면에 · 「↻」). 정보 칸은 fields(「항목: 값」 줄) 를 같이 써요
    sns: [], snsSt: 'glass',   // SNS 아이콘 줄(페이지 맨 아래) — [{ k: 서비스(sns.js), u: 주소 }] 12개까지 · 모양 glass | brand | line | pill   // 프로필 말풍선 — 한 마디(40자까지, 비우면 없음) · 모양 note 노트 | pop 말풍선 | pill 상태 한 줄 | cloud 레트로
    stats: [{ v: '', l: '' }, { v: '', l: '' }, { v: '', l: '' }],
    fields: '', idNo: 'ID - 001', brand: '', logo: '', logoIcon: 'school',
    color: '#1e2a4a',
    pc: { winBar: '', winBody: '', idBand: '#1e2a4a', idPaper: '#f1efe9', passPaper: '#141414', passTag: '#1c1c1c', passInk: '', passPhoto: '', cyNeon: '', cyInk: '', nameC: '', subC: '', xtraC: '', avRing: '', avShape: '', avRingC: '' },   // nameC · subC 이름 · 소제목 글자색(모든 카드, 비우면 카드 제 색) · xtraC 카드에 더 적은 칸(고정 글 · 정보 칸 · 자유 칸 · 뒷면) 글자색 · passInk 출입증 글자색 · passPhoto '' = 컬러 사진, 'mono' = 흑백 · cyNeon/cyInk 사이버 카드 네온 · 글자(스킨 색과 따로)
    glow: ['#ffe6d8', '#e6dcf8', '#dcecfa'],
  },
  links: [],               // 링크 하나: title · desc · url · icon · tint · image · iz/ix/iy(이미지 확대 · 위치) · first(방문자가 들어올 때 가운데 카드로 고정 — 하나만) · bs(여기서 새 블록 — 한 페이지 모양) · bt(블록 이름 — 블록 첫 링크에)
  bgm: { tracks: [], style: 'pill', pos: 'bl', posM: '', c: '', bgc: '', txc: '', img: '', gate: true, loop: true, shuf: false, vol: 100 },   // 배경 음악 — bgm.js 가 그려요. tracks 비면 플레이어 없음
  font: { body: '', title: '' },   // 글꼴 — FONTS 의 이름. 비우면 스킨 기본. body 는 페이지 전체, title 은 이름 · 카드 제목만
  stats: '',               // 방문 · 링크 클릭 수 — '' 세기(기본) · 'off' 안 세기 (꾸밈 보관함 · 템플릿엔 안 들어가요)
  css: '',                 // 자유 CSS — 주인이 적은 그대로 저장, 그릴 때 거름망을 거친다
  gate: { mode: '', enc: '', look: {} },   // 공개 범위: '' 모두 · 'login' 로그인한 사람만(규칙이 막음) · 'pw' 비밀번호(프로필 · 링크를 암호화해 enc 에만) · 'hide' 나만 보기(내용은 주인 문서에만 · 남에겐 없는 주소)
};
/* Firestore 문서에 들어가는 칸 — 규칙의 hasOnly 와 같아야 한다 */
const DOC_KEYS = ['v', 'ownerUid', 'ts', 'layout', 'skin', 'tone', 'profileStyle', 'profileSize', 'show', 'controls', 'colors', 'profile', 'links', 'bgm', 'font', 'css', 'gate', 'stats'];
/* 고를 수 있는 글꼴 — 구글 폰트(g) 또는 jsDelivr(Pretendard). 고른 것만 받아와요 */
const FONTS = {
  pretendard: { n: 'Pretendard', d: '깔끔한 고딕', f: '"Pretendard", sans-serif' },
  plex: { n: 'IBM Plex Sans KR', d: '모던 고딕', f: '"IBM Plex Sans KR", sans-serif', g: 'IBM+Plex+Sans+KR:wght@400;500;600;700' },
  notosans: { n: 'Noto Sans KR', d: '본고딕', f: '"Noto Sans KR", sans-serif', g: 'Noto+Sans+KR:wght@400;500;700' },
  gothica1: { n: 'Gothic A1', d: '단단한 고딕', f: '"Gothic A1", sans-serif', g: 'Gothic+A1:wght@400;500;700' },
  nanumgothic: { n: '나눔고딕', d: '', f: '"Nanum Gothic", sans-serif', g: 'Nanum+Gothic:wght@400;700;800' },
  gowundodum: { n: '고운돋움', d: '둥근 고딕', f: '"Gowun Dodum", sans-serif', g: 'Gowun+Dodum' },
  sunflower: { n: '해바라기', d: '가는 고딕', f: '"Sunflower", sans-serif', g: 'Sunflower:wght@300;500;700' },
  notoserif: { n: 'Noto Serif KR', d: '본명조', f: '"Noto Serif KR", serif', g: 'Noto+Serif+KR:wght@400;500;700' },
  nanummj: { n: '나눔명조', d: '', f: '"Nanum Myeongjo", serif', g: 'Nanum+Myeongjo:wght@400;700;800' },
  gowunbatang: { n: '고운바탕', d: '부드러운 명조', f: '"Gowun Batang", serif', g: 'Gowun+Batang:wght@400;700' },
  hahmlet: { n: '함렛', d: '현대 명조', f: '"Hahmlet", serif', g: 'Hahmlet:wght@400;600;700' },
  songmyung: { n: '송명', d: '옛 활자', f: '"Song Myung", serif', g: 'Song+Myung' },
  dohyeon: { n: '도현', d: '굵은 제목', f: '"Do Hyeon", sans-serif', g: 'Do+Hyeon' },
  jua: { n: '주아', d: '동글동글', f: '"Jua", sans-serif', g: 'Jua' },
  blackhan: { n: '검은고딕', d: '아주 굵게', f: '"Black Han Sans", sans-serif', g: 'Black+Han+Sans' },
  gaegu: { n: '개구', d: '손글씨', f: '"Gaegu", cursive', g: 'Gaegu:wght@400;700' },
  nanumpen: { n: '나눔펜', d: '펜 손글씨', f: '"Nanum Pen Script", cursive', g: 'Nanum+Pen+Script' },
  himelody: { n: '하이멜로디', d: '귀여운 손글씨', f: '"Hi Melody", cursive', g: 'Hi+Melody' },
  orbit: { n: '오르빗', d: '둥근 모노', f: '"Orbit", sans-serif', g: 'Orbit' },
  coding: { n: '나눔고딕코딩', d: '모노', f: '"Nanum Gothic Coding", monospace', g: 'Nanum+Gothic+Coding:wght@400;700' },
  spacemono: { n: 'Space Mono', d: '영문 모노', f: '"Space Mono", monospace', g: 'Space+Mono:wght@400;700' },
  orbitron: { n: 'Orbitron', d: '영문 SF', f: '"Orbitron", sans-serif', g: 'Orbitron:wght@500;700' },
  vt323: { n: 'VT323', d: '비디오 화면', f: '"VT323", monospace', g: 'VT323' },
};
function fontUrl(k, text) { const f = FONTS[k]; if (!f) return ''; if (!f.g) return 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css'; return 'https://fonts.googleapis.com/css2?family=' + f.g + '&display=swap' + (text ? '&text=' + encodeURIComponent(text) : ''); }
const fontLinks = new Set();
/* 자유 CSS 에 적힌 글꼴 — 목록(FONTS)에 있는 이름을 CSS 에 쓰면 그 글꼴도 받아와요. 주소는 목록이 정한 곳(Google Fonts · Pretendard)뿐이라 아무 주소나 부르진 않아요 */
function cssFonts(css) {
  css = String(css || ''); if (!css) return [];
  return Object.keys(FONTS).filter((k) => {
    const name = (FONTS[k].f.match(/"([^"]+)"/) || [])[1]; if (!name) return false;
    return new RegExp('(^|[\\s,:"\'])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*($|[,;"\'!}])', 'i').test(css);   // 이름 뒤엔 끝 · 쉼표 · 따옴표만 — 「Nanum Gothic Coding」 안의 「Nanum Gothic」은 아니에요
  });
}
/* 글꼴 받아오기 — 같은 주소는 한 번만. text 를 주면 그 글자만(편집기 미리보기) */
function loadFont(k, text) { const u = fontUrl(k, text); if (!u || fontLinks.has(u)) return; fontLinks.add(u); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; document.head.appendChild(l); }
const MAX_LINKS = 20;
const BUB_STYLES = ['note', 'pop', 'pill', 'cloud'];   // 프로필 말풍선 모양 — 노트 · 말풍선 · 상태 한 줄 · 레트로
const SNS_STYLES = ['glass', 'brand', 'line', 'pill'];
/* 기능 스위치 — struct: 양옆 배치 · 카드에 더 적기. 끄면 편집기에도 안 보이고 페이지에도 안 그려요(저장된 값은 그대로 둠).
   다음에 다듬는 동안 숨길 기능이 생기면 여기에 false 로 두고 같은 식으로 막아요 */
const FLAGS = { struct: true };
const VBLK = ['', 'tab', 'line', 'step'];   // v121: 세로 목록에서 블록 — 탭 · 구분 줄 · 넘김 줄 ('' 은 안 나눔)
const LBS = ['', 'sep', 'pill', 'line', 'bare', 'rule', 'pop', 'tile', 'receipt', 'badge', 'board'];   // v112: 영수증 · 사원증 · 탑승권 —   // 한 페이지 링크 버튼 모양 — 묶음 · 따로 카드 · 알약 · 테두리만 · 글자만 · 글자만+사이 줄 · 톡 튀는 버튼 · 타일 두 칸
const LFX = ['', 'ripple', 'curtain', 'zoom', 'blur'];   // 링크 누를 때 — 없음 · 물결 · 커튼 · 카드 확대 · 흐림 (openFx)
const TILT = ['', 'light', 'holo'];
const DN_MODES = ['', 'sun', 'fix'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;   // 프로필 카드 기울기 — 끔 · 빛만 · 무지개 홀로 (tiltCard)
const PIN_MAX = 80, SECS_MAX = 6, SEC_H_MAX = 24, SEC_T_MAX = 500, INFO_MAX = 8;   // 카드에 더 적기 — 고정 글 글자 수 · 자유 칸 수 · 소제목 · 글 · 정보 칸 줄 수   // SNS 아이콘 줄 모양 — 유리 동그라미 · 브랜드 색 · 아이콘만 · 알약 + 이름
const PSTYLES = ['glass', 'insta', 'window', 'idcard', 'pass', 'cyber', 'mini', 'bare', 'photo', 'type'];
const MAX_TRACKS = 30;
/* 방문자가 들어왔을 때 가운데 카드 — 주인이 고정한 링크(first)가 있으면 그것, 없으면 순서 한가운데 */
function startIndex(links) { const n = (links || []).length; if (!n) return 0; const k = links.findIndex((l) => l && l.first); return k >= 0 ? k : Math.min(Math.floor(n / 2), n - 1); }

const GLOW_PRESETS = [
  ['#ffe6d8', '#e6dcf8', '#dcecfa'],
  ['#dcecfa', '#e1f4ea', '#fff5dc'],
  ['#fbe0ea', '#eee4fc', '#e3efff'],
  ['#e4f5ec', '#dcecfa', '#f8ebde'],
  ['#fff0e3', '#ffe4ea', '#f0e9ff'],
  ['#eef0f4', '#e6eaf0', '#f4f5f8'],
];
const PRESETS = [
  { label: '글래스 · 가로',      skin: 'glass',    tone: 'light', layout: 'coverflow' },
  { label: '글래스 · 세로',      skin: 'glass',    tone: 'light', layout: 'stack' },
  { label: '글래스 다크 · 가로', skin: 'glass',    tone: 'dark',  layout: 'coverflow' },
  { label: '글래스 다크 · 세로', skin: 'glass',    tone: 'dark',  layout: 'stack' },
  { label: '메모장 · 가로',      skin: 'notepad',  tone: 'light', layout: 'coverflow' },
  { label: '메모장 · 세로',      skin: 'notepad',  tone: 'light', layout: 'stack' },
  { label: 'Win98 · 가로',       skin: 'win98',    tone: 'light', layout: 'coverflow' },
  { label: 'Win98 · 세로',       skin: 'win98',    tone: 'light', layout: 'stack' },
  { label: '터미널 · 가로',      skin: 'terminal', tone: 'light', layout: 'coverflow' },
  { label: '터미널 · 세로',      skin: 'terminal', tone: 'light', layout: 'stack' },
  { label: '삐삐',               skin: 'pager',    tone: 'light', layout: 'coverflow' },
  { label: '사이버 · 가로',      skin: 'cyber',    tone: 'dark',  layout: 'coverflow' },
  { label: '사이버 · 세로',      skin: 'cyber',    tone: 'dark',  layout: 'stack' },
  { label: '글래스 · 한 페이지', skin: 'glass',    tone: 'light', layout: 'page' },
  { label: '글래스 다크 · 한 페이지', skin: 'glass', tone: 'dark', layout: 'page' },
];
const LOOK = { spacing: 0.62, angle: 26, depth: 90, scaleStep: 0.08, fadeStep: 0.28, visible: 2 };
const STACK = { gap: 58, angle: 26, depth: 70, scaleStep: 0.06, fadeStep: 0.26, visible: 2 };   // 세로: 가운데 축에 활성, 위아래로 기울며 물러나는 바퀴 — 끝은 뒤로 돌아 반대편에서 나와요
const SKIN = {
  glass:    { rowH: 50, gap: 58, extra: 0 },
  notepad:  { rowH: 28, gap: 38, extra: 60 },
  win98:    { rowH: 24, gap: 34, extra: 74 },
  terminal: { rowH: 22, gap: 32, extra: 58 },
  pager:    { rowH: 58, gap: 66, extra: 16 },
  cyber:    { rowH: 36, gap: 44, extra: 0 },
};
const SKINS = ['glass', 'notepad', 'win98', 'terminal', 'pager', 'cyber'];
/* 스킨마다 고를 수 있는 색 — 편집기 「꾸미기」 색 칸과 applyAppearance 가 같은 목록을 써요. (바탕색 bg 는 배경 칸에 따로)
   k: colors 의 칸 이름 · t: 칸 이름(표시) · d: 설명 · vars: 그 색을 넣을 CSS 변수. 네온 빛 · 흐린 선처럼 파생되는 색은 CSS 가 color-mix 로 만들어요 */
const COLOR_SLOTS = {
  glass: [
    { k: 'win', t: '카드 유리', d: '카드 본체', vars: ['--glass-strong', '--glass'] },
    { k: 'bar', t: '버튼 · 포인트', d: '열기 단추 · 강조', vars: ['--accent'] },
    { k: 'fg', t: '글자', d: '제목 · 본문', vars: ['--fg'] },
    { k: 'line', t: '테두리 선', d: '카드 가장자리', vars: ['--line'] },
  ],
  notepad: [
    { k: 'win', t: '종이', d: '메모장 본문 바탕', vars: ['--np-paper'] },
    { k: 'bar', t: '타이틀바', d: '창 헤더 · 단추', vars: ['--np-bar', '--accent'] },
    { k: 'ink', t: '종이 글자', d: '메모장 안 글씨', vars: ['--np-ink'] },
    { k: 'fg', t: '바깥 글자', d: '카드 밖 제목 · 본문', vars: ['--fg'] },
    { k: 'line', t: '창 테두리', d: '메모장 틀 · 선', vars: ['--np-frame', '--line'] },
  ],
  win98: [
    { k: 'win', t: '창', d: '창 바탕(회색)', vars: ['--w98-face', '--glass', '--glass-strong', '--surface'] },
    { k: 'bar', t: '타이틀바', d: '창 헤더(파랑) · 단추', vars: ['--w98-title', '--accent'] },
    { k: 'fg', t: '글자', d: '창 안팎 글씨', vars: ['--fg'] },
    { k: 'line', t: '테두리 선', d: '창 가장자리 선', vars: ['--line', '--hairline'] },
  ],
  terminal: [
    { k: 'win', t: '창', d: '터미널 바탕', vars: ['--tm-win'] },
    { k: 'bar', t: '타이틀바', d: '창 헤더 · 단추', vars: ['--tm-bar', '--accent'] },
    { k: 'ink', t: '터미널 글자', d: '초록 글씨 · 커서', vars: ['--tm-green'] },
    { k: 'fg', t: '바깥 글자', d: '카드 밖 제목 · 본문', vars: ['--fg'] },
    { k: 'line', t: '테두리 선', d: '카드 가장자리', vars: ['--line'] },
  ],
  pager: [
    { k: 'win', t: 'LCD', d: '화면 바탕(연두)', vars: ['--pg-lcd'] },
    { k: 'bar', t: '기기 몸체', d: '삐삐 몸체 · 단추', vars: ['--pg-shell', '--accent'] },
    { k: 'ink', t: 'LCD 글자', d: '화면 안 글씨', vars: ['--pg-ink'] },
    { k: 'fg', t: '바깥 글자', d: '카드 밖 제목 · 본문', vars: ['--fg'] },
    { k: 'line', t: '테두리 선', d: '카드 가장자리', vars: ['--line'] },
  ],
  cyber: [
    { k: 'bar', t: '네온', d: '빛 · 선 · 괄호 · 단추 (흐린 빛은 따라옵니다)', vars: ['--cy', '--accent'] },
    { k: 'win', t: '패널', d: 'HUD 카드 바탕', vars: ['--glass', '--glass-strong'] },
    { k: 'fg', t: '글자', d: '제목 · 본문', vars: ['--fg'] },
  ],
};
const COLOR_KEYS = ['bg', 'win', 'bar', 'fg', 'ink', 'line'];
const PATTERNS = ['', 'dot', 'check', 'line', 'grid', 'grad'];   // 배경 무늬 — 사진이 없을 때 바탕에
const TAPS = ['', 'heart', 'star', 'spark'];   // 누르면 반짝
const CURSORS = ['', 'arrow', 'star', 'heart', 'spark', 'moon', 'drop', 'flower', 'paw', 'img'];   // 커서 모양 — img 는 내가 올린 사진
const TRAILS = ['', 'spark', 'dust', 'heart', 'bubble', 'petal', 'snow'];   // 커서 꾸밈 — 마우스를 따라 흩날려요
/* 커서 그림 — 32×32 SVG 를 data: 주소로. 흰 테두리를 둘러 어떤 배경에서도 보여요. pt(링크 위)는 조금 커지고 진해져요 */
const CUR_PATH = {
  arrow: 'M7 4 L7 25 L12.5 20 L16.5 28 L20 26.4 L16 18.6 L23 18 Z',
  star: 'M16 3.5 L19.6 12.2 L29 13 L21.9 19.2 L24 28.4 L16 23.6 L8 28.4 L10.1 19.2 L3 13 L12.4 12.2 Z',
  heart: 'M16 28 C9 22.5 3.5 18 3.5 11.8 C3.5 7.6 6.7 4.5 10.5 4.5 C12.9 4.5 15 5.8 16 7.8 C17 5.8 19.1 4.5 21.5 4.5 C25.3 4.5 28.5 7.6 28.5 11.8 C28.5 18 23 22.5 16 28 Z',
  spark: 'M16 2.5 C17 10 19 13 29.5 16 C19 19 17 22 16 29.5 C15 22 13 19 2.5 16 C13 13 15 10 16 2.5 Z',
  moon: 'M20.5 3.5 C13 4.5 7.5 10 7.5 17.5 C7.5 24 12.5 29 19 29 C23 29 26.5 27 28.5 24 C27 24.6 25.4 25 23.8 25 C17.3 25 12 19.7 12 13.2 C12 9.3 13.9 5.8 16.9 3.6 C18 3.4 19.3 3.4 20.5 3.5 Z',
  drop: 'M16 3 C16 3 6 14.5 6 20.5 C6 26 10.5 30 16 30 C21.5 30 26 26 26 20.5 C26 14.5 16 3 16 3 Z',
  flower: 'M16 10.5 C16 4 22 2.5 23 7 C28.5 6 30.5 12 24.8 14 C30.5 16 28.5 22 23 21 C22 26 16 24.5 16 18.5 C16 24.5 10 26 9 21 C3.5 22 1.5 16 7.2 14 C1.5 12 3.5 6 9 7 C10 2.5 16 4 16 10.5 Z',
  paw: 'M16 30 C11 30 7.5 26.5 8 22.5 C8.4 19.5 11.5 17 16 17 C20.5 17 23.6 19.5 24 22.5 C24.5 26.5 21 30 16 30 Z M8 10.5 A3.2 4 0 1 0 8.1 10.5 Z M24 10.5 A3.2 4 0 1 0 24.1 10.5 Z M12.3 5.5 A3 3.8 0 1 0 12.4 5.5 Z M19.7 5.5 A3 3.8 0 1 0 19.8 5.5 Z',
};
const CUR_HOT = { arrow: [7, 4] };   // 화살만 끝을 가리켜요 — 나머지는 가운데
const CUR_COL = { arrow: '#9ec5f0', star: '#ffd166', heart: '#ff8fb1', spark: '#c9b6ff', moon: '#ffe9a8', drop: '#8fd3ff', flower: '#ffb6d9', paw: '#f0c8a0' };
function cursorSvg(kind, color, pt) {
  const d = CUR_PATH[kind]; if (!d) return '';
  const c = HEX.test(color || '') ? color : (CUR_COL[kind] || '#ffd166');
  const sc = pt ? 1.18 : 1, tf = pt ? `transform="translate(${(16 - 16 * sc).toFixed(2)} ${(16 - 16 * sc).toFixed(2)}) scale(${sc})"` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g ${tf}><path d="${d}" fill="${c}" stroke="#fff" stroke-width="${pt ? 2.2 : 1.8}" stroke-linejoin="round" paint-order="stroke"/>${pt ? '' : `<path d="${d}" fill="rgba(0,0,0,.18)" transform="translate(0 1.2)" style="mix-blend-mode:multiply" opacity=".6"/>`}</g></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%22/g, "'");
}
const cursorHot = (kind) => CUR_HOT[kind] || [16, 16];

const MIRROR = { chevron_left: 'chevron_right', arrow_back: 'arrow_forward', arrow_back_ios_new: 'arrow_forward_ios', keyboard_double_arrow_left: 'keyboard_double_arrow_right', west: 'east' };

/* Material Symbols 중 자주 쓰는 것들 — 편집기의 아이콘 고르기 창에서 쓴다 (전체 목록은 fonts.google.com/icons) */
const ICONS = {
  '기본': ['home','favorite','star','bookmark','link','share','public','language','info','help','settings','search','verified','check_circle','new_releases','add_circle','bolt','auto_awesome','stars','flare','diamond','token','interests','extension','rocket_launch','lightbulb','flag','push_pin','label','sell','visibility','lock','key','shield','fingerprint'],
  '소통': ['mail','outgoing_mail','mark_email_unread','inbox','contact_mail','send','chat','chat_bubble','forum','question_answer','question_mark','quiz','comment','reviews','thumb_up','campaign','notifications','rss_feed','alternate_email','tag','call','videocam','group','person','person_add','face','waving_hand','handshake','volunteer_activism'],
  '글쓰기': ['edit','edit_note','draw','ink_pen','stylus','brush','palette','auto_stories','menu_book','book','book_2','library_books','article','description','notes','sticky_note_2','history_edu','format_quote','text_fields','translate','spellcheck','newspaper','feed','subject','list','checklist','task_alt','inventory_2','archive','folder','folder_open','attach_file','draft'],
  '미디어': ['music_note','headphones','album','queue_music','library_music','playlist_play','mic','radio','podcasts','graphic_eq','equalizer','play_circle','pause_circle','movie','theaters','live_tv','slideshow','photo_camera','camera','image','photo_library','collections','animation','video_library','smart_display','piano','guitar'],
  '감정': ['sentiment_satisfied','sentiment_very_satisfied','sentiment_neutral','sentiment_dissatisfied','sentiment_very_dissatisfied','mood','mood_bad','favorite','heart_broken','heart_plus','sentiment_excited','sentiment_calm','sentiment_content','sentiment_sad','sentiment_frustrated','sentiment_worried','sentiment_stressed','emoji_emotions','celebration','cake','party_mode','self_improvement','spa','nightlight','bedtime','sunny','hotel'],
  '자연': ['wb_sunny','light_mode','dark_mode','clear_night','cloud','partly_cloudy_day','rainy','thunderstorm','ac_unit','water_drop','waves','air','eco','park','forest','grass','local_florist','yard','nature','landscape','terrain','pets','cruelty_free','bug_report','emoji_nature','raven','owl','flutter','beach_access','sailing','kayaking','hiking','mountain_flag','volcano','sunny_snowing','foggy','tornado'],
  '먹거리': ['local_cafe','coffee','emoji_food_beverage','restaurant','restaurant_menu','bakery_dining','icecream','cake','cookie','lunch_dining','ramen_dining','local_pizza','local_bar','wine_bar','liquor','nutrition','egg','fastfood','kebab_dining','set_meal','tapas','soup_kitchen'],
  '장소': ['location_on','map','explore','near_me','flight','train','directions_car','directions_bike','directions_walk','directions_boat','luggage','hotel','apartment','house','cottage','castle','church','temple_buddhist','storefront','store','local_mall','museum','theater_comedy','stadium','school','library_add','local_library','domain','location_city','festival'],
  '쇼핑': ['shopping_bag','shopping_cart','storefront','sell','local_mall','redeem','card_giftcard','payments','savings','receipt_long','qr_code','qr_code_2','loyalty','credit_card','account_balance_wallet','local_offer','discount','shopping_basket','inventory','package_2','local_shipping','currency_exchange','toll'],
  '취미': ['sports_esports','stadia_controller','videogame_asset','casino','toys','joystick','smart_toy','sports_soccer','sports_basketball','sports_tennis','sports_baseball','fitness_center','pool','skateboarding','surfing','snowboarding','downhill_skiing','golf_course','sports_motorsports','rowing','emoji_events','military_tech','workspace_premium','trophy','extension','puzzle','cards','playing_cards','deck','science','biotech','psychology','telescope','rocket'],
  '시간': ['schedule','event','calendar_month','calendar_today','event_available','timer','hourglass_top','hourglass_bottom','alarm','history','update','today','date_range','pending_actions','timelapse','avg_time','nest_clock_farsight_analog'],
  '기기': ['code','terminal','data_object','smartphone','laptop','computer','desktop_windows','tablet','keyboard','mouse','memory','dns','cloud_upload','cloud_download','download','upload','usb','wifi','bluetooth','cast','devices','headset_mic','router','developer_mode','bug_report','deployed_code','web','api'],
  '일·학업': ['work','business_center','badge','school','menu_book','assignment','fact_check','analytics','insights','bar_chart','pie_chart','trending_up','monitoring','lab_profile','experiment','function','calculate','architecture','design_services','construction','handyman','engineering','medical_services','health_and_safety','local_hospital','gavel','account_balance','corporate_fare'],
  '화살표': ['arrow_outward','open_in_new','north_east','arrow_forward','arrow_back','arrow_upward','arrow_downward','chevron_right','expand_more','expand_less','navigate_next','redo','undo','sync','refresh','swap_horiz','swap_vert','open_in_full','launch','more_horiz','more_vert','apps','grid_view','view_carousel','view_agenda'],
};

/* ===== 작은 도구 ===== */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const HEX = /^#[0-9a-f]{6}$/i;
const ICON_NAME = /^[a-z0-9_]{1,60}$/;
/* 링크 주소는 http · https 만 — 남의 페이지에 javascript: 주소를 넣어 두는 것을 막는다 */
function safeUrl(u) { const s = String(u || '').trim(); return /^https?:\/\/[^\s]+$/i.test(s) ? s : ''; }
/* 사진 주소는 우리 Storage 내려받기 주소만 — 아무 서버 사진을 걸어 방문자 IP 를 모으는 것 · 밖에서 끌어온 사진으로 바꿔치기하는 것 막기 (하네스는 목록에 더해 씀) */
const IMG_PREFIXES = ['https://xn--oi3b.love/javier/files/', 'https://firebasestorage.googleapis.com/v0/b/lovelog-cc579.firebasestorage.app/o/', 'https://firebasestorage.googleapis.com/v0/b/lovelog-cc579.appspot.com/o/'];
/* 🚪 비밀번호 대문 꾸밈(gate.look) — st: '' 기본(네이비) · 'bg' 그림 배경 · 'card' 카드 · 'pic' 그림 한 장.
   img 그림 · text 문구 · bg / bg2 바탕색(둘이면 그라데이션) · tc 글자색 · btn 단추 글자. 잠긴 내용과 달리 누구나 보이는 칸 — 빈 칸은 안 남김 */
const GATE_STYLES = ['', 'bg', 'card', 'pic'];
function gateLook(l) {
  l = l && typeof l === 'object' ? l : {};
  const o = {};
  if (GATE_STYLES.includes(l.st) && l.st) o.st = l.st;
  const img = safeImg(l.img); if (img) o.img = img;
  const text = typeof l.text === 'string' ? l.text.slice(0, 200) : ''; if (text.trim()) o.text = text;
  ['bg', 'bg2', 'tc'].forEach((k) => { if (HEX.test(l[k] || '')) o[k] = l[k]; });
  const btn = typeof l.btn === 'string' ? l.btn.trim().slice(0, 20) : ''; if (btn) o.btn = btn;
  return o;
}
function safeImg(u) { const s = String(u || '').trim(); return /^https:\/\/[^\s"'<>]+$/i.test(s) && IMG_PREFIXES.some((p) => s.startsWith(p)) ? s : ''; }
function host(url) { try { return new URL(url).host.replace(/^www\./, ''); } catch { return ''; } }
/* 카드 · 아래 링크 창에 보이는 도메인 — 링크의 「주소 숨기기」가 켜져 있으면 비움 (링크 자체는 그대로 열려요) */
const hostOf = (l) => (l && l.hideUrl ? '' : host(l && l.url));
/* 링크 잠금 — 공개 문서의 잠긴 링크는 url 이 비어 있고 lock(암호문)만 있어요. 방문자가 비밀번호로 열면 이 탭에서만 _open 에 풀린 내용을 둬요(저장 안 됨).
   주인 화면은 url 이 그대로 있어서(원본) 잠긴 모양이어도 바로 열려요 */
const LID_RE = /^[a-z0-9]{8}$/;
const newLid = () => { const a = new Uint8Array(8), c = 'abcdefghijklmnopqrstuvwxyz0123456789'; crypto.getRandomValues(a); return [...a].map((b) => c[b % 36]).join(''); };
const LOCK_RE = /^v1\.[A-Za-z0-9_-]{8,60}\.[A-Za-z0-9_-]{8,60}\.[A-Za-z0-9_-]{8,6000}$/;
const isLocked = (l) => !!(l && l.lock && !l._open);
const linkUrl = (l) => (l ? (l._open ? l._open.url : l.url) : '');
const linkTitle = (l) => (l ? (l._open ? l._open.title : (l.lock && (l.lkHide || !l.title) ? 'LOCKED' : l.title)) : '');
function shade(hex, amt) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
  const n = parseInt(m[1], 16);
  const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => { const t = amt > 0 ? 255 : 0; return Math.round(v + (t - v) * Math.abs(amt)); });
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function tintVars(hex) { hex = HEX.test(hex || '') ? hex : '#d9dfe9'; return `--tint:${hex};--tint-light:${shade(hex, 0.45)};--tint-deep:${shade(hex, -0.18)}`; }
const icon = (n, fb = 'link') => ICON_NAME.test(n || '') ? n : fb;

/* 문서를 기본값 위에 덮어 완전한 state 로 — 없는 칸은 기본값, 모르는 칸은 버린다 */
/* 꾸밈 — 내용(이름 · 링크 · 사진 · 음악)은 빼고 모양만: 구조 · 스킨 · 밝기 · 프로필 카드 종류와 크기 · 보이기 · 버튼 · 색(배경 사진 포함) · 글꼴 · 자유 CSS · 카드 색(포인트 · 카드별 · 번지는 색).
   보관함에 통째로 저장하고 불러올 때 써요 — 불러올 땐 normalize 를 거쳐서 문서에서 읽을 때와 같은 검사를 받아요 */
const LOOK_KEYS = ['layout', 'skin', 'tone', 'profileStyle', 'profileSize', 'show', 'controls', 'colors', 'font', 'css'];
function lookOf(s) { const o = {}; LOOK_KEYS.forEach((k) => { o[k] = clone(s[k]); }); o.profile = { color: s.profile.color, pc: clone(s.profile.pc), glow: clone(s.profile.glow) }; return o; }
function applyLook(s, look) { const m = normalize(look); LOOK_KEYS.forEach((k) => { s[k] = m[k]; }); s.profile.color = m.profile.color; s.profile.pc = m.profile.pc; s.profile.glow = m.profile.glow; }
function normalize(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const m = clone(DEFAULTS);
  for (const k of ['layout', 'skin', 'tone', 'profileStyle', 'profileSize', 'css']) if (typeof s[k] === 'string') m[k] = s[k];
  if (!SKINS.includes(m.skin)) m.skin = 'glass';
  if (!['coverflow', 'stack', 'page'].includes(m.layout)) m.layout = 'coverflow';
  if (!['auto', 'light', 'dark'].includes(m.tone)) m.tone = 'auto';
  if (!PSTYLES.includes(m.profileStyle)) m.profileStyle = 'glass';
  if (!['sm', 'md', 'lg'].includes(m.profileSize)) m.profileSize = 'sm';
  Object.assign(m.show, pick(s.show, Object.keys(DEFAULTS.show), 'boolean'));
  Object.assign(m.controls, pick(s.controls, Object.keys(DEFAULTS.controls), 'string'));
  /* 버튼 모양 칸은 정해진 값만 — 문서를 직접 고쳐 넣은 엉뚱한 글자가 class 이름으로 들어가지 않게 */
  if (!['round', 'square', 'solid', 'ghost'].includes(m.controls.navStyle)) m.controls.navStyle = DEFAULTS.controls.navStyle;
  if (!['sm', 'md', 'lg'].includes(m.controls.navSize)) m.controls.navSize = DEFAULTS.controls.navSize;
  if (!['dot', 'bar', 'num', 'square'].includes(m.controls.dotStyle)) m.controls.dotStyle = DEFAULTS.controls.dotStyle;
  if (!ICON_NAME.test(m.controls.navIcon)) m.controls.navIcon = DEFAULTS.controls.navIcon;
  if (!TAPS.includes(m.controls.tap)) m.controls.tap = '';
  if (!['', 'rise', 'unfold'].includes(m.controls.intro)) m.controls.intro = '';
  if (!['', 'page'].includes(m.controls.vswipe)) m.controls.vswipe = '';   // 세로 목록을 폰에서 위아래로 밀 때 — '' 목록 넘기기 · 'page' 화면 스크롤
  if (!CURSORS.includes(m.controls.cursor)) m.controls.cursor = '';
  if (!HEX.test(m.controls.cursorC)) m.controls.cursorC = '';
  if (!['c', 'tl'].includes(m.controls.cursorHot)) m.controls.cursorHot = 'c';
  if (!TRAILS.includes(m.controls.trail)) m.controls.trail = '';
  if (!['', 'l', 'r'].includes(m.controls.side)) m.controls.side = '';
  if (!['', 'mid'].includes(m.controls.sideV)) m.controls.sideV = '';
  if (!LBS.includes(m.controls.lbs)) m.controls.lbs = '';
  if (!VBLK.includes(m.controls.vblk)) m.controls.vblk = '';
  m.controls.lbxAv = m.controls.lbxAv === '1' ? '1' : '';   // 영수증 · 탑승권 헤더에 프로필 사진(기본은 없음)
  if (!LFX.includes(m.controls.lfx)) m.controls.lfx = '';
  if (!TILT.includes(m.controls.tilt)) m.controls.tilt = '';
  if (!['', 'sec'].includes(m.controls.clock)) m.controls.clock = '';   // 자유 CSS 시계 변수 — '' 분까지(1분마다) · 'sec' 초까지(1초마다)
  if (!DN_MODES.includes(m.controls.dn)) m.controls.dn = '';   // 낮 · 밤 배경 — '' 끔 · 'sun' 해 뜰 때 · 질 때(서울) · 'fix' 직접 정한 시각
  ['dnA', 'dnB'].forEach((k) => { if (!HHMM.test(m.controls[k])) m.controls[k] = DEFAULTS.controls[k]; });
  if (!['', '1'].includes(m.controls.dnTone)) m.controls.dnTone = '1';
  Object.assign(m.colors, pick(s.colors, [...COLOR_KEYS, 'bgImage', 'bgImageM', 'bgImageN', 'bgImageMN', 'bgPat'], 'string'));
  if (!PATTERNS.includes(m.colors.bgPat)) m.colors.bgPat = '';
  COLOR_KEYS.forEach((k) => { if (!HEX.test(m.colors[k])) m.colors[k] = ''; });   // #rrggbb 가 아니면 비움(스킨 기본색)
  const numc = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : d;
  m.colors.bgDim = numc(s.colors && s.colors.bgDim, 0, 80, 0); m.colors.bgBlur = numc(s.colors && s.colors.bgBlur, 0, 20, 0);
  m.colors.cr = Math.round(numc(s.colors && s.colors.cr, -1, 36, -1)); m.colors.cs = Math.round(numc(s.colors && s.colors.cs, -1, 100, -1));
  const p = s.profile && typeof s.profile === 'object' ? s.profile : {};
  Object.assign(m.profile, pick(p, ['name', 'handle', 'bio', 'role', 'tags', 'avatar', 'avatarIcon', 'footer', 'fields', 'idNo', 'brand', 'logo', 'logoIcon', 'color', 'title', 'favicon', 'cover', 'bub', 'bubSt', 'pin', 'fold'], 'string'));
  m.profile.sns = (Array.isArray(p.sns) ? p.sns : []).filter((x) => x && typeof x.k === 'string' && Object.hasOwn(SNS, x.k) && safeUrl(x.u) && String(x.u).length <= 400).slice(0, 12).map((x) => ({ k: x.k, u: String(x.u).trim() }));
  m.profile.snsSt = typeof p.snsSt === 'string' && SNS_STYLES.includes(p.snsSt) ? p.snsSt : 'glass';
  m.profile.bub = m.profile.bub.replace(/[\r\n]+/g, ' ').slice(0, 40); if (!BUB_STYLES.includes(m.profile.bubSt)) m.profile.bubSt = 'note';
  m.profile.pin = m.profile.pin.replace(/[\r\n]+/g, ' ').slice(0, PIN_MAX); if (!['off', 'flip'].includes(m.profile.fold)) m.profile.fold = '';
  m.profile.secs = (Array.isArray(p.secs) ? p.secs : []).filter((x) => x && typeof x === 'object').slice(0, SECS_MAX).map((x) => ({ h: String(x.h ?? '').replace(/[\r\n]+/g, ' ').slice(0, SEC_H_MAX), t: String(x.t ?? '').slice(0, SEC_T_MAX) }));
  Object.assign(m.profile.pc, pick(p.pc, Object.keys(DEFAULTS.profile.pc), 'string'));
  /* 사진 테두리 · 모양은 class 이름이 되니 정해진 값만 */
  if (!['', 'line', 'grad', 'glit', 'neon'].includes(m.profile.pc.avRing)) m.profile.pc.avRing = '';
  if (!['', 'sq'].includes(m.profile.pc.avShape)) m.profile.pc.avShape = '';
  if (!HEX.test(m.profile.pc.avRingC)) m.profile.pc.avRingC = '';
  const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : d;
  m.profile.avatarZoom = num(p.avatarZoom, 1, 3, 1); m.profile.avatarX = num(p.avatarX, 0, 100, 50); m.profile.avatarY = num(p.avatarY, 0, 100, 50);
  m.profile.coverY = num(p.coverY, 0, 100, 50); m.profile.coverFade = num(p.coverFade, 0, 100, 0);
  const g = s.gate && typeof s.gate === 'object' ? s.gate : {};
  m.gate = { mode: ['login', 'pw', 'hide'].includes(g.mode) ? g.mode : '', enc: typeof g.enc === 'string' ? g.enc.slice(0, ENC_MAX) : '', look: gateLook(g.look) };
  if (Array.isArray(p.stats)) m.profile.stats = [0, 1, 2].map((i) => ({ v: String(p.stats[i]?.v ?? ''), l: String(p.stats[i]?.l ?? '') }));
  if (Array.isArray(p.glow) && p.glow.length === 3 && p.glow.every((c) => HEX.test(c))) m.profile.glow = p.glow.slice();
  m.links = (Array.isArray(s.links) ? s.links : []).slice(0, MAX_LINKS).map((l) => ({
    title: String(l?.title ?? ''), desc: String(l?.desc ?? ''), url: String(l?.url ?? ''),
    icon: String(l?.icon ?? 'link'), tint: HEX.test(l?.tint || '') ? l.tint : '#d9dfe9', image: String(l?.image ?? ''), first: l?.first === true, hideUrl: l?.hideUrl === true,
    bs: l?.bs === true, bt: typeof l?.bt === 'string' ? l.bt.slice(0, 30) : '', bf: l?.bf === true, bk: l?.bk === true,   // bf(v112): 이 블록은 접어 둔 채로 시작 — 블록 첫 링크에
    lock: typeof l?.lock === 'string' && LOCK_RE.test(l.lock) ? l.lock : '', lkHide: l?.lkHide === true, lkShared: l?.lkShared === true,   // 링크 잠금 — 암호문 · 이름 숨김 · 공통 비밀번호 (gate.js)
    iz: num(l?.iz, 1, 3, 1), ix: num(l?.ix, 0, 100, 50), iy: num(l?.iy, 0, 100, 50),   // 이미지 맞추기 — 확대 · 가로 · 세로 (프로필 사진과 같은 방식)
    lid: typeof l?.lid === 'string' && LID_RE.test(l.lid) ? l.lid : '',   // 링크 이름표 — 클릭 수를 링크마다 세는 열쇠(순서가 바뀌어도 그대로). 편집기가 붙여요
  }));
  if (m.links[0]) m.links[0].bs = false;   // 첫 링크는 늘 첫 블록의 시작
  { const k = m.links.findIndex((l) => l.first); m.links.forEach((l, i) => { l.first = i === k; }); }   // 고정은 하나만
  m.bgm = B.normalize(s.bgm);
  const fo = s.font && typeof s.font === 'object' ? s.font : {};
  m.font = { body: FONTS[fo.body] ? fo.body : '', title: FONTS[fo.title] ? fo.title : '' };
  m.css = String(m.css || '').slice(0, CSS_MAX);
  m.stats = s.stats === 'off' ? 'off' : '';
  return m;
}
function pick(src, keys, type) { const o = {}; if (src && typeof src === 'object') for (const k of keys) if (typeof src[k] === type) o[k] = src[k]; return o; }
/* 저장할 모양 — 문서 칸만 남긴다 */
function toDoc(state, extra = {}) { const o = {}; for (const k of DOC_KEYS) if (k in state) o[k] = state[k]; if (Array.isArray(o.links)) o.links = o.links.map((l) => { const c = Object.assign({}, l); delete c._open; return c; }); return Object.assign(o, extra); }

/* ===== 자유 CSS 거름망 (러브인포와 같은 규칙) — 편집 UI 를 건드리는 선택자는 버리고, fixed 와 큰 z-index 를 누른다 ===== */
const UI_CLASSES = new Set(['editor', 'ed-panel', 'ed-body', 'ed-tabs', 'ed-tab', 'ed-pane', 'sheet', 'sheet-head', 'sheet-body', 'picker', 'topbar', 'll-bar', 'll-toast', 'll-login', 'll-note']);
const UI_IDS = new Set(['editToggle', 'editor', 'opsSheet', 'picker', 'saveState']);
function hitsUI(sel) { const t = String(sel); return (t.match(/\.[A-Za-z_-][\w-]*/g) || []).map((c) => c.slice(1)).some((c) => UI_CLASSES.has(c)) || (t.match(/#[A-Za-z_-][\w-]*/g) || []).map((c) => c.slice(1)).some((c) => UI_IDS.has(c)) || /\[\s*id\s*[~|^$*]?=\s*["']?(editToggle|editor)\b/i.test(t); }
/* 화면 전체 효과 자리 — body · html 의 ::before / ::after 만 position: fixed 를 그대로 둬요.
   대신 클릭은 늘 통과(pointer-events: none)하고, 높이는 BGM 플레이어(30) · 편집 창(40) 아래(20 까지)로 눌러요 */
const FX_SEL = /^(html|body)::?(before|after)$/i;   // `body ::before`(띄어쓰기 = 자손 전부의 ::before)는 안 돼요
const isFxSel = (sel) => { const parts = String(sel).split(',').map((s) => s.trim()).filter(Boolean); return parts.length > 0 && parts.every((s) => FX_SEL.test(s)); };
/* 편집 창 · 고르기 창 · 「편집」 단추 · 알림은 자유 CSS 가 아예 못 닿게 — 선택자마다 :not(:where(…)) 를 붙여요.
   `button { width: 34px }` 처럼 태그만 쓴 규칙이 편집 창 단추까지 줄여 글자가 세로로 쌓이던 것. :where 라 우선순위는 그대로예요 */
const UI_GUARD = ':not(:where(#editor, #editor *, .picker, .picker *, .topbar, .topbar *, #toast))';
const PSEUDO_EL = /(::[\w-]+(\([^()]*\))?|:(before|after|first-line|first-letter))\s*$/i;
const KEYFRAME_SEL = /^(from|to|\d*\.?\d+%)$/i;
function splitSel(sel) { const out = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d = Math.max(0, d - 1); if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
function guardSel(sel) {
  const t = String(sel).trim();
  if (!t || t[0] === '@') return sel;   // @font-face · @page 같은 자리
  const parts = splitSel(t);
  if (parts.every((x) => KEYFRAME_SEL.test(x.trim()))) return sel;   // @keyframes 안의 0% · to
  const lead = String(sel).match(/^\s*/)[0];
  return lead + parts.map((x) => {
    const q = x.trim(); if (!q || FX_SEL.test(q)) return x;
    const m = q.match(PSEUDO_EL), base = m ? q.slice(0, m.index) : q;
    return (base.trim() ? base : base + '*') + UI_GUARD + (m ? m[1] : '');
  }).join(',') + ' ';
}
const zcap = (body, max) => body.replace(/z-index\s*:\s*([0-9.e+-]+)/gi, (m, n) => 'z-index:' + Math.min(Math.max(0, Math.round(parseFloat(n) || 0)), max));
/* CSS 이스케이프 풀기 — `f\69xed` · `z-\69 ndex` 처럼 써서 거름망을 피하는 것 막기. 속성 이름과 position 값에만(따옴표 안 content 는 건드리지 않게) */
const unesc = (s) => String(s).replace(/\\([0-9a-f]{1,6})[ \t\n]?/gi, (m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return ''; } }).replace(/\\(.)/g, '$1');
const normDecl = (body) => body.replace(/([-\w\\]+)(\s*:)/g, (m, name, colon) => (name.includes('\\') ? unesc(name) : name) + colon)
  .replace(/(position\s*:\s*)([^;}]*)/gi, (m, p, v) => (v.includes('\\') ? p + unesc(v) : m));
/* 자유 CSS 한도 — 편집기 · 템플릿 · 보관함 · 규칙(firestore.rules)이 같은 숫자를 써요. 비밀번호 잠금 암호문(enc)은 CSS 를 담고 base64 로 늘어나니 넉넉히 */
const CSS_MAX = 50000, ENC_MAX = 400000;
function tameCSS(css) {
  const out = String(css || '').replace(/\u0001/g, '').replace(/\/\*[\s\S]*?\*\//g, ' ')   // \u0001 은 아래에서 표시용으로 써서 먼저 지워요 · 주석은 빈칸으로 — `position:/**/fixed` 는 막히고, `ur/**/l(` 도 `ur l(` 이 돼 url 로 안 붙어요(주석을 남겨 올린 템플릿 때문에)
    .replace(/@((?:\\[0-9a-f]{1,6}[ \t\n]?|\\.|[\w-])+)/gi, (m, id) => '@' + (id.includes('\\') ? unesc(id) : id))   // @\69mport 처럼 이스케이프로 숨긴 at-규칙 이름을 풀어요
    .replace(/@import[^;]*;?/gi, '').replace(/<\/?style[^>]*>/gi, '');
  return out.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
    if (hitsUI(sel)) return '';
    body = normDecl(body);
    if (isFxSel(sel)) return `${sel}{${zcap(body.replace(/position\s*:\s*fixed/gi, 'position:\u0001'), 20)};pointer-events:none!important}`;
    return `${guardSel(sel)}{${zcap(body, 500)}}`;
  }).replace(/position\s*:\s*fixed/gi, 'position:absolute')   // 그 밖의 fixed 는 모두 absolute (블록 밖에 남은 것까지)
    .replace(/position:\u0001/g, 'position:fixed');   // 효과 자리에서 표시해 둔 것만 되살림
}

/* ===== 글꼴 — 쓰는 것만 받는다 ===== */
const UI_ICONS = ['arrow_outward', 'push_pin', 'keyboard_arrow_down', 'badge', 'chevron_left', 'chevron_right', 'close', 'check', 'content_copy', 'edit', 'error', 'fiber_manual_record', 'ios_share', 'link', 'lock', 'login', 'logout', 'motion_photos_on', 'notifications', 'person', 'person_add', 'play_arrow', 'schedule', 'school', 'volume_up', 'key', 'campaign', 'delete', 'format_list_bulleted', 'group', 'inbox', 'visibility'];
let iconLink = null, fullIcons = false;
/* 문서에 쓰인 아이콘 이름만 모아 Material Symbols 를 부분 요청 (전체 글꼴 5MB → 수십 KB). 이름은 알파벳순이어야 구글이 받는다 */
function ensureIcons(s) {
  if (fullIcons) return;
  const names = new Set(UI_ICONS);
  s.links.forEach((l) => names.add(icon(l.icon)));
  names.add(icon(s.profile.avatarIcon, 'person')); names.add(icon(s.profile.logoIcon, 'school'));
  names.add(icon(s.controls.navIcon, 'chevron_left')); names.add(MIRROR[s.controls.navIcon] || 'chevron_right');
  const list = [...names].filter((n) => ICON_NAME.test(n)).sort().join(',');
  const href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=' + list + '&display=block';
  if (iconLink && iconLink.href === href) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
  document.head.appendChild(l);
  if (iconLink) { const old = iconLink; setTimeout(() => old.remove(), 4000); }
  iconLink = l;
}
/* 편집기를 열면 전체 아이콘 글꼴 — 고르기 창에서 아무 아이콘이나 보여야 하니까 */
function ensureAllIcons() {
  if (fullIcons) return; fullIcons = true;
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block';
  document.head.appendChild(l);
}
const FONT_URL = {
  mono: 'https://fonts.googleapis.com/css2?family=Nanum+Gothic+Coding:wght@400;700&display=swap',
  space: 'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap',
  orbitron: 'https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&display=swap',
  josefin: 'https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@300;400&display=swap',
};
const fontsLoaded = new Set();
function ensureFonts(s) {
  const want = [];
  if (['notepad', 'terminal', 'pager'].includes(s.skin) || s.profileStyle === 'window' || (s.layout === 'page' && ['receipt', 'badge', 'board'].includes(s.controls.lbs))) want.push('mono');
  if (s.profileStyle === 'pass') want.push('space');
  if (s.skin === 'cyber' || s.profileStyle === 'cyber') want.push('orbitron');
  if (s.profileStyle === 'type') want.push('josefin');
  want.forEach((k) => { if (fontsLoaded.has(k)) return; fontsLoaded.add(k); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_URL[k]; document.head.appendChild(l); });
}

/* ===== 상태 ===== */
/* CSS 템플릿 「내 페이지에 미리 써 보기」 — 저장된 CSS(state.css)는 그대로 두고 화면에만 잠깐 입혀요. null 이면 원래대로 */
let previewCss = null;
function setPreviewCss(css) { previewCss = typeof css === 'string' ? css : null; applyAppearance(); }
const isPreviewing = () => previewCss !== null;
/* 남이 만든 CSS 의 사진 주소 — data: 와 우리 Storage(safeImg) 만 남기고 나머지는 비워요. 미리보기만 봐도 그 서버에 내 접속이 찍히지 않게 */
function cleanCssUrls(css, keep) {
  /* u\72l( · \url( 처럼 이스케이프로 url 을 숨기는 길 — u · r · l · ( 를 가리키는 이스케이프는 망가뜨려요 */
  // 주석은 빼고 봐요 — url 을 주석으로 쪼개 숨긴 것(u r 사이에 빈 주석)은 주석 없이 봐야 보여요. keep 이면 주석 자리에 표를 두었다가 끝에 되돌려요(설명 · 안내 글을 남기려고) —
  //   되돌린 주석이 url 을 다시 이어 붙이진 못해요: tameCSS 가 주석을 빈칸으로 바꿔요
  const cm = [];
  const t = String(css || '').replace(/\u0002/g, '').replace(/\/\*[\s\S]*?\*\//g, (m) => { if (!keep) return ''; cm.push(m); return '\u0002' + (cm.length - 1) + '\u0002'; }).replace(/\\0*(75|55|72|52|6c|4c|28)(?![0-9a-f])\s?/gi, 'x').replace(/\\[url(]/gi, 'x'), out = [];
  let i = 0;
  for (;;) {
    const m = /(?:url|src)\(/gi; m.lastIndex = i;   // src() 는 url() 과 같은 뜻의 새 함수
    const r = m.exec(t); if (!r) { out.push(t.slice(i)); break; }
    out.push(t.slice(i, r.index));
    /* url( 뒤를 직접 읽어요 — 따옴표로 감싼 주소는 짝 따옴표까지(안의 괄호 · 따옴표는 주소의 일부), 아니면 ) 까지 */
    let k = r.index + r[0].length; while (/\s/.test(t[k] || '')) k++;
    let val = '', end = -1;
    if (t[k] === '"' || t[k] === "'") { const q = t[k], c = t.indexOf(q, k + 1); if (c < 0) { out.push('url("")'); i = t.length; break; } val = t.slice(k + 1, c); end = t.indexOf(')', c); }
    else { end = t.indexOf(')', k); val = end < 0 ? '' : t.slice(k, end); }
    if (end < 0) { out.push('url("")'); i = t.length; break; }
    const v = val.trim();
    out.push(/^data:/i.test(v) || /^#[\w-]*$/.test(v) || safeImg(v) ? t.slice(r.index, end + 1) : 'url("")');   // 같은 문서 안 #id(SVG 필터 등)는 그대로 · 비울 땐 url("") — src() 였어도 같은 뜻
    i = end + 1;
  }
  const res = out.join('').replace(/image-set\(/gi, 'x-image-set(');   // image-set("주소" 1x) 처럼 url() 없이 쓰는 길도 막아요 (선언 자체가 무효가 됨)
  return keep ? res.replace(/\u0002(\d+)\u0002/g, (m, n) => cm[+n] || '') : res;   // 비운 url 안에 있던 주석 표는 같이 사라져요
}
const NOCSS = (() => { try { return new URLSearchParams(location.search).get('nocss') === '1'; } catch (e) { return false; } })();
let state = normalize({});
let active = 0;
let cards = [], dotEls = [];
let stage, dots, now, mounted = false;
const gid = (i) => document.getElementById(i);
function setState(s) { state = s; active = startIndex(state.links); vCur = -1; }
const isStack = () => state.layout === 'stack';
const isPage = () => state.layout === 'page';
/* 링크 블록 — 한 페이지 모양에서 카드 한 장씩. bs 가 켜진 링크에서 새 블록이 시작되고, 블록 이름은 그 블록 첫 링크의 bt */
function blocksOf(links) {
  const out = [];
  (links || []).forEach((l, i) => { if (i === 0 || l.bs) out.push({ title: l.bt || '', fold: !!(l.bf && l.bt), lock: !!l.bk, items: [] }); out[out.length - 1].items.push(i); });
  return out;
}

/* ===== 겉모습: 스킨 · 색 · 표시 · 버튼 ===== */
function applyAppearance() {
  const b = document.body;
  SKINS.forEach((k) => b.classList.toggle('skin-' + k, state.skin === k));
  b.dataset.uiSkin = state.skin || 'glass';
  const col = state.colors || {}, skin = state.skin || 'glass';
  /* 고른 색 → CSS 변수. 아래쪽(링크 카드 · 단추)에만 — 맨 위 프로필 카드는 제 색(profile.pc)을 따로 가져요 */
  /* 글꼴 — 본문은 페이지 전체(--font-body), 제목은 이름 · 카드 제목만(body.ft + --font-title). 고른 것만 받아와요 */
  const fnt = state.font || {}, fb = FONTS[fnt.body], ft = FONTS[fnt.title];
  if (fb) b.style.setProperty('--font-body', fb.f); else b.style.removeProperty('--font-body');
  if (ft) b.style.setProperty('--font-title', ft.f); else b.style.removeProperty('--font-title');
  b.classList.toggle('ft', !!ft);
  if (fb) loadFont(fnt.body); if (ft) loadFont(fnt.title);
  const targets = [b];
  const prof = gid('profile'); if (prof) ['--cy', '--accent', '--fg', '--muted', '--glass', '--glass-strong', '--line'].forEach((v) => prof.style.removeProperty(v));   // 예전 판이 남긴 인라인 값 정리
  const ALL_VARS = ['--bg', '--glass-strong', '--glass', '--surface', '--accent', '--cy', '--line', '--hairline', '--fg', '--muted', '--np-paper', '--np-bar', '--np-ink', '--np-frame', '--w98-face', '--w98-title', '--tm-win', '--tm-bar', '--tm-green', '--pg-lcd', '--pg-shell', '--pg-ink'];
  targets.forEach((el) => ALL_VARS.forEach((v) => el.style.removeProperty(v)));
  if (HEX.test(col.bg || '')) b.style.setProperty('--bg', col.bg);
  (COLOR_SLOTS[skin] || []).forEach((slot) => {
    const c = col[slot.k]; if (!HEX.test(c || '')) return;
    targets.forEach((el) => slot.vars.forEach((v) => el.style.setProperty(v, c)));
    if (slot.k === 'fg') targets.forEach((el) => el.style.setProperty('--muted', `color-mix(in srgb, ${c} 62%, transparent)`));   // 흐린 글자는 글자색에서
  });
  const sh = state.show, c = state.controls;
  gid('profile').hidden = !sh.profile;
  const pg = isPage();   // 한 페이지 모양 — 넘기는 무대 · 화살표 · 아래 링크 창 없이 블록 카드만
  b.classList.toggle('lay-page', pg);
  const sd = FLAGS.struct && c.side ? c.side : '';   // 양옆 배치 — 가로 · 세로 · 한 페이지 모두. 넓은 화면(860px~)에서만 실제로 양옆이 돼요(CSS)
  b.classList.toggle('lay-side', !!sd); b.classList.toggle('side-r', sd === 'r'); b.classList.toggle('side-mid', !!sd && c.sideV === 'mid');
  LBS.forEach((k) => { if (k) b.classList.toggle('lbs-' + k, pg && c.lbs === k); });   // 링크 버튼 모양 — 한 페이지 배치에서만
  gid('now').hidden = !sh.now || pg;
  const car = document.querySelector('.carousel'); if (car) car.hidden = pg;
  const bl = gid('blocks'); if (bl) bl.hidden = !pg;
  gid('foot').hidden = !sh.footer;
  gid('controls').hidden = !(sh.controls || sh.dots);
  gid('prev').hidden = !sh.controls; gid('next').hidden = !sh.controls;
  gid('dots').hidden = !sh.dots;
  ['prev', 'next'].forEach((id) => { gid(id).className = `nav ${c.navStyle} ${c.navSize}`; });
  gid('prevIco').textContent = icon(c.navIcon, 'chevron_left');
  gid('nextIco').textContent = MIRROR[c.navIcon] || 'chevron_right';
  gid('dots').className = 'dots ds-' + c.dotStyle;   // 'dot' 모양 이름이 .dot 클래스와 겹쳐 점이 0px 로 줄던 것 고침
  const night = isNight(), tone = dnTone(night);
  b.classList.toggle('tone-light', tone === 'light');
  b.classList.toggle('tone-dark', tone === 'dark');
  b.classList.toggle('ll-night', night);   // 자유 CSS 고리 — 밤에만 켜는 꾸밈
  lastNight = night;
  /* ?nocss=1 로 열면 자유 CSS 를 끄고 그려요 — 자기 CSS 로 편집 창이 가려졌을 때 구하는 길(러브로그와 같음) */
  const uc = gid('usercss'), ucss = previewCss !== null ? previewCss : state.css; if (uc) uc.textContent = NOCSS ? '' : tameCSS(ucss);   // 내 CSS 의 사진 · 글꼴 주소는 그대로 — 남의 템플릿(미리 보기 · 가져오기)만 tpl.js 가 다른 서버 주소를 비운 뒤에 올려요
  if (!NOCSS) cssFonts(ucss).forEach((k) => loadFont(k));   // CSS 에 쓴 글꼴 이름(목록에 있는 것)도 받아와요
  applyCursor();
  /* 배경 사진 — 페이지 뒤 고정 층. 사진 주소는 safeImg(우리 Storage) 만, 어둡게 · 흐리게는 숫자(normalize 가 범위로 자름) */
  const bi = gid('bgimg');
  if (bi) {
    /* PC 사진 · 폰 사진 따로 — 한쪽만 있으면 둘 다 그걸로. 폰 쪽은 CSS 의 화면 폭 규칙(.bgimg)이 --bgim 으로 바꿔 끼워요 */
    /* 낮 · 밤 배경 — 밤이고 밤 사진(PC · 폰 어느 쪽이든)이 있으면 밤 짝으로. 밤 짝도 한쪽만 있으면 둘 다 그걸로 */
    const nd = safeImg(col.bgImageN), nm = safeImg(col.bgImageMN), useN = night && !!(nd || nm);
    const ud = useN ? nd : safeImg(col.bgImage), um = useN ? nm : safeImg(col.bgImageM), u = ud || um;
    bi.hidden = !u;
    bi.style.setProperty('--bgi', u ? `url("${u}")` : 'none');
    bi.style.setProperty('--bgim', (um || u) ? `url("${um || u}")` : 'none');
    bi.style.setProperty('--bgdim', String((+col.bgDim || 0) / 100));
    bi.style.setProperty('--bgblur', (+col.bgBlur || 0) + 'px');
  }
  b.classList.toggle('has-bg', !!(safeImg(col.bgImage) || safeImg(col.bgImageM) || (night && (safeImg(col.bgImageN) || safeImg(col.bgImageMN)))));
  clockArm();
  /* 배경 무늬 — 사진이 없을 때 바탕에. 그라데이션은 번지는 색 세 개로 */
  if (PATTERNS.includes(col.bgPat) && col.bgPat) b.dataset.pat = col.bgPat; else delete b.dataset.pat;
  b.classList.toggle('vswipe-page', state.controls.vswipe === 'page');
  (state.profile.glow || []).forEach((g, i) => { if (HEX.test(g || '')) b.style.setProperty('--g' + (i + 1), g); });
  /* 카드 모서리 · 그림자 — 정하면 페이지(링크 카드 · 블록 카드)와 프로필 카드에 같이. -1 이면 스킨 기본 */
  const prf = gid('profile'), cr = +col.cr, cs = +col.cs;
  [b, prf].forEach((el) => { if (el) ['--r-card', '--r-ui', '--shadow', '--insta-shadow', '--ur'].forEach((v) => el.style.removeProperty(v)); });
  if (cr >= 0) { b.style.setProperty('--r-card', cr + 'px'); b.style.setProperty('--r-ui', Math.min(cr, 18) + 'px'); if (prf) prf.style.setProperty('--ur', cr + 'px'); }
  if (prf) prf.toggleAttribute('data-rk', cr >= 0);
  if (cs >= 0) { const sh = shadowOf(cs); b.style.setProperty('--shadow', sh); if (prf) { prf.style.setProperty('--shadow', sh); prf.style.setProperty('--insta-shadow', sh); } }
  /* 브라우저 탭 제목 · 아이콘 */
  const p = state.profile;
  document.title = p.title ? p.title : ((p.name || p.handle || 'luvlinks') + (p.name || p.handle ? ' — luvlinks' : ''));
  const fav = safeImg(p.favicon), lk = document.querySelector('link[rel="icon"]');
  if (lk) { lk.href = fav || 'viewer/img/icon.svg'; if (fav) lk.removeAttribute('type'); else lk.type = 'image/svg+xml'; }
  ensureFonts(state); ensureIcons(state);
}
/* ===== 시계 — 자유 CSS 변수(--ll-time · --ll-date-ko …)를 :root 에. 보는 사람 기기의 시각 · 1분마다(「초까지」면 1초마다) =====
   낮 · 밤 배경도 이 틱에서 — 낮 ↔ 밤이 바뀌는 순간에만 다시 그려요 */
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], DOWK = ['일', '월', '화', '수', '목', '금', '토'];
const cssStr = (v) => '"' + String(v ?? '').replace(/[\\"]/g, '\\$&').replace(/[\r\n\f]+/g, ' ') + '"';
function clockVars(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0'), h = d.getHours(), mo = d.getMonth();
  return { time: p(h) + ':' + p(d.getMinutes()), time12: p(h % 12 || 12) + ':' + p(d.getMinutes()), ampm: h < 12 ? 'AM' : 'PM', 'ampm-ko': h < 12 ? '오전' : '오후', sec: p(d.getSeconds()),
    yyyy: String(d.getFullYear()), mm: p(mo + 1), dd: p(d.getDate()), mon: MON[mo], dow: DOW[d.getDay()], 'date-ko': (mo + 1) + '월 ' + d.getDate() + '일', 'dow-ko': DOWK[d.getDay()] + '요일' };
}
let clockT = 0, lastNight = null;
function clockArm() {
  clearTimeout(clockT);
  const d = new Date(), v = clockVars(d), r = document.documentElement.style;
  Object.keys(v).forEach((k) => r.setProperty('--ll-' + k, cssStr(v[k])));
  const n = isNight(state.controls, d);
  if (lastNight !== null && n !== lastNight) { lastNight = n; applyAppearance(); return; }   // applyAppearance 가 다시 clockArm 을 불러요
  lastNight = n;
  const sec = state.controls.clock === 'sec';
  clockT = setTimeout(clockArm, sec ? 1000 - d.getMilliseconds() + 5 : 60000 - d.getSeconds() * 1000 - d.getMilliseconds() + 20);
}
/* 해 뜨는 · 지는 시각 — 서울(37.57°N · 126.98°E) 기준, 보는 사람 기기 시간대의 「하루 몇 분째」로. NOAA 근사식이라 1~2분 차이는 나요 */
function sunTimes(d = new Date()) {
  const rad = Math.PI / 180, lat = 37.5665, lng = 126.978;
  const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()), n = Math.round((day - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
  const g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
  const loc = (um) => { const t = new Date(day + um * 6e4); return t.getHours() * 60 + t.getMinutes(); };
  return [loc(720 - 4 * (lng + ha) - eq), loc(720 - 4 * (lng - ha) - eq)];
}
const hm = (s) => { const [a, b] = String(s).split(':'); return +a * 60 + +b; };
const hmStr = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/* 편집 창 「낮으로 · 밤으로 보기」 — 저장 안 되는 미리 보기 */
let dnForce = '';
function setDnForce(v) { dnForce = v === 'day' || v === 'night' ? v : ''; applyAppearance(); }
function isNight(c = state.controls, d = new Date()) {
  if (!c || !c.dn) return false;
  if (dnForce) return dnForce === 'night';
  const [a, b] = c.dn === 'sun' ? sunTimes(d) : [hm(c.dnA), hm(c.dnB)], m = d.getHours() * 60 + d.getMinutes();
  return a === b ? false : a < b ? (m < a || m >= b) : (m >= b && m < a);   // a 낮 시작 · b 밤 시작 — 자정을 넘겨도
}
/* 글자 밝기 — 「같이 바꾸기」면 낮 밝게 · 밤 어둡게, 아니면 고른 그대로 */
const dnTone = (night) => (state.controls.dn && state.controls.dnTone ? (night ? 'dark' : 'light') : state.tone);
const shadowOf = (n) => (n <= 0 ? 'none' : `0 ${Math.round(2 + n * 0.18)}px ${Math.round(6 + n * 0.36)}px ${-Math.round(n * 0.08)}px rgba(40,40,70,${(0.05 + n * 0.0016).toFixed(3)})`);
const REDUCED = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
/* 링크 등장 효과 — 페이지가 열릴 때 한 번(편집기에서 고르면 미리보기로 한 번 더). 기기에서 「동작 줄이기」를 켰으면 안 해요 */
let introT = 0, introDone = false;
function playIntro() {
  const k = state.controls.intro, b = document.body; if (!k || REDUCED()) return;
  clearTimeout(introT); b.classList.remove('intro-rise', 'intro-unfold');
  document.querySelectorAll('.ll-in').forEach((e) => e.classList.remove('ll-in'));
  const page = isPage();
  const els = [gid('profile'), ...(page ? [...document.querySelectorAll(k === 'unfold' ? '#blocks .lblock' : '#blocks .lb-title, #blocks .lb-row')] : [gid('stage'), gid('controls'), gid('now')])].filter((e) => e && !e.hidden);
  els.forEach((e, i) => { e.classList.add('ll-in'); e.style.setProperty('--i', i); });
  void b.offsetWidth; b.classList.add('intro-' + k);
  introT = setTimeout(() => { b.classList.remove('intro-' + k); els.forEach((e) => { e.classList.remove('ll-in'); e.style.removeProperty('--i'); }); }, 600 + els.length * (k === 'unfold' ? 140 : 80));
}
/* 커서 — 모양 · 색 · 내 사진. body 의 --cur(보통) · --cur-pt(링크 위) 변수로. 폰에는 커서가 없어서 아무것도 안 보여요 */
let curImgSrc = '';
function applyCursor() {
  const b = document.body, c = state.controls || {};
  const k = c.cursor || '';
  const set = (cur, pt) => { b.style.setProperty('--cur', cur); b.style.setProperty('--cur-pt', pt); b.classList.add('has-cur'); };
  const clear = () => { b.style.removeProperty('--cur'); b.style.removeProperty('--cur-pt'); b.classList.remove('has-cur'); };
  if (k === 'img') {
    const u = safeImg(c.cursorImg); if (!u) { clear(); return; }
    /* 가리키는 점이 가운데면 사진 크기를 알아야 해요 — 받아진 뒤에 한 번 더 */
    const done = (w, h) => { const hx = c.cursorHot === 'tl' ? 0 : Math.round(w / 2), hy = c.cursorHot === 'tl' ? 0 : Math.round(h / 2); set(`url("${u}") ${hx} ${hy}, auto`, `url("${u}") ${hx} ${hy}, pointer`); };
    if (c.cursorHot === 'tl') { done(0, 0); return; }
    if (curImgSrc === u && curImgW) { done(curImgW, curImgH); return; }
    set(`url("${u}") 0 0, auto`, `url("${u}") 0 0, pointer`);
    const im = new Image(); im.onload = () => { curImgSrc = u; curImgW = im.naturalWidth; curImgH = im.naturalHeight; if ((state.controls || {}).cursorImg === c.cursorImg && state.controls.cursor === 'img' && state.controls.cursorHot !== 'tl') done(curImgW, curImgH); }; im.src = u;
    return;
  }
  if (!CUR_PATH[k]) { clear(); return; }
  const [hx, hy] = cursorHot(k);
  set(`url("${cursorSvg(k, c.cursorC, false)}") ${hx} ${hy}, auto`, `url("${cursorSvg(k, c.cursorC, true)}") ${hx} ${hy}, pointer`);
}
let curImgW = 0, curImgH = 0;
/* 커서 꾸밈 — 마우스가 지나간 자리에 작은 것들이 흩날려요 (마우스만 · 동작 줄이기면 안 함 · 편집 창 안은 빼고) */
const TRAIL_CH = { spark: ['✦', ['#fff4c2', '#ffd166', '#fff']], dust: ['', ['#fff', '#ffe9a8', '#c9b6ff']], heart: ['♥', ['#ff8fb1', '#ffb3c7', '#ff6f9c']], bubble: ['', ['rgba(255,255,255,.75)']], petal: ['', ['#ffb6d9', '#ffc9e3', '#ff9ec0']], snow: ['❄', ['#fff', '#e8f4ff']] };
let trailAt = 0, trailX = 0, trailY = 0, trailN = 0;
function trailStep(x, y) {
  const k = state.controls.trail, def = TRAIL_CH[k]; if (!def || REDUCED() || trailN >= 60) return;
  const now = performance.now(); if (now - trailAt < 36 || Math.hypot(x - trailX, y - trailY) < 10) return;
  trailAt = now; trailX = x; trailY = y;
  const col = HEX.test(state.controls.cursorC || '') && k !== 'bubble' && k !== 'snow' ? state.controls.cursorC : def[1][Math.floor(Math.random() * def[1].length)];
  const s = document.createElement('span'); s.className = 'll-trail t-' + k; s.textContent = def[0]; s.setAttribute('aria-hidden', 'true');
  const up = k === 'bubble' || k === 'heart';
  s.style.cssText = `--x:${x + (Math.random() * 10 - 5)}px;--y:${y + (Math.random() * 10 - 5)}px;--dx:${Math.round(Math.random() * 24 - 12)}px;--dy:${up ? -(18 + Math.random() * 26) : (14 + Math.random() * 30)}px;--r:${Math.round(Math.random() * 180 - 90)}deg;--s:${(k === 'dust' ? 3 : 8) + Math.round(Math.random() * (k === 'dust' ? 3 : 8))}px;--c:${col}`;
  document.body.appendChild(s); trailN++;
  setTimeout(() => { s.remove(); trailN--; }, 1100);
}
/* 누르면 반짝 — 누른 자리에서 작은 모양이 튀었다가 사라져요(클릭은 그대로 링크로) */
const TAP_CH = { heart: ['♥', ['#ff8fb1', '#ffb3c7', '#ff6f9c']], star: ['★', ['#ffd166', '#ffe08a', '#f7b733']], spark: ['✦', ['#b9a3f2', '#9ed7ff', '#ffc4dd']] };
function tapBurst(x, y, k) {
  const [ch, cols] = TAP_CH[k];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.random() * 0.5, d = 26 + Math.random() * 30, s = document.createElement('span');
    s.className = 'll-tap'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `--x:${x - 7}px;--y:${y - 9}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 10}px;--r:${Math.round(Math.random() * 60 - 30)}deg;--s:${11 + Math.round(Math.random() * 8)}px;--c:${cols[i % 3]}`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 700);
  }
}
function renderGlow() {
  const g = state.profile.glow;
  document.querySelectorAll('#glow span').forEach((s, i) => { s.style.background = g[i]; });
}

/* ===== 프로필 카드 (6종) ===== */
function parseFields(t) { return String(t || '').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(':'); return i < 0 ? [x, ''] : [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }); }
/* ===== 프로필 말풍선 — 카드 밖 #profile 에 붙여 아바타 자리를 재서 놓아요(카드는 모서리 때문에 넘치면 잘려서). 상태 한 줄(pill)만 카드 안 이름 아래 =====
   자유 CSS 고리: .pbub · .bub-note · .bub-pop · .bub-pill · .bub-cloud */
function placeBubble() {
  const host = gid('profile'), b = host && host.querySelector(':scope > .pbub'); if (!b) return;
  if (!host.getBoundingClientRect().width) return;
  const pop = b.classList.contains('bub-pop');
  /* 말풍선(옆) — 사진 오른쪽에 자리가 모자라면(가운데 정렬 카드 · 이름 크게 · 좁은 폰) 사진 위로 올려요.
     예전엔 오른쪽 끝에 맞춰 왼쪽으로 밀어서 사진을 반쯤 덮었어요 */
  b.style.maxWidth = 'none'; b.style.whiteSpace = 'nowrap'; const nw = b.offsetWidth; b.style.whiteSpace = '';
  const geo = () => {
    const hr = host.getBoundingClientRect(), av = host.querySelector('.pcard .pav');
    const r = av ? av.getBoundingClientRect() : { left: hr.left + 16, top: hr.top + 16, width: 40, height: 40 };
    return { hw: hr.width, ax: r.left - hr.left, ay: r.top - hr.top, aw: r.width };
  };
  let g = geo();
  const room = g.hw - (g.ax + g.aw + 10) - 6, up = pop && room < Math.min(nw, 150);
  if (pop) { host.classList.toggle('bub-up', up); b.classList.toggle('bub-over', up); if (!up) host.style.removeProperty('--bub-up'); if (up) g = geo(); }   // 위로 올리면 카드가 내려가니 다시 재요
  let x = g.ax + g.aw * 0.3, y = g.ay - 12, w = g.hw - x - 8;   // note — 아바타 위
  if (pop && !up) { x = g.ax + g.aw + 10; y = g.ay + 2; w = room; }
  else if (pop) {
    w = Math.min(nw, g.hw - 8);
    x = Math.max(4, Math.min(g.ax + g.aw * 0.55, g.hw - w - 4));
    b.style.maxWidth = w + 'px';
    const need = b.offsetHeight + 12;   // 두 줄이 넘는 긴 말풍선도 카드 위 자리 안에 — 모자라면 자리를 늘려요
    if (Math.abs((parseFloat(host.style.getPropertyValue('--bub-up')) || 36) - Math.max(36, need)) > 1) { host.style.setProperty('--bub-up', Math.max(36, need) + 'px'); g = geo(); }
    y = g.ay - b.offsetHeight - 8;
  } else if (b.classList.contains('bub-cloud')) { x = g.ax + g.aw * 0.72; y = g.ay - 6; w = g.hw - x - 8; }
  if (!pop) { x = Math.max(4, Math.min(x, g.hw - 96)); w = g.hw - x - 8; }
  b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px';
  b.style.maxWidth = Math.max(90, Math.round(w)) + 'px';
}
/* SNS 아이콘 줄 — 바닥 문구 바로 위. 주소는 http(s) 만(normalize), 새 탭으로. 자유 CSS 고리: #sns · .snsrow · .sns-glass · .sns-brand · .sns-line · .sns-pill · a[data-k="x"] */
function renderSns() {
  const box = gid('sns'); if (!box) return;
  const p = state.profile, list = (p.sns || []).filter((x) => typeof x.k === 'string' && Object.hasOwn(SNS, x.k) && safeUrl(x.u));
  box.hidden = !list.length;
  box.className = 'snsrow sns-' + (SNS_STYLES.includes(p.snsSt) ? p.snsSt : 'glass');
  box.innerHTML = list.map((x) => { const s = SNS[x.k], c = s.c === '#000000' || s.c === '#181717' ? '#16171c' : s.c; return `<a href="${esc(safeUrl(x.u))}" target="_blank" rel="noopener me" data-k="${x.k}" style="--b:${c}" aria-label="${esc(s.n)}" title="${esc(s.n)}">${snsSvg(x.k)}<span>${esc(s.n)}</span></a>`; }).join('');
}
function renderBubble() {
  const host = gid('profile'), p = state.profile, t = String(p.bub || '').trim();
  host.classList.remove('has-bub', 'bub-up');
  if (!t || !state.show.profile) return;
  const st = BUB_STYLES.includes(p.bubSt) ? p.bubSt : 'note';
  const b = document.createElement('span'); b.className = 'pbub bub-' + st; b.textContent = t;
  if (st === 'pill') { const nm = host.querySelector('.pcard .pname'); (nm ? nm.parentElement : host.querySelector('.pcard') || host).appendChild(b); return; }
  host.appendChild(b); host.classList.add('has-bub'); if (st !== 'pop') host.classList.add('bub-up');
  placeBubble(); requestAnimationFrame(placeBubble);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBubble);   // 글꼴이 늦게 와서 카드 폭이 바뀌면 다시
  host.querySelectorAll('.pav img').forEach((im) => { if (!im.complete) im.addEventListener('load', placeBubble, { once: true }); });
}
function renderProfile() {
  const p = state.profile, st = state.profileStyle || 'glass';
  const pc = HEX.test(p.color || '') ? p.color : '#1e2a4a';
  const ok = (v) => HEX.test(v || '');
  const PC = p.pc || {};
  const cv = (name, v) => ok(v) ? `${name}:${v};` : '';
  const styleVars = cv('--pw-bar', PC.winBar) + cv('--pw-body', PC.winBody) + cv('--id-band', PC.idBand) + cv('--id-paper', PC.idPaper) + cv('--pass-paper', PC.passPaper) + cv('--pass-tag', PC.passTag) + cv('--pass-ink', PC.passInk);
  const avatar = safeImg(p.avatar), logoImg = safeImg(p.logo);
  /* 가로 · 세로는 object-position 과 확대 기준점(transform-origin) 둘 다에 — 정사각형 사진은 자를 데가 없어서 object-position 만으론 안 움직이고, 확대가 늘 가운데서만 커졌어요 */
  const pos = (v, d) => (Number.isFinite(+v) ? +v : d);   // 0 도 값이에요 (|| 로 하면 0 이 기본값으로 되돌아가요)
  const ax = pos(p.avatarX, 50), ay = pos(p.avatarY, 50);
  const avSt = zoomSt(ax, ay, +p.avatarZoom || 1);
  const av = (cls = '') => avatar ? `<img src="${esc(avatar)}" alt="" style="${avSt}">` : `<span class="ms ${cls}">${esc(icon(p.avatarIcon, 'person'))}</span>`;
  const logo = logoImg ? `<img src="${esc(logoImg)}" alt="">` : `<span class="ms">${esc(icon(p.logoIcon, 'school'))}</span>`;
  const stats = (p.stats || []).filter((x) => x && (x.v || x.l)).map((x) => `<div><b>${esc(x.v)}</b><small>${esc(x.l)}</small></div>`).join('');
  const tags = String(p.tags || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('');
  const first = state.links[0], fhost = first ? host(first.url) : '';
  const name = p.name || p.handle || '';
  let html = '';
  if (st === 'glass') {
    /* 헤더 사진(선택) — 카드 위쪽 띠에 깔고, 프로필 사진이 그 아래로 걸쳐요. 핸들과 한 줄 소개는 따로 둘 다 보여요 */
    const cover = safeImg(p.cover);
    html = `<div class="pcard p-glass${cover ? ' has-cover' : ''}" style="--pc:${pc};--pc-soft:${shade(pc, 0.78)}">
      ${cover ? `<div class="pcover${+p.coverFade > 0 ? ' fade' : ''}" style="background-image:url('${esc(cover)}');background-position:50% ${Number.isFinite(+p.coverY) ? +p.coverY : 50}%${+p.coverFade > 0 ? ';--cf:' + Math.round(+p.coverFade) : ''}"></div>` : ''}
      <button class="share" type="button" data-copy aria-label="주소 복사"><span class="ms">ios_share</span></button>
      <div class="pav">${av()}</div>
      <div><h1 class="pname">${esc(name)}</h1>${p.handle && p.handle !== name ? `<p class="phandle">${esc(p.handle)}</p>` : ''}${p.role ? `<p class="prole">${esc(p.role)}</p>` : ''}</div>
      ${tags ? `<div class="ptags">${tags}</div>` : ''}
      ${p.bio ? `<p class="pbio">${esc(p.bio)}</p>` : ''}
    </div>`;
  } else if (st === 'insta') {
    html = `<div class="pcard p-insta" style="--pc:${pc}">
      <span class="ms x">close</span>
      <div class="top"><div class="pav"><div>${av()}</div></div><div class="hd"><h1 class="pname">${esc(name)}${p.handle ? ' | ' + esc(p.handle) : ''}</h1>${stats ? `<div class="pstats">${stats}</div>` : ''}</div></div>
      ${p.role ? `<p class="prole">${esc(p.role)}</p>` : ''}
      ${p.bio ? `<p class="pbio">${esc(p.bio)}</p>` : ''}
      ${first ? `<a class="plink" data-open href="#"><span class="ms">link</span>${esc(fhost)}${state.links.length > 1 ? ` 외 ${state.links.length - 1}개` : ''}</a>` : ''}
      <div class="pbtns"><a class="pbtn main" data-open href="#">열기</a><button class="pbtn" type="button" data-copy>주소 복사</button><button class="pbtn" type="button" data-next>다음 링크</button><button class="pbtn sq" type="button" data-next aria-label="다음"><span class="ms">person_add</span></button></div>
    </div>`;
  } else if (st === 'window') {
    const w98 = state.skin === 'win98';
    const body = `<div class="pbody"><div class="pav">${av()}</div><div class="ptext"><h1 class="pname">${esc(name)} <span style="opacity:.6;font-weight:400">${esc(p.handle)}</span></h1><p class="prole">${esc(p.role || '')}</p><p class="pbio">${esc(p.bio || '')}</p></div></div>`;
    html = w98
      ? `<div class="pcard p-window w98" style="--pc:${pc};${styleVars}"><div class="w98-title"><span class="ms">badge</span><span class="w98-name">${esc(name)} - 프로필</span><span class="w98-btns"><i>?</i><i>✕</i></span></div>${body}<div class="w98-ok"><i data-open>OK</i><i data-copy>Copy</i></div></div>`
      : `<div class="pcard p-window np" style="--pc:${pc};${styleVars}"><div class="np-title"><span class="ms np-ico">badge</span><span class="np-name">${esc(name)} - 프로필</span><span class="np-btns"><i class="min"></i><i class="max"></i><i class="cls">✕</i></span></div><div class="np-menu"><span>파일</span><span>편집</span><span>보기</span><span>도움말</span></div>${body}</div>`;
  } else if (st === 'idcard') {
    const rows = parseFields(p.fields).map(([k, v]) => `<div class="tr"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('');
    html = `<div class="pcard p-idcard" style="--pc:${pc};${styleVars}">
      <div class="band"><div class="lgwrap">${logo}<span class="lg">${esc(p.brand || '')}</span></div></div>
      <div class="main"><div class="photo"><div class="pav">${av()}</div><div class="barcode"></div><span class="cap">IDENTITY CARD</span></div>
      <div class="tbl"><p class="idno" data-no="${esc(p.idNo || '')}"></p>${rows}</div></div>
    </div>`;
  } else if (st === 'cyber') {
    const pips = (p.stats || []).filter((x) => x && (x.v || x.l)).map((x) => { const n = parseFloat(x.v); const on = isNaN(n) ? 10 : Math.max(1, Math.min(10, n > 10 ? 10 : Math.round(n))); return `<div class="pip"><b>${esc(x.l || x.v)}</b>${Array.from({ length: 10 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>`; }).join('');
    const ups = state.links.slice(0, 3).map((l, i) => `<div class="up"><span>${esc(linkTitle(l))}</span><small>${esc(hostOf(l))}</small><a class="cy-btn" href="#" data-golink="${i}">Open</a></div>`).join('');
    /* 사이버 카드 네온 · 글자 — 스킨 네온과 따로. 흐린 빛(--cy-dim)은 카드 안에서 다시 계산 */
    const cyVars = cv('--cy', PC.cyNeon) + cv('--accent', PC.cyNeon) + (ok(PC.cyNeon) ? `--cy-dim:color-mix(in srgb, ${PC.cyNeon} 35%, transparent);` : '') + cv('--fg', PC.cyInk);
    html = `<div class="pcard p-cyber hud" style="--pc:${pc};${styleVars}${cyVars}"><span class="hud-line"></span><span class="hud-line b"></span>
      <div class="left"><div class="pav">${av()}</div>${pips ? `<div class="pips">${pips}</div>` : ''}</div>
      <div class="right">
        <h1 class="pname">${esc(name)}</h1>
        ${p.bio ? `<p class="pbio">"${esc(p.bio)}"</p>` : ''}
        <div class="row"><a class="cy-btn" data-open href="#">Open link</a><span class="price">${esc(p.handle || '')}</span></div>
        ${ups ? `<div class="ups"><h4>Available links</h4>${ups}</div>` : ''}
      </div>
    </div>`;
  } else if (['mini', 'bare', 'photo', 'type'].includes(st)) {
    /* 새 카드 넷 — 미니 알약 · 카드 없이 · 사진 꽉 채운 카드 · 이름 크게 */
    const sub = [p.handle && p.handle !== name ? p.handle : '', p.role].filter(Boolean).map(esc).join(' · ');
    const share = '<button class="share" type="button" data-copy aria-label="주소 복사"><span class="ms">ios_share</span></button>';
    const hd = p.handle && p.handle !== name ? `<p class="phandle">${esc(p.handle)}</p>` : '';
    if (st === 'mini') html = `<div class="pcard p-mini" style="--pc:${pc}"><div class="pav">${av()}</div><div class="pt"><h1 class="pname">${esc(name)}</h1>${sub ? `<p class="psub">${sub}</p>` : ''}</div>${share}</div>`;
    else if (st === 'bare') html = `<div class="pcard p-bare" style="--pc:${pc}"><div class="pav">${av()}</div><h1 class="pname">${esc(name)}</h1>${hd}${p.role ? `<p class="prole">${esc(p.role)}</p>` : ''}${p.bio ? `<p class="pbio">${esc(p.bio)}</p>` : ''}</div>`;
    else if (st === 'photo') {
      const cover = safeImg(p.cover), cy = Number.isFinite(+p.coverY) ? +p.coverY : 50;
      html = `<div class="pcard p-photo${cover ? ' has-cover' : ''}" style="--pc:${pc};--pc-soft:${shade(pc, 0.55)}${cover ? `;background-image:url('${esc(cover)}');background-position:50% ${cy}%` : ''}">${share}<div class="pin"><div class="pav">${av()}</div><div class="pt"><h1 class="pname">${esc(name)}</h1>${sub ? `<p class="psub">${sub}</p>` : ''}</div></div></div>`;
    } else {
      const tl = String(p.tags || '').split(',').map((x) => x.trim()).filter(Boolean).map(esc).join(' · ');
      html = `<div class="pcard p-type" style="--pc:${pc}"><div class="ptop"><span>${esc(p.handle || '')}</span><div class="pav">${av()}</div></div><h1 class="pname">${esc(name)}</h1><i class="pline"></i><div class="pbot"><b>${esc(p.role || '')}</b><span>${tl}</span></div>${p.bio ? `<p class="pbio">${esc(p.bio)}</p>` : ''}</div>`;
    }
  } else if (st === 'pass') {
    const fl = parseFields(p.fields).slice(0, 4);
    const stripHex = ok(PC.passTag) ? PC.passTag : '#1c1c1c';
    const lum = [1, 3, 5].map((i) => parseInt(stripHex.slice(i, i + 2), 16)).reduce((a, v, k) => a + v * [0.299, 0.587, 0.114][k], 0);
    const stripInk = lum > 150 ? '#111111' : '#e8e8e6';
    const brand = p.brand || name || '';
    html = `<div class="pcard p-pass${PC.passPhoto === 'mono' ? ' mono' : ''}" style="--pc:${pc};${styleVars}--strip-ink:${stripInk}">
      <div class="dots"></div>
      <div class="brand">${logo}${esc(brand)}</div>
      <div class="body">
        <div class="pav">${av()}</div>
        <div class="right">
          <div class="lbl">Call sign</div><div class="big">${esc(p.handle || name)}</div>
          <div class="lbl">Title</div><div class="mid">${esc(p.role || name)}</div>
          ${fl.length ? `<div class="grid">${fl.map(([k, v]) => `<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>` : ''}
          <div class="fine"><i></i><span>[${esc(p.idNo || 'ID')}] / ACTIVE<br>Adherence to operational directives required</span></div>
          <div class="idline">Operator ID card</div>
        </div>
      </div>
      <div class="strip"><div class="bars"></div><div><b>${esc(brand)}</b><span>${esc(String(p.tags || '').split(',').map((x) => x.trim()).filter(Boolean).join(' / ') || 'Global operations')}</span></div><div style="display:flex;align-items:center;gap:8px"><small>This credential remains the property of ${esc(brand)} and must be surrendered upon request by authorized personnel</small><div class="qr"></div></div></div>
    </div>`;
  }
  /* 이름 · 소제목 · 더 적은 칸 글자색(profile.pc.nameC · subC · xtraC) — 정한 것만 카드에 변수 + 표시 class 로. 안 정하면 카드 제 색 그대로 */
  /* + 사진 테두리(av-line · av-grad · av-glit) · 모양(av-sq) — 테두리 색(avRingC)을 고르면 그 색으로, 아니면 기본 무지개 */
  const tc = (ok(PC.nameC) ? ' nc' : '') + (ok(PC.subC) ? ' sc' : '') + (ok(PC.xtraC) ? ' xc' : '') + (PC.avRing ? ' av-' + PC.avRing : '') + (PC.avShape === 'sq' ? ' av-sq' : '');
  const ringVars = PC.avRing ? cv('--avc', PC.avRingC) + (ok(PC.avRingC) ? `--avg:${PC.avRingC},${shade(PC.avRingC, 0.55)},${PC.avRingC};` : '') : '';
  if (tc) html = html.replace('class="pcard ', `class="pcard${tc} `).replace('style="--pc:', `style="${cv('--pname-c', PC.nameC)}${cv('--psub-c', PC.subC)}${cv('--pxtra-c', PC.xtraC)}${ringVars}--pc:`);
  const box = gid('profile');
  box.innerHTML = html;
  box.className = `profile ${state.profileSize || 'sm'}`;
  renderExtra(st);
  renderTilt();
  renderBubble();
  gid('foot').textContent = p.footer || '';
  renderSns();
  renderGlow();
}

/* ===== 카드에 더 적기 — 고정 글 · 정보 칸 · 자유 칸. 접어 두면 카드는 지금 모습 그대로 + 아래 「⌄」 하나, 누르면 아래로 펼쳐요 =====
   글래스 · 인스타 · 창 · 카드 없이 · 이름 크게는 카드 안 맨 아래에, 나머지(미니 · 사진 · 사이버 · 학생증 · 출입증)는 카드 바로 밑 유리 판에.
   학생증 · 출입증은 카드 안에 이미 「항목」 칸이 있어서 정보 칸은 다시 안 그려요. 넓은 화면 양옆 배치에선 늘 펼쳐요(CSS).
   자유 CSS 고리: .pxtra · .px-pin · .px-info · .px-sec · .px-h · .px-t · .px-more · .pxwrap */
const PX_IN = ['glass', 'insta', 'window', 'bare', 'type'];
let pxOpen = false, pxFlip = false;
function extraParts(p, st) {
  const pin = String(p.pin || '').trim();
  const info = ['idcard', 'pass'].includes(st) ? [] : parseFields(p.fields).slice(0, INFO_MAX);
  const secs = (p.secs || []).map((x) => ({ h: String(x.h || '').trim(), t: String(x.t || '').trim() })).filter((x) => x.h || x.t).slice(0, SECS_MAX);
  return { pin, info, secs, any: !!(pin || info.length || secs.length) };
}
function renderExtra(st) {
  const box = gid('profile'), p = state.profile, card = box.querySelector('.pcard');
  const x = extraParts(p, st);
  box.classList.remove('px-fold', 'px-open', 'px-out', 'px-flipmode', 'px-flipped');
  if (!FLAGS.struct || !x.any || !card) return;
  const fold = p.fold === '';
  const body = `<div class="pxtra" id="pxtra">${x.pin ? `<p class="px-pin"><span class="ms">push_pin</span><span>${esc(x.pin)}</span></p>` : ''}`
    + (x.info.length ? `<dl class="px-info">${x.info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '')
    + x.secs.map((c) => `<section class="px-sec">${c.h ? `<p class="px-h">${esc(c.h)}</p>` : ''}${c.t ? `<p class="px-t">${esc(c.t)}</p>` : ''}</section>`).join('') + '</div>';
  if (p.fold === 'flip') {
    /* 뒤집기 — 칸들은 카드 뒷면(.pback)에. 앞면은 그대로 두고(높이도 그대로 — 뒷면은 그 안에서 스크롤) 오른쪽 아래 「↻」 · 가끔 빛이 스쳐요 */
    card.insertAdjacentHTML('beforeend', `<span class="px-shine" aria-hidden="true"></span><div class="pback" id="pback">${body}</div><button class="px-flip" type="button" aria-controls="pback" aria-pressed="${pxFlip}" aria-label="${pxFlip ? '앞면 보기' : '뒷면 보기'}">↻</button>`);
    box.classList.add('px-flipmode'); box.classList.toggle('px-flipped', pxFlip);
    return;
  }
  const btn = fold ? `<button class="px-more" type="button" aria-controls="pxtra" aria-expanded="${pxOpen}" aria-label="${pxOpen ? '접기' : '프로필 더 보기'}"><span class="ms">keyboard_arrow_down</span></button>` : '';
  if (PX_IN.includes(st)) { const ok = card.querySelector('.w98-ok'); (ok ? ok : card).insertAdjacentHTML(ok ? 'beforebegin' : 'beforeend', body + btn); }
  else { const xc = card.style.getPropertyValue('--pxtra-c').trim(); card.insertAdjacentHTML('afterend', `<div class="pxwrap"${HEX.test(xc) ? ` style="--pxtra-c:${xc}"` : ''}>${body}${btn}</div>`); box.classList.add('px-out'); }   // 카드 아래로 나온 칸은 카드의 글자색 변수를 못 물려받아서 같이
  if (fold) box.classList.add(pxOpen ? 'px-open' : 'px-fold');
}
function togglePx() {
  pxOpen = !pxOpen;
  const box = gid('profile'), b = box.querySelector('.px-more');
  box.classList.toggle('px-open', pxOpen); box.classList.toggle('px-fold', !pxOpen);
  if (b) { b.setAttribute('aria-expanded', String(pxOpen)); b.setAttribute('aria-label', pxOpen ? '접기' : '프로필 더 보기'); }
  placeBubble(); sideFit();
}
/* 카드 뒤집기 — 반쯤(90°) 돌았을 때 앞 · 뒤를 바꾸고 나머지 반을 돌아와요. 3D 앞뒤 면을 따로 두지 않아 카드 모양(스킨 · 자유 CSS)이 그대로예요 */
function flipPx() {
  const box = gid('profile'), card = box && box.querySelector('.pcard'); if (!card || card.dataset.flipping) return;
  const swap = () => {
    pxFlip = !pxFlip; box.classList.toggle('px-flipped', pxFlip);
    const b = box.querySelector('.px-flip'); if (b) { b.setAttribute('aria-pressed', String(pxFlip)); b.setAttribute('aria-label', pxFlip ? '앞면 보기' : '뒷면 보기'); }
    const pb = box.querySelector('.pback'); if (pb) pb.scrollTop = 0;
  };
  if (REDUCED() || !card.animate) { swap(); return; }
  card.dataset.flipping = '1';
  const P = 'perspective(1000px) ';
  card.animate([{ transform: P + 'rotateY(0deg)' }, { transform: P + 'rotateY(90deg)' }], { duration: 170, easing: 'ease-in' }).onfinish = () => {
    swap();
    card.animate([{ transform: P + 'rotateY(-90deg)' }, { transform: P + 'rotateY(0deg)' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => { delete card.dataset.flipping; };
  };
}
/* 카드 기울기 · 홀로그램(controls.tilt) — 마우스(폰은 기울기 센서 · 끌기)를 따라 카드가 살짝 기울고, 빛 한 점이 따라와요. 'holo' 면 카드 바탕에 무지개 빛 띠까지.
   빛 판(.pt-holo)은 카드 맨 앞에 깔고, 제자리(static)에 있던 칸들만 .pt-up 으로 그 위에 올려요 — 글씨 · 사진은 빛에 안 덮이게. 동작 줄이기면 기울지 않아요.
   자유 CSS 고리: #profile.pt-tilt · .pt-light · .pt-holo-on · .pt-holo · .pt-glare, 변수 --pt-rx · --pt-ry(기울기) · --pt-gx · --pt-gy(빛 자리) */
function renderTilt() {
  const box = gid('profile'), card = box && box.querySelector('.pcard'), k = state.controls.tilt;
  box.classList.remove('pt-tilt', 'pt-light', 'pt-holo-on');
  if (!k || !card) return;
  box.classList.add('pt-tilt', k === 'holo' ? 'pt-holo-on' : 'pt-light');
  if (card.classList.contains('p-bare')) { tiltTo(box, 0, 0); tiltWire(); return; }   // 카드 없이 — 바탕이 없으니 빛 판 없이 기울기만
  [...card.children].forEach((c) => { if (getComputedStyle(c).position === 'static') c.classList.add('pt-up'); });
  card.insertAdjacentHTML('afterbegin', '<span class="pt-holo" aria-hidden="true"></span>');
  card.insertAdjacentHTML('beforeend', '<span class="pt-glare" aria-hidden="true"></span>');
  tiltTo(box, 0, 0);
  tiltWire();
}
/* x · y 는 -1 ~ 1 (오른쪽 · 아래가 +) */
function tiltTo(box, x, y) {
  x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
  const v = { '--pt-rx': (x * 14).toFixed(2) + 'deg', '--pt-ry': (-y * 11).toFixed(2) + 'deg', '--pt-gx': (50 + x * 45).toFixed(1) + '%', '--pt-gy': (50 + y * 45).toFixed(1) + '%', '--pt-px': (50 + x * 50).toFixed(1) + '%', '--pt-py': (50 + y * 50).toFixed(1) + '%' };
  for (const n in v) box.style.setProperty(n, v[n]);
}
let tiltOn = false, tiltRaf = 0, tiltBase = null;
function tiltWire() {
  if (tiltOn) return; tiltOn = true;
  const box = gid('profile');
  const live = () => state.controls.tilt && !REDUCED();
  const at = (x, y) => { if (tiltRaf) cancelAnimationFrame(tiltRaf); tiltRaf = requestAnimationFrame(() => { tiltRaf = 0; tiltTo(box, x, y); }); };
  const fromPointer = (e) => {
    const card = box.querySelector('.pcard'); if (!card || !live()) return;
    const r = card.getBoundingClientRect(); if (!r.width) return;
    box.classList.add('pt-live');
    at(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const rest = () => { box.classList.remove('pt-live'); if (state.controls.tilt) at(0, 0); };
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) fromPointer(e); });
  box.addEventListener('pointerleave', rest);
  box.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') rest(); });
  box.addEventListener('pointercancel', rest);
  /* 폰 — 기울기 센서. 아이폰은 한 번 허락을 받아야 해서 카드를 처음 누를 때 물어요(거절하면 끌 때만 기울어요) */
  const orient = (e) => {
    if (!live() || e.gamma == null || e.beta == null) return;
    if (!tiltBase) tiltBase = e.beta;
    box.classList.add('pt-live');
    at(e.gamma / 30, (e.beta - tiltBase) / 30);
  };
  let asked = false;
  const listen = () => addEventListener('deviceorientation', orient);
  if (typeof DeviceOrientationEvent !== 'undefined') {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      box.addEventListener('pointerdown', () => {
        if (asked || !state.controls.tilt) return; asked = true;
        DeviceOrientationEvent.requestPermission().then((r) => { if (r === 'granted') listen(); }).catch(() => { });
      });
    } else if (matchMedia('(hover: none)').matches) listen();
  }
}
/* 링크 누를 때 효과(controls.lfx) — 효과가 화면을 덮은 뒤 새 탭으로 열고, 덮개는 걷어요. 새 탭이 막히면 이 탭에서 열어요 */
function openFx(e, a) {
  const k = state.controls.lfx, url = a.href;
  const fx = document.createElement('div'); fx.className = 'lfx lfx-' + k; fx.setAttribute('aria-hidden', 'true');
  const r = a.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
  const tEl = a.closest('[style*="--tint"]') || a.querySelector('[style*="--tint"]') || (a.closest('#now') || a).querySelector('[style*="--tint"]') || a, tint = (getComputedStyle(tEl).getPropertyValue('--tint-light') || '').trim();   // 그 링크 카드 색(옅은 쪽)
  const title = (a.querySelector('.title, .lb-t b, .vtitle') || (a.closest('#now') || a).querySelector('.title') || {}).textContent || a.textContent || '';
  let host = ''; try { host = new URL(url).host.replace(/^www\./, ''); } catch (err) { }
  if (tint) fx.style.setProperty('--fx', tint);
  fx.innerHTML = (k === 'curtain' ? '<i></i><i></i>' : '') + `<p class="lfx-to"><b></b><small></small></p>`;
  fx.querySelector('b').textContent = title.trim().slice(0, 40); fx.querySelector('small').textContent = host;
  const W = innerWidth, H = innerHeight, R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  document.body.appendChild(fx);
  const T = 380, ez = 'cubic-bezier(.55,0,.25,1)';
  if (k === 'ripple') fx.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], { duration: T, easing: ez, fill: 'both' });
  else if (k === 'zoom') fx.animate([{ clipPath: `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round 14px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: T, easing: ez, fill: 'both' });
  else if (k === 'curtain') fx.querySelectorAll('i').forEach((el) => el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: T, easing: ez, fill: 'both' }));
  else fx.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T, easing: 'ease-out', fill: 'both' });
  const to = fx.querySelector('.lfx-to'); to.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: T - 120, fill: 'both' });
  setTimeout(() => {
    const w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (err) { } } else { location.href = url; return; }
    setTimeout(() => { fx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => fx.remove(); }, 200);
  }, T + 140);
}
/* 양옆 배치 — 프로필이 화면보다 길면 따라오지(sticky) 않게: 안 그러면 카드 아래쪽이 끝까지 안 보여요 */
function sideFit() {
  const box = gid('profile'); if (!box) return;
  box.classList.toggle('side-tall', document.body.classList.contains('lay-side') && box.offsetHeight > innerHeight - 56);
}

/* ===== 링크 카드 (스킨별 마크업) ===== */
function npTitle(l) {
  const ic = esc(isLocked(l) ? 'lock' : icon(l.icon));
  return `<div class="np-title"><span class="ms np-ico tinted">${ic}</span><span class="np-name">${esc(linkTitle(l))} - 메모장</span><span class="np-btns"><i class="min"></i><i class="max"></i><i class="cls">✕</i></span></div>`;
}
/* 사진 맞추기(확대 · 위치) 의 <img> style — 숫자만 들어가요(normalize 가 잘라 둠).
   확대는 transform 이라 감싼 칸이 overflow:hidden 이어야 칸 안에 머물러요 — 자유 CSS 가 그걸 풀면(장식 ::after 를 밖으로 내려고 흔히) 사진이 칸 밖으로 커져 보였어요.
   그래서 사진 스스로 원래 자리만 남기고 잘라요(clip-path 는 확대 전 좌표라, 확대 뒤 원래 상자에 맞는 만큼을 기준점 비율대로 안쪽으로) */
function zoomSt(x, y, z) {
  const base = `object-position:${x}% ${y}%;transform-origin:${x}% ${y}%`;
  if (z === 1) return base;
  const k = (1 - 1 / z) * 100, f = (v) => +v.toFixed(3);
  return `${base};transform:scale(${z});clip-path:inset(${f(y * k / 100)}% ${f((100 - x) * k / 100)}% ${f((100 - y) * k / 100)}% ${f(x * k / 100)}%)`;
}
/* 링크 이미지 — 확대 · 위치를 맞춘 <img> */
function linkImg(l, img) {
  const x = Number.isFinite(+l.ix) ? +l.ix : 50, y = Number.isFinite(+l.iy) ? +l.iy : 50, z = +l.iz || 1;
  return `<img src="${esc(img)}" alt="" style="${zoomSt(x, y, z)}">`;
}
/* 한 페이지 — 블록마다 카드 한 장, 링크는 그 안에 줄로. 주소가 이상한 링크는 눌러도 안 열려요 */
/* 블록 접기(v112) — 이름 있는 블록은 이름을 눌러 접고 펴요. 주인이 「접어 두기」 한 블록(bf)은 접힌 채로 시작. 방문자가 바꾼 건 이 방문 동안만 기억 */
const foldSt = new Map();
const LBX_MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], LBX_DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
function buildBlocks() {
  const box = gid('blocks'); if (!box) return;
  if (!state.links.length) { box.innerHTML = `<div class="lb-card lb-empty"><p>아직 링크가 없습니다.</p></div>`; return; }
  /* 영수증 · 탑승권 모양의 헤더 · 꼬리 — 늘 그려 두고 CSS(body.lbs-receipt · .lbs-board)가 그 모양일 때만 보여 줘요. 글자는 전부 프로필 · 링크에서 */
  const p = state.profile, d = new Date(), z = (n) => String(n).padStart(2, '0'), nm = p.name || p.handle || '', hdl = String(p.handle || '').trim();
  const no = z(((hdl || nm).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7) + 1000) % 10000).padStart(4, '0');
  const av = state.controls.lbxAv && safeImg(p.avatar) ? `<span class="lbx-av"><img src="${esc(safeImg(p.avatar))}" alt="" draggable="false"></span>` : '';
  const blocks = blocksOf(state.links), n = state.links.length;
  const hd = `<div class="lbx-hd">${av}<b class="lbx-nm">${esc(nm)}</b><span class="lbx-sub">${esc([hdl && hdl !== nm ? hdl : '', p.bio].filter(Boolean).join(' · '))}</span>
    <span class="lbx-meta"><i>${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())} ${LBX_DOW[d.getDay()]}</i><i>NO.${no}</i></span>
    <span class="lbx-rt"><b>ME</b><u></u><b>YOU</b></span>
    <span class="lbx-inf"><i><small>PASSENGER</small>${esc(nm)}</i><i><small>HANDLE</small>${esc(hdl || '—')}</i><i><small>DATE</small>${z(d.getDate())} ${LBX_MON[d.getMonth()]}</i><i><small>GATE</small>G1${n > 1 ? '–G' + n : ''}</i><i><small>FLIGHT</small>LL ${no}</i><i><small>SEAT</small>${z(d.getDate() % 30 + 1)}A</i></span>
    <span class="lbx-stp" aria-hidden="true">OPEN</span></div>`;
  const ft = `<div class="lbx-ft"><span class="lbx-tot"><b>TOTAL</b><b>${n} LINK${n > 1 ? 'S' : ''}</b></span><span class="lbx-bar" aria-hidden="true"></span><span class="lbx-th">THANK YOU FOR VISITING ✦</span></div>`;
  box.innerHTML = hd + blocks.map((b, bi) => {
    const sl = sealed(b), ttl = b.title || (sl ? LKB : ''), key = bi + ':' + b.title, fold = sl || (b.title ? (foldSt.has(key) ? foldSt.get(key) : b.fold) : false);
    return `<section class="lblock${fold ? ' fold' : ''}${sl ? ' lkb' : ''}">${ttl ? `<button type="button" class="lb-title" data-fold="${esc(key)}"${sl ? ` data-lkb="${bi}"` : ''} data-n="${sl ? '' : b.items.length}" aria-expanded="${fold ? 'false' : 'true'}" title="${sl ? '비밀번호를 넣어야 열립니다' : '눌러서 접기 · 펴기'}">${esc(ttl)}${vLk(b)}</button>` : ''}<div class="lb-card">${(sl ? [] : b.items).map((i) => {
    const l = state.links[i], lk = isLocked(l), url = safeUrl(linkUrl(l)), img = safeImg(l.image), sub = l.desc || hostOf(l);
    return `<a class="lb-row${url ? '' : ' bad'}${lk ? ' lk' : ''}" href="${esc(url || '#')}" target="_blank" rel="noopener" style="${tintVars(l.tint)}" data-li="${i}"><span class="lb-ic">${img ? linkImg(l, img) : `<span class="ms">${esc(icon(l.icon))}</span>`}</span><span class="lb-t"><b>${esc(linkTitle(l))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="ms lb-go">${lk ? 'lock' : 'arrow_outward'}</span></a>`;
  }).join('')}</div></section>`; }).join('') + ft;
}
/* ===== 세로 목록의 블록 (v121 · controls.vblk) — 바퀴에 올릴 것(wheel)을 블록에 맞춰 골라요. 링크는 번호, 구분 줄은 { h: 블록 번호 }
   tab · step: 고른 블록(vCur)의 링크만 바퀴에, 바퀴 위에 탭 줄 · 넘김 줄(#vbar). line: 블록마다 구분 줄이 바퀴 안에 끼고, 누르면 그 블록이 접혀요 ===== */
let vCur = -1, vheads = [], vbarSig = '';
/* 잠긴 블록(v123) — 블록 잠금(bk)이 걸려 있고 아직 안 열린 블록. 탭 · 구분 줄 · 블록 이름을 누르면 비밀번호를 묻고, 맞으면 블록의 링크가 한꺼번에 열려요 */
const sealed = (b) => !!(b && b.lock && b.items.some((i) => isLocked(state.links[i])));
const LKB = '잠긴 블록';
const vFold = new Map();
const vMode = () => (isStack() && state.skin !== 'pager' ? (state.controls.vblk || '') : '');
const vName = (b, bi) => b.title || String(bi + 1);
const vLk = (b) => (sealed(b) ? '<span class="ms vlk" aria-label="잠김">lock</span>' : '');
const vKey = (b, bi) => bi + ':' + b.title;
const vFolded = (b, bi) => sealed(b) || (vFold.has(vKey(b, bi)) ? vFold.get(vKey(b, bi)) : b.fold);
function vBlocks() { const m = vMode(); if (!m) return null; const bl = blocksOf(state.links); return bl.length > 1 ? bl : null; }
function wheelOf() {
  const bl = vBlocks(), all = () => state.links.map((_, i) => i);
  if (!bl) return all();
  let at = Math.max(0, bl.findIndex((b) => b.items.includes(active)));
  if (sealed(bl[at])) { const o = bl.findIndex((b) => !sealed(b)); if (o < 0) return all(); at = o; active = bl[o].items[0]; }   // 잠긴 블록엔 못 들어감 — 전부 잠겼으면 예전처럼 링크마다
  if (vMode() === 'line') {
    if (vFolded(bl[at], at)) vFold.set(vKey(bl[at], at), false);   // 지금 보는 링크의 블록은 늘 펴 둠
    const out = []; bl.forEach((b, bi) => { out.push({ h: bi }); if (!vFolded(b, bi)) out.push(...b.items); });
    return out;
  }
  if (vCur < 0 || vCur >= bl.length || !bl[vCur].items.includes(active)) vCur = at;
  return bl[vCur].items.slice();
}
const wheelLinks = () => wheelOf().filter((x) => typeof x === 'number');
/* 옆 링크로 — 바퀴에 올라 있는 링크 안에서 돌아요 */
function stepActive(d) { const w = wheelLinks(); if (!w.length) return; const p = Math.max(0, w.indexOf(active)); setActive(w[(p + d + w.length) % w.length]); }
function vGoBlock(bi) { const bl = vBlocks(); if (!bl) return; bi = (bi + bl.length) % bl.length; if (sealed(bl[bi])) { askBlock(bi, () => vGoBlock(bi)); return; } const it = bl[bi].items, f = it.find((i) => state.links[i].first); vCur = bi; active = f !== undefined ? f : it[0]; sizeStage(); layout(); }
function vToggle(bi) {
  const bl = vBlocks(); if (!bl || !bl[bi]) return;
  if (sealed(bl[bi])) { askBlock(bi, () => { const b2 = vBlocks(); if (!b2 || !b2[bi]) return; vFold.set(vKey(b2[bi], bi), false); active = b2[bi].items[0]; sizeStage(); layout(); }); return; }
  const fold = !vFolded(bl[bi], bi);
  if (fold && bl[bi].items.includes(active)) {   // 보고 있는 블록을 접으면 가까운 다른 블록의 링크로 — 펼쳐진 데가 없으면 접지 않음
    const open = bl.map((b, i) => i).filter((i) => i !== bi && !vFolded(bl[i], i)); if (!open.length) return;
    const to = open.reduce((a, i) => (Math.abs(i - bi) < Math.abs(a - bi) ? i : a), open[0]); active = bl[to].items[to < bi ? bl[to].items.length - 1 : 0];
  }
  vFold.set(vKey(bl[bi], bi), fold); sizeStage(); layout();
}
function renderVbar() {
  const bar = gid('vbar'); if (!bar) return;
  const bl = vBlocks(), m = vMode();
  if (!bl || m === 'line') { if (!bar.hidden) { bar.hidden = true; bar.innerHTML = ''; vbarSig = ''; } return; }
  wheelOf();   // vCur 를 지금 링크에 맞춤
  const sig = m + '|' + vCur + '|' + bl.map((b) => b.title + (sealed(b) ? '*' : '')).join('\u0001'); if (sig === vbarSig && !bar.hidden) return; vbarSig = sig;
  bar.hidden = false; bar.className = 'vbar vbar-' + m;
  bar.innerHTML = m === 'tab'
    ? bl.map((b, bi) => `<button type="button" data-vb="${bi}" class="${bi === vCur ? 'is-on' : ''}" aria-pressed="${bi === vCur}">${esc(vName(b, bi))}${vLk(b)}</button>`).join('')
    : `<button type="button" class="vb-ar" data-vbs="-1" aria-label="이전 블록">‹</button><span class="vb-n"><b>${esc(vName(bl[vCur], vCur))}</b><small>${vCur + 1} / ${bl.length}</small></span><button type="button" class="vb-ar" data-vbs="1" aria-label="다음 블록">›</button>`;
}
function sizeStage() {
  const stack = isStack(), sk = SKIN[state.skin] || SKIN.glass, extra = stack ? sk.extra : 0;
  /* 세로 바퀴: 실제로 위 · 아래에 놓이는 장수만큼만 무대를 쓰고 축(--axis)을 그 사이에 — 카드가 적을 때 위가 비어 시작이 낮아 보이지 않게 */
  const nL = stack ? wheelOf().length : state.links.length, above = Math.min(STACK.visible, Math.floor(Math.max(0, nL - 1) / 2)), below = Math.min(STACK.visible, Math.ceil(Math.max(0, nL - 1) / 2)), pad = 22;
  stage.style.setProperty('--axis', (pad + above * sk.gap) + 'px');
  stage.style.height = stack && state.skin !== 'pager' ? `${pad * 2 + (above + below) * sk.gap + sk.rowH + extra}px` : '';
}
function build() {
  buildBlocks();
  stage.innerHTML = ''; dots.innerHTML = '';
  const stack = isStack();
  stage.classList.toggle('vertical', stack);
  gid('controls').classList.toggle('vertical', stack);
  const sk = SKIN[state.skin] || SKIN.glass;
  const extra = stack ? sk.extra : 0;
  stage.style.setProperty('--extra', extra + 'px'); stage.style.setProperty('--x-extra', sk.extra + 'px'); stage.style.setProperty('--row-h', sk.rowH + 'px');
  active = Math.min(active, Math.max(0, state.links.length - 1)); sizeStage();
  stage.classList.toggle('pagerdev', state.skin === 'pager');
  if (state.skin === 'pager') {
    stage.classList.remove('vertical'); stage.style.height = '';
    const d = new Date(), hh = d.getHours() % 12 || 12, mm = String(d.getMinutes()).padStart(2, '0');
    stage.innerHTML = `
      <div class="pgdev">
        <div class="pg-mk"><span class="ms">motion_photos_on</span>${esc(state.profile.handle || state.profile.name || 'pager')}</div>
        <div class="pg-bezel"><div class="pg-screen">
          <div class="pg-stat"><span class="ms">schedule</span><span>${hh}:${mm}<small>${d.getHours() < 12 ? 'A' : 'P'}</small></span><span class="sp"></span><span class="ms">volume_up</span><span class="ms">notifications</span><span class="ms">lock</span><span class="ms">play_arrow</span></div>
          <a class="pg-line" id="pgLine" href="#" target="_blank" rel="noopener"></a>
        </div></div>
        <div class="pg-keys2">
          <button class="pg-k" type="button" id="pgPrev" aria-label="이전"><span class="ms">fiber_manual_record</span></button>
          <button class="pg-k" type="button" id="pgNext" aria-label="다음"><span class="ms">play_arrow</span></button>
          <a class="pg-go" id="pgGo" href="#" target="_blank" rel="noopener" aria-label="열기"><i></i></a>
        </div>
        <div class="pg-logo"><span><b>LINK</b><i>line</i></span></div>
      </div>`;
    gid('pgPrev').addEventListener('click', () => stepActive(-1));
    gid('pgNext').addEventListener('click', () => stepActive(1));
    gid('pgLine').addEventListener('click', (e) => { if (dragMoved) { e.preventDefault(); return; } if (!safeUrl(linkUrl(state.links[active]))) { e.preventDefault(); if (isLocked(state.links[active])) openLocked(active); } });
    gid('pgGo').addEventListener('click', (e) => { if (!safeUrl(linkUrl(state.links[active]))) { e.preventDefault(); if (isLocked(state.links[active])) openLocked(active); } });
    cards = [];
  } else {
    cards = state.links.map((l, i) => {
      const a = document.createElement('a');
      const skin = state.skin || 'glass';
      const cls = { notepad: 'np', win98: 'w98', terminal: 'tm', pager: 'pg', cyber: 'cy' }[skin] || '';
      const lk = isLocked(l), url = safeUrl(linkUrl(l)), img = safeImg(l.image), icV = esc(icon(l.icon)), ic = lk ? 'lock' : icV, tt = linkTitle(l);   // 잠겨도 사진 · 큰 아이콘은 그대로, 작은 아이콘 자리만 자물쇠
      a.className = (stack ? 'vcard' : 'card') + (cls ? ` ${cls}` : '') + (stack && cls && sk.extra ? ' xp' : '') + (lk ? ' lk' : '');
      a.href = url || '#'; a.target = '_blank'; a.rel = 'noopener';
      a.style.cssText = tintVars(l.tint);
      a.setAttribute('aria-label', `${tt} — ${l.desc}`);
      const visual = img ? `<div class="visual">${linkImg(l, img)}</div>` : '';
      if (skin === 'win98') {
        const title = `<div class="w98-title"><span class="ms">${ic}</span><span class="w98-name">${esc(tt)}</span><span class="w98-btns"><i>?</i><i>✕</i></span></div>`;
        const body = (full) => `<div class="w98-body">${full ? visual : ''}<div class="w98-row"><span class="ms w98-ico">${ic}</span><div class="w98-text"><p>${esc(l.desc)}</p></div></div><div class="w98-field"><u>U</u>RL:<span>${esc(hostOf(l))}</span></div><div class="w98-ok"><i>OK</i><i>Cancel</i></div></div>`;
        a.innerHTML = title + body(!stack);
      } else if (skin === 'terminal') {
        const bar = `<div class="tm-bar"><i class="r"></i><i class="y"></i><i class="g"></i><span class="tm-name">${esc(tt)} — bash</span></div>`;
        a.innerHTML = stack
          ? `${bar}<div class="tm-body"><p class="tm-c"><span class="k">$</span> open ${esc(hostOf(l))}</p><p class="tm-c">${esc(l.desc)}<span class="caret"></span></p></div>`
          : `${bar}${visual}<div class="tm-body"><p class="tm-h">// ${esc(tt)} !</p><p class="tm-c"><span class="k">&lt;a href="</span>${esc(hostOf(l))}<span class="k">"&gt;</span>${esc(l.desc)}<span class="k">&lt;/a&gt;</span></p><p class="tm-c"><span class="k">$</span> open<span class="caret"></span></p></div>`;
      } else if (skin === 'cyber') {
        a.innerHTML = stack
          ? `<span class="vbadge"><span class="ms">${ic}</span></span><span class="vtitle">${esc(tt)}</span><span class="ms arrow">play_arrow</span>`
          : `<span class="hud-line"></span><span class="hud-line b"></span>
        <div class="visual">${img ? linkImg(l, img) : `<span class="ms big">${icV}</span>`}</div>
        <div class="meta"><div class="text"><p class="title">${esc(tt)}</p><p class="desc">${esc(l.desc)}</p></div><span class="cy-btn">${lk ? '<span class="ms">lock</span>' : 'Open'}</span></div>`;
      } else if (skin === 'notepad') {
        a.innerHTML = stack
          ? `${npTitle(l)}<div class="np-menu"><span>파일</span><span>편집</span><span>서식</span><span>보기</span><span>도움말</span></div><div class="np-body"><pre class="np-paper">${esc(l.desc)}\n${esc(hostOf(l))}<span class="caret"></span></pre><div class="np-scroll"></div></div>`
          : `${npTitle(l)}<div class="np-menu"><span>파일</span><span>편집</span><span>서식</span><span>보기</span><span>도움말</span></div>
            ${visual}
            <div class="meta"><pre class="np-paper">${img ? `<b>${esc(tt)}</b> ${esc(l.desc)}` : `<b>${esc(tt)}</b>\n\n${esc(l.desc)}\n${esc(hostOf(l))}`}<span class="caret"></span></pre><div class="np-scroll"></div></div>`;
      } else {
        a.innerHTML = stack
          ? `<span class="vbadge"><span class="ms">${ic}</span></span><span class="vtitle">${esc(tt)}</span>`
          : `
        <div class="visual">${img ? linkImg(l, img) : `<span class="orb"></span><span class="orb b"></span><span class="ms big">${icV}</span>`}</div>
        <div class="meta"><div class="text"><p class="title">${esc(tt)}</p><p class="desc">${esc(l.desc)}</p></div><span class="ms">${ic}</span></div>`;
      }
      /* 탭 규칙: 옆 카드 한 번 → 가운데로. 가운데 카드 한 번 → 링크 열기(새 탭). 끌었던 손가락이면 아무것도 안 함 */
      a.addEventListener('click', (e) => {
        if (dragMoved) { e.preventDefault(); return; }
        if (i !== active) { e.preventDefault(); setActive(i); return; }
        if (!url) { e.preventDefault(); if (lk) openLocked(i); }
      });
      stage.appendChild(a);
      return a;
    });
  }
  /* 구분 줄 — 블록마다 하나, 바퀴 안에 끼어요. 누르면 그 블록을 접고 펴요 */
  vheads = [];
  { const bl = vBlocks(); if (bl && vMode() === 'line') vheads = bl.map((b, bi) => {
    const h = document.createElement('button'); h.type = 'button'; h.className = 'vhead'; h.tabIndex = -1;
    h.innerHTML = `<span class="vh-t">${esc(vName(b, bi))}</span>${vLk(b)}<small class="vh-n">${b.items.length}</small>`;
    h.title = '눌러서 접기 · 펴기';
    h.addEventListener('click', (e) => { e.preventDefault(); if (dragMoved) return; vToggle(bi); });
    stage.appendChild(h); return h;
  }); }
  dotEls = state.links.map((_, i) => {
    const b = document.createElement('button');
    b.className = 'dot'; b.type = 'button'; b.setAttribute('aria-label', `${i + 1}번째 링크`); if (state.controls.dotStyle === 'num') b.textContent = i + 1;
    b.addEventListener('click', () => setActive(i));
    dots.appendChild(b); return b;
  });
}

function layout() {
  placeBubble(); sideFit();   // 폭이 바뀌면 아바타 자리도 바뀌어요
  const w = (cards[0] && cards[0].offsetWidth) || Math.min(200, innerWidth * 0.54);   // 아직 숨겨진 채 그리면 offsetWidth 가 0 — CSS 의 --card-w 와 같은 값으로
  const stack = isStack();
  if (stack) {
    /* 바퀴: 활성은 가운데(dd=0), 위(-)·아래(+)로 둥글게 늘어서고 visible 장 밖은 뒤로 숨어요. 끝에서 끝으로 돌아가는 카드는 전환 없이 자리를 옮겨요(가운데를 가로질러 날지 않게)
       v121: 바퀴에 올리는 건 wheelOf() — 블록을 나누면 고른 블록의 링크만, 또는 구분 줄(vheads)이 사이에 끼어요. 안 올라간 카드는 숨겨요(.vhide) */
    const W = wheelOf(), n = W.length, ap = Math.max(0, W.indexOf(active)), on = new Set(W.filter((x) => typeof x === 'number'));
    const bl = vBlocks(), sk = SKIN[state.skin] || SKIN.glass;
    cards.forEach((c, i) => { const hide = !on.has(i); c.classList.toggle('vhide', hide); if (hide) { c.classList.remove('is-active'); c.tabIndex = -1; delete c.dataset.dd; } });
    vheads.forEach((h, bi) => { h.classList.toggle('fold', !!(bl && bl[bi] && vFolded(bl[bi], bi))); h.setAttribute('aria-expanded', h.classList.contains('fold') ? 'false' : 'true'); });
    dotEls.forEach((d, i) => d.classList.toggle('vhide', !on.has(i)));
    W.forEach((e, p) => {
      const isH = typeof e !== 'number', c = isH ? vheads[e.h] : cards[e]; if (!c) return;
      const k = (p - ap + n) % n, dd = k > n / 2 ? k - n : k, add = Math.abs(dd);
      const extra = dd > 0 ? sk.extra : 0;
      const shown = add <= STACK.visible, slot = shown ? dd : Math.sign(dd) * (STACK.visible + 1);
      const prev = c.dataset.dd === undefined ? dd : +c.dataset.dd; c.dataset.dd = dd;
      if (Math.abs(dd - prev) > STACK.visible + 1) { c.style.transition = 'none'; void c.offsetWidth; }
      c.style.transform = `translateY(${slot * sk.gap + extra}px) translateZ(${-Math.min(add, STACK.visible + 1) * STACK.depth * (isH ? 0.45 : 1)}px) rotateX(${-Math.sign(slot) * STACK.angle * Math.min(Math.abs(slot), 1.4) * (isH ? 0.5 : 1)}deg) scale(${isH ? 1 : Math.max(0.6, 1 - Math.min(add, STACK.visible + 1) * STACK.scaleStep)})`;   // 구분 줄은 덜 눕히고 덜 물려서 멀리서도 읽히게
      c.style.opacity = shown ? Math.max(isH ? 0.72 : 0.12, 1 - add * STACK.fadeStep * (isH ? 0.5 : 1)) : 0;
      c.style.pointerEvents = shown ? '' : 'none';
      c.style.zIndex = 20 - add;
      if (!isH) { c.classList.toggle('is-active', dd === 0); c.tabIndex = dd === 0 ? 0 : -1; }
      if (c.style.transition) { void c.offsetWidth; c.style.transition = ''; }
    });
    renderVbar();
  } else cards.forEach((c, i) => {
    const d = i - active, ad = Math.abs(d), sign = Math.sign(d);
    {
      c.style.transform = `translateX(${d * w * LOOK.spacing}px) translateZ(${-ad * LOOK.depth}px) rotateY(${-sign * LOOK.angle * Math.min(ad, 1.4)}deg) scale(${Math.max(0.6, 1 - ad * LOOK.scaleStep)})`;
      c.style.opacity = ad > LOOK.visible ? 0 : Math.max(0.15, 1 - ad * LOOK.fadeStep);
      c.style.pointerEvents = ad > LOOK.visible ? 'none' : '';
    }
    c.style.zIndex = 20 - ad;
    c.classList.toggle('is-active', d === 0);
    c.tabIndex = d === 0 ? 0 : -1;
  });
  dotEls.forEach((b, i) => b.classList.toggle('is-active', i === active));
  const pgLine = gid('pgLine');
  if (pgLine && state.links[active]) {
    const l = state.links[active], url = safeUrl(linkUrl(l)) || '#';
    pgLine.innerHTML = `<span class="n">${active + 1}:</span><span class="ms">${esc(isLocked(l) ? 'lock' : icon(l.icon))}</span><span class="t">${esc(linkTitle(l))}</span>`;
    pgLine.href = url; pgLine.title = l.desc || '';
    gid('pgGo').href = url;
    pgLine.classList.remove('in'); void pgLine.offsetWidth; pgLine.classList.add('in');
  }
  const l = state.links[active];
  if (!l) { now.style.cssText = ''; now.innerHTML = `<div class="text"><p class="title">아직 링크가 없습니다</p><p class="url">${state.links.length ? '' : '편집에서 링크를 넣으면 여기에 표시됩니다.'}</p></div>`; return; }
  const lk = isLocked(l), url = safeUrl(linkUrl(l));
  now.style.cssText = tintVars(l.tint);
  now.classList.toggle('lk', lk);
  now.innerHTML = `
    <div class="badge"><span class="ms">${esc(lk ? 'lock' : icon(l.icon))}</span></div>
    <div class="text"><p class="title">${esc(linkTitle(l))}</p><p class="url">${[l.desc ? `<span class="desc">${esc(l.desc)}</span>` : '', hostOf(l) ? `<span class="host">${esc(hostOf(l))}</span>` : ''].filter(Boolean).join(' · ')}${lk ? '<span class="lkt">LOCKED</span>' : ''}</p></div>
    ${url ? `<a class="open" href="${esc(url)}" target="_blank" rel="noopener">열기 <span class="ms">arrow_outward</span></a>`
      : lk ? `<a class="open lk" href="#" data-lkopen="${active}">열기 <span class="ms">lock</span></a>` : ''}`;
  now.querySelector('.url').title = l.hideUrl ? '' : url;
}
/* 링크가 열릴 때 알려 주는 고리 — app.js 가 클릭 수를 세요. 카드 · 아래 링크 창 · 한 페이지 줄 · 삐삐 · 비밀번호 창 OPEN 어디로 열든 주소로 찾아요 */
let openHook = null;
function setOpenHook(fn) { openHook = typeof fn === 'function' ? fn : null; }
const sameUrl = (a, b) => { try { return new URL(a).href === new URL(b).href; } catch (e) { return false; } };
function told(url) { if (!openHook || !url) return; const l = state.links.find((x) => { const u = safeUrl(linkUrl(x)); return u && sameUrl(u, url); }); if (l) { try { openHook(l); } catch (e) { } } }
function openUrl(url) {
  url = safeUrl(url); if (!url) return;
  told(url);
  const o = document.createElement('a'); o.href = url; o.target = '_blank'; o.rel = 'noopener'; o.hidden = true; o.dataset.llAuto = '1';
  document.body.appendChild(o); o.click(); o.remove();
}
/* 링크 열기 — 잠긴 링크(방문자)는 비밀번호 창부터 */
function go(i) { const l = state.links[i]; if (!l) return; const u = safeUrl(linkUrl(l)); if (u) openUrl(u); else if (isLocked(l)) openLocked(i); }
/* ===== 링크 잠금 — 비밀번호 창(가운데 작은 창 · 페이지 밝기를 따라감) · 열쇠는 이 탭이 열려 있는 동안만 기억 (gate.js rememberKey) ===== */
const gateMod = () => import('./gate.js?v=126');
const LK = (salt) => 'lk_' + salt;
let lkIdx = -1, lkAfter = null;
/* 열린 내용은 메모리에만(_open) — 같은 열쇠(공통 비밀번호)로 잠긴 다른 링크도 같이 풀어요 */
async function revealWith(G, key, salt) {
  for (const o of state.links) {
    if (!o.lock || o._open || G.saltOf(o.lock) !== salt) continue;
    try { const p = await G.open(key, o.lock); o._open = { url: String(p.url || ''), title: String(p.title || o.title || '') }; } catch (e) { }
  }
  renderProfile(); build(); layout();
}
/* 잠긴 블록 열기 — 블록의 잠긴 링크 하나로 비밀번호를 확인하고(같은 열쇠라 블록이 다 열림) after 로 이어가요. 이 탭에서 이미 열었으면 묻지 않음 */
async function askBlock(bi, after) {
  const b = blocksOf(state.links)[bi]; if (!b) return;
  const i = b.items.find((k) => isLocked(state.links[k])); if (i === undefined) { after(); return; }
  const l = state.links[i], G = await gateMod(), salt = G.saltOf(l.lock), raw = G.recallKey(LK(salt));
  if (raw) { try { const key = await G.importRaw(raw); await G.open(key, l.lock); await revealWith(G, key, salt); after(); return; } catch (e) { G.forgetKey(LK(salt)); } }
  const g = gid('lkGate'); if (!g) return;
  lkIdx = i; lkAfter = after;
  gid('lkName').textContent = b.title || LKB; gid('lkDesc').hidden = true;
  gid('lkErr').textContent = ''; gid('lkPw').value = '';
  gid('lkForm').hidden = false; gid('lkOpen').hidden = true; gid('lkGo').disabled = false;
  { const h = gid('lkHint'); if (h) h.innerHTML = '비밀번호를 넣어야 열리는 블록입니다<br>맞으면 이 탭을 닫기 전까지 다시 묻지 않습니다'; }
  g.hidden = false; document.body.classList.add('lk-open');
  setTimeout(() => gid('lkPw').focus(), 40);
}
async function openLocked(i) {
  const l = state.links[i]; if (!l || !l.lock) return;
  const G = await gateMod(); const salt = G.saltOf(l.lock);
  const raw = G.recallKey(LK(salt));
  if (raw) {
    try { const key = await G.importRaw(raw); await G.open(key, l.lock); await revealWith(G, key, salt); openUrl(linkUrl(l)); return; }
    catch (e) { G.forgetKey(LK(salt)); }
  }
  lkIdx = i; lkAfter = null;
  const g = gid('lkGate'); if (!g) return;
  { const h = gid('lkHint'); if (h) h.innerHTML = '비밀번호를 넣어야 열리는 링크입니다<br>맞으면 이 탭을 닫기 전까지 다시 묻지 않습니다'; }
  gid('lkName').textContent = linkTitle(l); gid('lkDesc').textContent = l.desc || ''; gid('lkDesc').hidden = !l.desc;
  gid('lkErr').textContent = ''; gid('lkPw').value = '';
  gid('lkForm').hidden = false; gid('lkOpen').hidden = true; gid('lkGo').disabled = false;
  g.hidden = false; document.body.classList.add('lk-open');
  setTimeout(() => gid('lkPw').focus(), 40);
}
/* ===== 업데이트 공지 — 러브로그처럼 주인이 내 페이지에 오면 한 번 떠요(config/lnotice). 항목마다 첫 줄은 제목, 나머지는 접힘 · 맨 위만 펼쳐 둠.
   ✕ 는 다음에 다시 · 「확인」은 이 공지까지 다시 안 뜸(ver 를 이 브라우저에 기억 — app.js) ===== */
const linkify = (t) => esc(t).replace(/https?:\/\/[^\s<>"']+/g, (u) => { const v = u.replace(/[).,]+$/, ''), rest = u.slice(v.length); return `<a href="${v}" target="_blank" rel="noopener">${v}</a>${rest}`; });
/* 사진 줄(v94) — 주소만 있는 줄 한 줄에 사진 한 장 · 이어진 줄은 나란히 · 「 | 설명」은 사진 아래 글 */
const UP_IMG = /^(https:\/\/firebasestorage\.googleapis\.com\/[^\s|]+|https?:\/\/[^\s|]+\.(?:png|jpe?g|gif|webp)(?:\?[^\s|]*)?)(?:\s*\|\s*(.+))?$/i;
function upBody(text, wide) {
  const out = [], figsAll = []; let figs = null, para = [];
  const flushP = () => { if (para.length) { out.push(linkify(para.join('\n'))); para = []; } };
  const flushF = () => { if (figs) { const h = `<span class="up-figs n${Math.min(figs.length, 3)}">${figs.join('')}</span>`; (wide ? figsAll : out).push(h); figs = null; } };
  String(text || '').split('\n').forEach((raw) => {
    const ln = raw.trim();
    const m = ln.match(UP_IMG);
    if (m) { flushP(); (figs = figs || []).push(`<a class="up-fig" href="${esc(m[1])}" target="_blank" rel="noopener"><img src="${esc(m[1])}" alt="${esc(m[2] || '')}" loading="lazy">${m[2] ? `<small>${esc(m[2])}</small>` : ''}</a>`); return; }
    flushF(); para.push(raw);
  });
  flushP(); flushF();
  /* 가로로 넓게: 글은 왼쪽 · 사진은 오른쪽 (폰에선 위아래) */
  if (wide && figsAll.length) return `<div class="up-grid"><div class="up-gt">${out.join('\n').replace(/\n{2,}(?=\n)/g, '\n')}</div><div class="up-gf">${figsAll.join('')}</div></div>`;
  return out.join('\n');
}
const upWide = (it) => !!(it && (it.wide || String(it.text || '').split('\n').some((l) => UP_IMG.test(l.trim()))));
function showNotice(items, seen = 0, opts = {}) {
  const g = gid('updPop'), box = gid('updList'); if (!g || !box || !Array.isArray(items) || !items.length) return false;
  /* 📌 대표 공지 — 목록 맨 위에 늘 걸려요. 걸 때(pinAt)마다 이미 확인한 분께도 한 번 더 떠요 */
  const pin = items.find((it) => it && it.pin);
  if (pin) items = [pin, ...items.filter((it) => it !== pin)];
  const wide = upWide(items[pin && items.length > 1 ? 1 : 0]);
  g.classList.toggle('wide', wide);   // 사진 넣은 공지는 창을 가로로 넓게 — 글 왼쪽 · 사진 오른쪽
  const openAt = pin && items.length > 1 && !(+pin.pinAt > +seen || +pin.id > +seen) ? 1 : 0;   // 대표 공지를 이미 봤으면 새 공지를 펼쳐서
  box.innerHTML = items.map((it, i) => {
    const isNew = +it.id > +seen || (it === pin && +it.pinAt > +seen);
    const lines = String(it.text || '').trim().replace(/\n{3,}/g, '\n\n').split('\n');
    const title = (lines.shift() || '').trim(), rest = lines.join('\n').trim();
    const meta = `<span class="up-meta">${it === pin ? '<b class="up-pin">대표 공지</b>' : ''}${isNew ? '<b class="up-new">NEW</b>' : ''}${it.date ? `<time>${esc(it.date)}</time>` : ''}</span>`;
    if (!rest) return `<div class="up-item one${it === pin ? ' pinned' : ''}">${meta}<p class="up-ti">${esc(title)}</p></div>`;
    return `<details class="up-item${it === pin ? ' pinned' : ''}"${i === openAt ? ' open' : ''}><summary>${meta}<span class="up-ti">${esc(title)}</span><i class="up-ar" aria-hidden="true"></i></summary><div class="up-tx">${upBody(rest, wide)}</div></details>`;
  }).join('');
  ntcOk = typeof opts.onOk === 'function' ? opts.onOk : null;
  g.hidden = false; document.body.classList.add('lk-open');
  setTimeout(() => { const b = gid('updOk'); if (b) b.focus({ preventScroll: true }); }, 30);
  return true;
}
let ntcOk = null;
function closeNotice() { const g = gid('updPop'); if (g) g.hidden = true; if (gid('lkGate') && gid('lkGate').hidden) document.body.classList.remove('lk-open'); }
function mountNotice() {
  const g = gid('updPop'); if (!g) return;
  gid('updX').addEventListener('click', closeNotice);
  g.addEventListener('click', (e) => { if (e.target === g) closeNotice(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !g.hidden) closeNotice(); });
  gid('updOk').addEventListener('click', () => { const f = ntcOk; ntcOk = null; closeNotice(); if (f) f(); });
}
function closeLockGate() { const g = gid('lkGate'); if (g) g.hidden = true; document.body.classList.remove('lk-open'); lkIdx = -1; lkAfter = null; }
function mountLockGate() {
  const g = gid('lkGate'); if (!g) return;
  gid('lkClose').addEventListener('click', closeLockGate);
  g.addEventListener('click', (e) => { if (e.target === g) closeLockGate(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !g.hidden) closeLockGate(); });
  gid('lkOpen').addEventListener('click', () => setTimeout(closeLockGate, 0));
  gid('lkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const l = state.links[lkIdx]; if (!l || !l.lock) { closeLockGate(); return; }
    const pw = gid('lkPw').value; if (!pw) return;
    const go = gid('lkGo'), err = gid('lkErr'); go.disabled = true; err.textContent = '여는 중…';
    try {
      const G = await gateMod(); const salt = G.saltOf(l.lock);
      const key = await G.derive(pw, salt);
      await G.open(key, l.lock);   // 안 맞으면 여기서 throw
      G.rememberKey(LK(salt), await G.exportRaw(key));
      await revealWith(G, key, salt);
      if (lkAfter) { const f = lkAfter; closeLockGate(); f(); return; }   // 블록을 연 것 — 창을 닫고 그 블록으로
      /* 바로 새 탭을 열면 폰 브라우저가 팝업으로 막을 수 있어요 — 한 번 더 누르는 진짜 링크로 */
      const o = gid('lkOpen'); o.href = safeUrl(linkUrl(l)) || '#'; o.hidden = false; gid('lkForm').hidden = true; err.textContent = '';
      gid('lkName').textContent = linkTitle(l);
      setTimeout(() => o.focus(), 30);
    } catch (ex) { err.textContent = '비밀번호가 맞지 않습니다'; go.disabled = false; gid('lkPw').select(); }
  });
}
function setActive(i) { if (!state.links.length) { active = 0; layout(); return; } active = (i + state.links.length) % state.links.length; if (vMode()) sizeStage(); layout(); }
function rerender() { applyAppearance(); renderProfile(); build(); active = Math.min(active, Math.max(0, state.links.length - 1)); layout(); B.render(state.bgm); if (!introDone && state.links.length) { introDone = true; playIntro(); } }

/* ===== 화면에 한 번만 거는 것들 (화살표 · 키보드 · 끌기 · 프로필 카드의 단추) ===== */
let dragX = null, dragMoved = false;
function mount() {
  if (mounted) return; mounted = true;
  stage = gid('stage'); dots = gid('dots'); now = gid('now');
  const bl = gid('blocks'); if (bl) bl.addEventListener('click', (e) => { const fb = e.target.closest('.lb-title[data-fold]'); if (fb && fb.dataset.lkb !== undefined) { askBlock(+fb.dataset.lkb, () => { foldSt.set(fb.dataset.fold, false); buildBlocks(); }); return; } if (fb) { const sec = fb.closest('.lblock'), on = !sec.classList.contains('fold'); sec.classList.toggle('fold', on); fb.setAttribute('aria-expanded', on ? 'false' : 'true'); foldSt.set(fb.dataset.fold, on); return; } const r = e.target.closest('.lb-row.bad'); if (r) { e.preventDefault(); if (r.classList.contains('lk')) openLocked(+r.dataset.li); } });
  now.addEventListener('click', (e) => { const o = e.target.closest('[data-lkopen]'); if (o) { e.preventDefault(); openLocked(+o.dataset.lkopen); } });
  mountLockGate(); mountNotice();
  /* 진짜 링크(<a href>)로 여는 곳들 — 한 페이지 줄 · 삐삐 · 아래 링크 창 · OPEN. openUrl 이 만든 임시 링크는 이미 셌으니 빼요 */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.dataset.llAuto || e.defaultPrevented) return;
    if (a.closest('#editor, .picker:not(#lkGate), #note')) return;
    if (/^https?:/i.test(a.getAttribute('href') || '')) told(a.href);
  });
  /* 링크 누를 때 효과 — 링크 자리(가로 · 세로 카드 · 한 페이지 줄 · 아래 링크 창 · 삐삐)만. 세기(위)보다 뒤에 걸어서 세고 나서 막아요 */
  document.addEventListener('click', (e) => {
    if (!state.controls.lfx || REDUCED() || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.dataset.llAuto || !/^https?:/i.test(a.getAttribute('href') || '')) return;
    if (!a.closest('#stage, #blocks, #now') || document.body.classList.contains('editing')) return;
    e.preventDefault(); openFx(e, a);
  });
  gid('prev').addEventListener('click', () => stepActive(-1));
  gid('next').addEventListener('click', () => stepActive(1));
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.body.classList.contains('editing')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); stepActive(-1); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); stepActive(1); }
  });
  const pos = (e) => (isStack() && state.skin !== 'pager') ? e.clientY : e.clientX;
  stage.addEventListener('pointerdown', (e) => { dragX = pos(e); dragMoved = false; stage.classList.add('dragging'); });
  stage.addEventListener('pointermove', (e) => { if (dragX !== null && Math.abs(pos(e) - dragX) > 8) dragMoved = true; });
  const endDrag = (e) => {
    if (dragX === null) return;
    const dx = pos(e) - dragX; stage.classList.remove('dragging');
    if (Math.abs(dx) > 40) stepActive(dx < 0 ? 1 : -1);
    dragX = null; setTimeout(() => { dragMoved = false; }, 0);
  };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => stage.addEventListener(ev, endDrag));
  /* 세로 목록에선 휠로 한 칸씩 — 짧은 시간 안의 연속 휠은 한 번으로 */
  let wheelAt = 0;
  stage.addEventListener('wheel', (e) => {
    if (!isStack() || state.skin === 'pager' || state.links.length < 2) return;
    e.preventDefault();
    const now = Date.now(); if (now - wheelAt < 350 || Math.abs(e.deltaY) < 4) return; wheelAt = now;
    stepActive(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  { const vb = gid('vbar'); if (vb) vb.addEventListener('click', (e) => { const t = e.target.closest('[data-vb]'), st = e.target.closest('[data-vbs]'); if (t) vGoBlock(+t.dataset.vb); else if (st) vGoBlock(vCur + +st.dataset.vbs); }); }
  window.addEventListener('resize', layout);
  /* 페이지 사진(프로필 · 로고 · 링크 카드)은 끌거나 오른쪽 클릭으로 원본을 따로 열 수 없게 — index.html 의 #page img 와 짝 */
  const noGrab = (e) => { if (e.target instanceof HTMLImageElement && e.target.closest('#page')) e.preventDefault(); };
  document.addEventListener('dragstart', noGrab);
  document.addEventListener('contextmenu', noGrab);
  document.addEventListener('pointermove', (e) => {
    if (!state.controls.trail || e.pointerType !== 'mouse') return;
    if (e.target.closest && e.target.closest('#editor, .picker, .ll-gate, #bgm, .topbar')) return;
    trailStep(e.clientX, e.clientY);
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    const k = state.controls.tap; if (!TAP_CH[k] || REDUCED() || e.button > 0) return;
    if (e.target.closest && e.target.closest('#editor, .picker, .ll-gate, #bgm')) return;
    tapBurst(e.clientX, e.clientY, k);
  });
  gid('profile').addEventListener('click', (e) => {
    if (e.target.closest('.px-more')) { togglePx(); return; }
    if (e.target.closest('.px-flip') || (e.currentTarget.classList.contains('px-flipmode') && e.target.closest('.pcard') && !e.target.closest('a, button, input, textarea, select, [data-open], [data-golink], [data-next], [data-copy]') && !String(getSelection() || ''))) { flipPx(); return; }
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); go(active); return; }
    const g = e.target.closest('[data-golink]'); if (g) { e.preventDefault(); go(+g.dataset.golink); return; }
    const n = e.target.closest('[data-next]'); if (n) { stepActive(1); return; }
    const c = e.target.closest('[data-copy]');
    if (c) {
      const url = location.href.split('#')[0];
      const done = (ok) => { const t = c.querySelector('.ms'); if (t) { const old = t.textContent; t.textContent = ok ? 'check' : 'error'; setTimeout(() => { t.textContent = old; }, 1400); } else { const old = c.textContent; c.textContent = ok ? '복사됨' : '실패'; setTimeout(() => { c.textContent = old; }, 1400); } };
      (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => done(true), () => done(false));
    }
  });
}


  /* 뷰어 시작 — 저장된 주소를 꾸러미 속 파일로 바꿔 끼움 */
  const DATA = window.LL_DATA || {}, MAP = DATA.files || {}, KEYS = Object.keys(MAP).sort((a, b) => b.length - a.length);
  const fix = (v) => { if (typeof v !== 'string' || !KEYS.some((k) => v.indexOf(k) >= 0)) return v; for (const k of KEYS) { if (v.indexOf(k) >= 0) v = v.split(k).join(MAP[k]); const k2 = k.replace(/&/g, '&amp;'); if (k2 !== k && v.indexOf(k2) >= 0) v = v.split(k2).join(MAP[k]); } return v; };
  const fixEl = (el) => {
    if (!el || el.nodeType !== 1) return;
    if (el.tagName === 'STYLE') { const t = fix(el.textContent); if (t !== el.textContent) el.textContent = t; return; }
    for (const a of ['src', 'style', 'href', 'poster']) { const v = el.getAttribute && el.getAttribute(a); if (v) { const f = fix(v); if (f !== v) el.setAttribute(a, f); } }
  };
  if (KEYS.length) {
    for (const P of [HTMLMediaElement.prototype, HTMLImageElement.prototype]) { const d = Object.getOwnPropertyDescriptor(P, 'src'); if (d && d.set) Object.defineProperty(P, 'src', { get: d.get, set(v) { d.set.call(this, fix(v)); }, configurable: true, enumerable: d.enumerable }); }
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'attributes') fixEl(m.target); else if (m.type === 'characterData') { const p = m.target.parentNode; if (p && p.tagName === 'STYLE') fixEl(p); } else m.addedNodes.forEach((n) => { if (n.nodeType !== 1) return; fixEl(n); n.querySelectorAll && n.querySelectorAll('[src],[style],style').forEach(fixEl); }); } })
      .observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ['src', 'style', 'href', 'poster'] });
  }
  const start = () => {
    mount();
    const pg = document.getElementById('page'); if (pg) pg.hidden = false;
    setState(normalize(DATA.page || {})); rerender();
    document.querySelectorAll('[src],[style],style').forEach(fixEl);
    const nm = DATA.page && DATA.page.profile && DATA.page.profile.name; if (nm) document.title = nm;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

})();
