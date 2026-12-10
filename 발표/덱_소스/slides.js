// Samples for slides 2-7 in the chosen A (depth scene) + B (bento) styles. 1920x1080.
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.argv[2] + '/node_modules/playwright');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

const BASE = `
*{box-sizing:border-box;margin:0;padding:0}
body{width:1920px;height:1080px;font-family:Pretendard,sans-serif;color:#14142B;overflow:hidden}
.slide{position:relative;width:1920px;height:1080px;background:radial-gradient(1200px 700px at 100% 0%,#EFEAFF 0%,rgba(239,234,255,0) 60%),#FBFBFD}
.label{position:absolute;left:86px;top:64px;font-family:'JetBrains Mono',monospace;font-size:22px;letter-spacing:6px;font-weight:500}
.title{position:absolute;left:86px;top:104px;font-size:58px;font-weight:800;letter-spacing:-1.5px}
.foot{position:absolute;left:86px;bottom:44px;font-size:20px;color:#585E73;font-weight:600}
.foot b{font-family:'JetBrains Mono',monospace;color:#6C47FF;margin-right:14px}
.pg{position:absolute;right:86px;bottom:44px;font-size:20px;color:#8E93A6}
.mono{font-family:'JetBrains Mono',monospace}
.why{position:absolute;left:86px;top:200px;font-size:27px;font-weight:700;color:#585E73;letter-spacing:-.3px}.why b{color:#6C47FF;font-weight:800}
.k{font-family:'JetBrains Mono',monospace;font-size:18px;letter-spacing:4px;color:#8E93A6;font-weight:700}
.chip{display:inline-flex;align-items:center;gap:8px;font-family:'JetBrains Mono',monospace;font-size:16px;font-weight:700;letter-spacing:2px;padding:8px 13px 8px 11px;border-radius:9px}
.chip.llm{background:#F1EDFF;color:#6C47FF}.chip.code{background:#14142B;color:#fff}.chip.agent{background:#E6F7EF;color:#0E8A5F}
.chip.shadow{background:#EEF2FD;color:#2F5BEA}
.bdg{width:64px;height:64px;border-radius:18px;display:inline-flex;align-items:center;justify-content:center}
.bdg.agent svg,.bdg.llm svg{width:44px;height:44px}.bdg.code svg{width:42px;height:42px}.chip.code svg{width:25px;height:25px;margin:-2px 0}.legend .chip.code svg{width:36px!important;height:36px!important}.chip.llm svg{width:26px;height:26px;margin:-3px 0}.chip.agent svg{width:28px;height:28px;margin:-4px 0}.legend .chip.agent svg{width:34px;height:34px}
.bdg.llm{background:#F1EDFF;color:#6C47FF}.bdg.code{background:#14142B;color:#fff}.bdg.agent{background:#E6F7EF;color:#0E8A5F}
.c{background:#fff;border:1.5px solid #E4E5EF;border-radius:28px;padding:34px 38px;position:relative;overflow:hidden}
.dark{background:#14142B;border:none;color:#fff}
.grad{background:linear-gradient(135deg,#6C47FF,#4B2BD6);border:none;color:#fff}
`;
const HEAD = css => `<!DOCTYPE html><html><head><meta charset="UTF-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<style>${BASE}${css}</style></head>`;
const frame = (n, label, title, inner, css) => `${HEAD(css)}<body><div class="slide">
<div class="label">${label}</div><div class="title">${title}</div>${inner}
<div class="foot"><b>pAIr</b>최종 발표</div><div class="pg">${n}</div></div></body></html>`;
const CHIP_IC = {
  // Fluent UI System Icons chat-sparkle-24-regular (MIT)
  llm: '<path fill="currentColor" stroke="none" d="M16.088 6.412a2.84 2.84 0 0 0-1.347-.955l-1.378-.448a.544.544 0 0 1 0-1.025l1.378-.448A2.84 2.84 0 0 0 16.5 1.774l.011-.034l.448-1.377a.544.544 0 0 1 1.027 0l.447 1.377a2.84 2.84 0 0 0 1.799 1.796l1.377.448l.028.007a.544.544 0 0 1 0 1.025l-1.378.448a2.840 2.840 0 0 0-1.798 1.796l-.448 1.377l-.013.034a.544.544 0 0 1-1.013-.034l-.448-1.377a2.8 2.8 0 0 0-.45-.848m7.695 3.801l-.766-.248a1.58 1.58 0 0 1-.998-.999l-.25-.764a.302.302 0 0 0-.57 0l-.248.764a1.58 1.58 0 0 1-.984.999l-.765.248a.302.302 0 0 0 0 .57l.765.249a1.58 1.58 0 0 1 1 1.002l.248.764a.302.302 0 0 0 .57 0l.249-.764a1.58 1.58 0 0 1 .999-.999l.765-.248a.302.302 0 0 0 0-.57zM12 2c.957 0 1.883.134 2.759.385a1.8 1.8 0 0 1-.369.174l-1.34.44a1.65 1.65 0 0 0-.721.507A8.5 8.5 0 0 0 3.5 12c0 1.47.373 2.883 1.073 4.137l.15.27l-1.112 3.984l3.987-1.112l.27.15a8.502 8.502 0 0 0 12.507-5.965q.136.202.335.345a1.29 1.29 0 0 0 1.090.195C20.87 18.567 16.836 22 12 22a9.960 9.960 0 0 1-4.587-1.112l-3.826 1.067a1.25 1.25 0 0 1-1.54-1.54l1.068-3.823A9.96 9.96 0 0 1 2 12C2 6.477 6.477 2 12 2"/>',
  // lucide Code2 (code-xml), same as the site's DEV track icon
  code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
  agent: '<rect x="2.5" y="7" width="19" height="14.5" rx="4"/><path d="M12 2.5V7"/><circle cx="12" cy="2.5" r="1.2" fill="currentColor"/><circle cx="8.3" cy="13" r="1.9" fill="currentColor" stroke="none"/><circle cx="15.7" cy="13" r="1.9" fill="currentColor" stroke="none"/><path d="M9 17.5h6"/>',
  shadow: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
const badges = list => list.map(([cls]) => `<span class="bdg ${cls}"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${CHIP_IC[cls]}</svg></span>`).join('');
const chipIc = cls => CHIP_IC[cls] ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${CHIP_IC[cls]}</svg>` : '';
CHIP_IC.rag = '<ellipse cx="10" cy="5" rx="7" ry="2.6"/><path d="M3 5v12c0 1.4 3.1 2.6 7 2.6M17 5v4.5"/><path d="M3 11c0 1.4 3.1 2.6 7 2.6"/><circle cx="17" cy="15.5" r="3.3"/><path d="M19.4 17.9L22 20.5"/>';
const chips = list => list.map(([cls, txt, ic]) => `<span class="chip ${cls}">${chipIc(ic || cls)}${txt}</span>`).join('');
const arrowSvg = (w, id) => `<svg width="${w}" height="40" viewBox="0 0 ${w} 40"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0"><stop offset="0" stop-color="#6C47FF" stop-opacity=".2"/><stop offset="1" stop-color="#6C47FF"/></linearGradient></defs><path d="M4 20 H${w - 12}" stroke="url(#${id})" stroke-width="7" stroke-linecap="round"/><path d="M${w - 26} 8 L${w - 8} 20 L${w - 26} 32" stroke="#6C47FF" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const arrowDown = c => `<svg width="40" height="70" viewBox="0 0 40 70"><path d="M20 4 V56" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M9 44 L20 60 L31 44" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const S = {};

// ---------- 2. architecture (A) ----------
{
  const steps = [
    ['01', '과제 생성', '단계별 생성, 검증 게이트', [['llm', 'LLM'], ['code', 'CODE'], ['agent', 'AGENT']], true],
    ['02', '과제 풀', '통과한 과제만 저장', [['code', 'CODE']]],
    ['03', '응시', 'AI 대화, 코드 실행, 제출', [['code', 'CODE']]],
    ['04', '채점', '모델 4표 판정, 코드 점수', [['llm', 'LLM'], ['code', 'CODE'], ['agent', 'AGENT']], true],
    ['05', '리포트', '근거 인용과 코칭', [['llm', 'LLM'], ['code', 'CODE']]],
  ];
  let cards = '';
  steps.forEach(([no, name, sub, ch, hot], i) => {
    cards += `<div class="card ${hot ? 'hot' : ''}" style="left:${i * 345}px;top:${i % 2 ? 50 : 0}px">
      <div class="no mono">${no}</div><div class="nm">${name}</div><div class="sb">${sub}</div><div class="cr">${badges(ch)}</div></div>`;
    if (i < 4) cards += `<div class="ar" style="left:${i * 345 + 290}px;top:${i % 2 ? 175 : 150}px">${arrowSvg(60, 'a' + i)}</div>`;
  });
  S['02'] = frame(2, 'ARCHITECTURE', 'LLM은 제안, 코드가 검증하는 구조', `
<div class="scene"><div class="plane">${cards}</div></div>
<div class="rag">${chips([['llm', 'RAG', 'rag']])} 채점할 때 긴 자료는 필요한 쪽만 검색해 넣음</div>
<div class="legend">${chips([['llm', 'LLM'], ['code', 'CODE'], ['agent', 'AGENT']])}</div>`, `
.scene{position:absolute;left:86px;top:350px;width:1760px;height:520px;perspective:2400px}
.plane{position:absolute;left:0;top:30px;transform-style:preserve-3d}
.card{position:absolute;width:300px;height:330px;background:#fff;border:2px solid #E1E2EE;border-radius:24px;padding:30px 28px;box-shadow:0 30px 50px rgba(20,20,43,.08)}
.card.hot{border:3px solid #6C47FF;box-shadow:0 34px 70px rgba(108,71,255,.28)}
.no{font-size:22px;color:#8E93A6;font-weight:700}.card.hot .no{color:#6C47FF}
.nm{font-size:42px;font-weight:800;margin-top:14px;letter-spacing:-1px}
.sb{font-size:22px;color:#585E73;font-weight:600;margin-top:12px;line-height:1.4;height:62px}
.cr{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px}
.ar{position:absolute}
.rag{position:absolute;left:1120px;top:850px;font-size:24px;font-weight:700;color:#585E73;display:flex;align-items:center;gap:14px}
.legend{position:absolute;left:86px;top:240px;display:flex;align-items:center;gap:10px}
.legend .chip{font-size:25px;padding:13px 22px 13px 17px;border-radius:14px;gap:12px}.legend .chip svg{width:38px!important;height:38px!important;margin:-4px 0}
`);
}

// ---------- 3. generation pipeline (A) ----------
{
  // matches GenStep.DEV_OUTPUT: BLUEPRINT, WRITING, CODE, ANSWER+CASES, FILLER | CODE_CHECK, GATE, SOLO, TRANSLATE
  const st = [['설계도', '과제 뼈대와 숨은 함정'], ['글', '응시자가 보는 과제 설명'], ['시작 코드', '응시자가 받는 코드'],
    ['정답과 테스트 케이스', '정답을 실행해 기대 출력 확정'], ['관련 자료', '함께 주는 참고 자료'], ['확인', '자동 검사 통과 시 과제 풀에 저장']];
  const kc = k => (k === 1 ? '<span class="kn y">결함 앎</span>' : '<span class="kn n2">결함 모름</span>');
  // lucide icons, same as the task-gen screen tabs
  const LI = {
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    hammer: '<path d="m15 12-8.37 8.37a2.12 2.12 0 1 1-3-3L12 9"/><path d="M17.64 15 22 10.64"/><path d="m20.91 11.7-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
    lang: '<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  };
  const li = (k, s = 30, w = 2.2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${LI[k] || CHIP_IC[k]}</svg>`;
  const SI = ['layers', 'file', 'code', 'check', 'clip', 'shield'];
  const loopIc = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg>';
  const ck = [['code', '코드 검사'], ['llm', 'AI 검사'], ['bot', 'AI 단독 풀이'], ['lang', '세 언어 번역']].map(([i, t], j) => `<span class="cp"><b class="mono">${j + 1}</b>${li(i, 30, 2.1)}${t}${j === 3 ? '<em>개발만</em>' : ''}</span>`).join('');
  S['03'] = frame(3, 'GENERATION', '단계별 과제 생성 파이프라인', `
<div class="steps">${st.map(([a, b], i) => `<div class="st${i === 5 ? ' dk' : ''}" style="margin-left:${i * 20}px"><div class="n mono">0${i + 1}</div><div class="si">${li(SI[i], 40, 2)}</div><div style="flex:1"><div class="a">${a}</div><div class="b">${b}</div></div></div>`).join('')}</div>
<div class="shot"><div class="bar"><i></i><i></i><i></i><span class="mono">admin / task-gen</span></div><div class="capw"><img src="cap_gen2.png" style="width:1310px;left:-200px;top:-50px"></div></div>`, `
.steps{position:absolute;left:1236px;top:232px;width:610px}
.st{display:flex;align-items:center;gap:18px;background:#fff;border:2px solid #E1E2EE;border-radius:22px;padding:16px 24px;margin-bottom:14px;box-shadow:0 18px 40px rgba(20,20,43,.06);width:500px}
.st.dk{background:#F1EDFF;border:2px solid #D9CFFF;box-shadow:0 18px 40px rgba(108,71,255,.12)}
.st:nth-child(1){border:3px solid #6C47FF;box-shadow:0 24px 50px rgba(108,71,255,.22)}
.n{font-size:28px;font-weight:700;color:#6C47FF;width:40px}
.si{width:40px;height:40px;display:flex;align-items:center;justify-content:center;flex:none;color:#6C47FF}
.a{font-size:30px;font-weight:800}.b{font-size:19px;color:#585E73;font-weight:600;margin-top:4px}
.cks{display:flex;align-items:center;gap:22px;margin-top:20px;background:#14142B;color:#fff;border-radius:22px;padding:20px 24px;box-shadow:0 24px 50px rgba(20,20,43,.18)}
.ckl{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:26px;font-weight:800;color:#fff;flex:none;padding-right:22px;border-right:2px solid rgba(255,255,255,.14)}.ckl svg{color:#B9A6FF}
.ckg{display:grid;grid-template-columns:auto auto;gap:14px 26px}
.cp{display:inline-flex;align-items:center;gap:9px;font-size:24px;font-weight:800;white-space:nowrap}.cp svg{color:#B9A6FF;flex:none}
.cp b{font-size:18px;font-weight:700;color:#8E93A6;width:14px}
.cp em{font-style:normal;font-size:15px;font-weight:700;margin-left:4px;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.14);color:#D9CFFF}
.rt{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:800;color:#6C47FF;margin:16px 0 0 4px}.rt svg{width:28px;height:28px}
.cks{width:598px;box-sizing:border-box}
.tracks{position:absolute;left:86px;top:900px;display:flex;gap:10px;align-items:center}.tracks .chip{font-family:Pretendard,sans-serif;letter-spacing:0;font-size:19px;font-weight:800}.tracks span:last-child{font-size:22px;font-weight:700;color:#585E73;margin-left:10px}
.shot{position:absolute;left:86px;top:240px;width:1110px;height:720px;border-radius:22px;background:#fff;border:2px solid #E1E2EE;box-shadow:0 40px 80px rgba(20,20,43,.14);transform:perspective(2400px) rotateY(4deg) rotateX(2deg);overflow:hidden}
.bar{height:54px;background:#F4F5F8;display:flex;align-items:center;gap:10px;padding:0 22px}.bar i{width:14px;height:14px;border-radius:50%}.bar span{margin-left:16px;font-size:18px;color:#8E93A6}
.bar i:nth-child(1){background:#FF5F57}.bar i:nth-child(2){background:#FEBC2E}.bar i:nth-child(3){background:#28C840}
.kn{font-size:17px;font-weight:700;padding:8px 12px;border-radius:8px;white-space:nowrap}.kn.y{background:#F1EDFF;color:#6C47FF}.kn.n2{background:#EEEFF4;color:#585E73}.kn.dv{background:#14142B;color:#fff}
.capw{position:relative;height:666px;overflow:hidden}.capw img{position:absolute;display:block}
.ph{height:586px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:32px;font-weight:800;color:#8E93A6;background:repeating-linear-gradient(45deg,#FBFBFD,#FBFBFD 18px,#F4F5F8 18px,#F4F5F8 36px)}
.ph small{font-size:22px;font-weight:600}
`);
}

// ---------- 3-2. info separation (A) ----------
{
  const lock = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2.4" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`;
  S['03b'] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
<div class="zl y" style="top:250px">결함을 앎</div>
<div class="kc know" style="left:86px;top:300px"><div class="kt"><span class="kname">설계도</span>${lock}</div><div class="ks">숨은 결함, 판단 지점</div></div>
<div class="kc know" style="left:526px;top:300px"><div class="kt"><span class="kname">정답</span>${lock}</div><div class="ks">정답 코드, 채점 사례</div></div>
<div class="why"><div class="wl">왜 나누나</div><div class="wt">결함을 아는 모델이 글을 쓰면<br>문장에 답이 묻어남</div></div>
<div class="wall" style="left:66px;width:170px"></div><div class="wall" style="left:316px;width:1538px"></div>
<svg class="down" width="40" height="214" viewBox="0 0 40 214"><path d="M20 4 V196" stroke="#6C47FF" stroke-width="7" stroke-linecap="round"/><path d="M8 182 L20 200 L32 182" stroke="#6C47FF" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
<div class="pass">결함을 뺀 요구사항만</div>
<div class="zl n" style="top:620px">결함을 모름</div>
<div class="box"></div>
<div class="kc blind" style="left:86px;top:690px"><div class="kt"><span class="kname">본문 작성</span></div><div class="ks">과제 설명, 요구사항</div></div>
<div class="kc blind" style="left:526px;top:690px"><div class="kt"><span class="kname">관련 자료</span></div><div class="ks">관련 적은 문서, 싼 모델</div></div>
<div class="ar2">${arrowSvg(120, 'sx')}</div>
<div class="cand"><div class="bar"><i></i><i></i><i></i><span>응시자 화면</span></div>
  <div class="cb"><div class="ln" style="width:78%"></div><div class="ln" style="width:92%"></div><div class="ln" style="width:64%"></div><div class="ln" style="width:85%"></div>
  <div class="cn">결함을 모르는 단계가 쓴 글만 보임</div></div></div>`, `
.zl{position:absolute;left:86px;font-size:22px;font-weight:800;padding:6px 14px;border-radius:8px}
.zl.y{background:#F1EDFF;color:#6C47FF}.zl.n{background:#EEEFF4;color:#585E73}
.kc{position:absolute;width:380px;height:180px;background:#fff;border-radius:24px;padding:30px 32px}
.kc.know{border:3px solid #6C47FF;box-shadow:0 26px 50px rgba(108,71,255,.18)}
.kc.blind{border:2px solid #E1E2EE;box-shadow:0 18px 40px rgba(20,20,43,.06)}
.kt{display:flex;justify-content:space-between;align-items:center}
.kname{font-size:42px;font-weight:800;letter-spacing:-1px}
.ks{font-size:24px;font-weight:600;color:#585E73;margin-top:16px}
.why{position:absolute;left:1060px;top:320px}
.wl{font-size:22px;font-weight:800;color:#8E93A6}
.wt{font-size:36px;font-weight:800;line-height:1.4;margin-top:12px;letter-spacing:-.5px}
.wall{position:absolute;top:572px;height:20px;border-radius:10px;background:#14142B}
.down{position:absolute;left:256px;top:484px;z-index:2}
.pass{position:absolute;left:316px;top:500px;font-size:24px;font-weight:800;color:#6C47FF;background:#fff;border:2px solid #D9CFFF;border-radius:12px;padding:8px 16px}
.box{position:absolute;left:66px;top:670px;width:860px;height:220px;border-radius:30px;background:#F4F5F8}
.ar2{position:absolute;left:940px;top:760px}
.cand{position:absolute;left:1080px;top:640px;width:754px;height:290px;background:#fff;border:2px solid #E1E2EE;border-radius:22px;box-shadow:0 30px 60px rgba(20,20,43,.12);overflow:hidden}
.bar{height:50px;background:#F4F5F8;display:flex;align-items:center;gap:10px;padding:0 22px}.bar i{width:13px;height:13px;border-radius:50%}
.bar i:nth-child(1){background:#FF5F57}.bar i:nth-child(2){background:#FEBC2E}.bar i:nth-child(3){background:#28C840}.bar span{margin-left:14px;font-size:20px;font-weight:700;color:#585E73}
.cb{padding:28px 34px}.ln{height:16px;border-radius:8px;background:#ECEDF3;margin-bottom:16px}
.cn{font-size:24px;font-weight:800;color:#14142B;margin-top:22px}
`);
}

// ---------- 3-2 alt B: before / after ----------
{
  const lines = (hl, txt, cls) => `<div class="doc"><div class="dh">과제 본문</div><div class="ln" style="width:86%"></div><div class="ln" style="width:70%"></div><div class="hl ${cls}">${txt}</div><div class="ln" style="width:78%"></div></div>`;
  S['03b2'] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
<div class="pn bad"><div class="ph2"><span class="x">✕</span>결함을 아는 모델이 본문까지 쓰면</div>
  <div class="row"><div class="mdl know">작성 모델<span class="kn y">결함 앎</span></div></div>
  <div class="dn">${arrowDown('#CC2636')}</div>
  ${lines(1, '"쿠폰을 두 장 겹쳐 쓰는 경우를 꼭 확인하세요"', 'red')}
  <div class="vd red">문장에 답이 묻어남</div></div>
<div class="pn good"><div class="ph2"><span class="o">✓</span>pAIr: 결함을 모르는 모델이 본문을 씀</div>
  <div class="row"><div class="mdl know">설계도<span class="kn y">결함 앎</span></div><div class="mid">${arrowSvg(70, 'bb')}<div class="pl">요구사항만</div></div><div class="mdl">작성 모델<span class="kn n2">결함 모름</span></div></div>
  <div class="dn" style="margin-left:470px">${arrowDown('#6C47FF')}</div>
  ${lines(0, '"주문 결제에서 쿠폰 할인을 계산하는 기능을 고친다"', 'ok')}
  <div class="vd ok">단서 없이 요구사항만 보임</div></div>
<div class="note">문장은 설명을 위한 예시</div>`, `
.pn{position:absolute;top:240px;width:856px;height:700px;border-radius:30px;padding:36px 40px}
.pn.bad{left:66px;background:#FFF5F6;border:2px solid #F6D3D7}
.pn.good{left:978px;background:#fff;border:3px solid #6C47FF;box-shadow:0 30px 60px rgba(108,71,255,.16)}
.ph2{font-size:32px;font-weight:800;display:flex;align-items:center;gap:14px;letter-spacing:-.5px}
.x,.o{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:24px}
.x{background:#CC2636}.o{background:#6C47FF}
.row{display:flex;align-items:center;gap:0;margin-top:40px;height:110px}
.mdl{display:flex;flex-direction:column;gap:12px;align-items:flex-start;background:#fff;border:2px solid #E1E2EE;border-radius:20px;padding:20px 26px;font-size:32px;font-weight:800}
.mdl.know{border:3px solid #6C47FF}
.mid{display:flex;flex-direction:column;align-items:center;margin:0 14px}.pl{font-size:20px;font-weight:800;color:#6C47FF;margin-top:4px}
.kn{font-size:19px;font-weight:800;padding:6px 12px;border-radius:8px}.kn.y{background:#F1EDFF;color:#6C47FF}.kn.n2{background:#EEEFF4;color:#585E73}
.dn{margin:14px 0 14px 90px;height:70px}
.doc{background:#fff;border:2px solid #E1E2EE;border-radius:20px;padding:26px 30px;box-shadow:0 18px 40px rgba(20,20,43,.06)}
.dh{font-size:20px;font-weight:800;color:#8E93A6;margin-bottom:16px}
.ln{height:14px;border-radius:7px;background:#ECEDF3;margin-bottom:14px}
.hl{font-size:25px;font-weight:800;padding:12px 16px;border-radius:12px;margin:4px 0 16px}
.hl.red{background:#FDE7EA;color:#CC2636}.hl.ok{background:#F4F5F8;color:#14142B}
.vd{margin-top:26px;font-size:30px;font-weight:800}.vd.red{color:#CC2636}.vd.ok{color:#6C47FF}
.note{position:absolute;right:86px;top:960px;font-size:18px;font-weight:600;color:#8E93A6}
`);
}

// ---------- 3-2 alt C: filter ----------
{
  const lk = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2.6" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`;
  const ck = (t, lock) => `<div class="ck ${lock ? 'lk' : ''}">${lock ? lk : ''}${t}</div>`;
  S['03b3'] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
<div class="bx src"><div class="bt">설계도<span class="kn y">결함 앎</span></div>
  ${ck('요구사항')}${ck('입력과 출력 형식')}${ck('숨은 결함', 1)}${ck('정답 사례', 1)}</div>
<div class="flt"><div class="fb"></div><div class="fl">결함 정보<br>걸러냄</div></div>
<div class="bx dst"><div class="bt">작성 모델<span class="kn n2">결함 모름</span></div>
  ${ck('요구사항')}${ck('입력과 출력 형식')}<div class="gone">결함 정보 없음</div></div>
<div class="a1">${arrowSvg(110, 'c1')}</div><div class="a2">${arrowSvg(110, 'c2')}</div><div class="a3">${arrowSvg(90, 'c3')}</div>
<div class="cand"><div class="bar"><i></i><i></i><i></i><span>응시자 화면</span></div><div class="cb"><div class="ln" style="width:80%"></div><div class="ln" style="width:92%"></div><div class="ln" style="width:66%"></div><div class="cn">요구사항만 보임</div></div></div>
<div class="side"><svg width="40" height="90" viewBox="0 0 40 90"><path d="M20 4 V72" stroke="#6C47FF" stroke-width="6" stroke-linecap="round"/><path d="M9 60 L20 76 L31 60" stroke="#6C47FF" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <div class="sd">숨은 결함과 정답은 <b>정답 생성과 검사</b>에만 사용</div></div>
<div class="why2">결함을 아는 모델이 본문을 쓰면 문장에 답이 묻어나기 때문</div>`, `
.bx{position:absolute;top:290px;width:430px;background:#fff;border-radius:26px;padding:30px 32px;box-shadow:0 24px 50px rgba(20,20,43,.08)}
.bx.src{left:86px;border:3px solid #6C47FF}.bx.dst{left:820px;border:2px solid #E1E2EE}
.bt{display:flex;align-items:center;justify-content:space-between;font-size:38px;font-weight:800;margin-bottom:22px}
.kn{font-size:19px;font-weight:800;padding:6px 12px;border-radius:8px}.kn.y{background:#F1EDFF;color:#6C47FF}.kn.n2{background:#EEEFF4;color:#585E73}
.ck{font-size:26px;font-weight:700;background:#F4F5F8;border-radius:14px;padding:16px 20px;margin-top:14px;display:flex;gap:10px;align-items:center}
.ck.lk{background:#F1EDFF;color:#6C47FF;font-weight:800}
.gone{margin-top:14px;border:2px dashed #D5D7E2;border-radius:14px;padding:16px 20px;font-size:24px;font-weight:700;color:#8E93A6;height:136px;display:flex;align-items:center;justify-content:center}
.flt{position:absolute;left:610px;top:300px;width:120px;text-align:center}
.fb{width:22px;height:420px;margin:0 auto;border-radius:11px;background:repeating-linear-gradient(180deg,#14142B 0 26px,#FBFBFD 26px 36px)}
.fl{font-size:22px;font-weight:800;margin-top:14px;line-height:1.35}
.a1{position:absolute;left:520px;top:470px}.a2{position:absolute;left:706px;top:470px}.a3{position:absolute;left:1258px;top:470px}
.cand{position:absolute;left:1360px;top:330px;width:474px;height:330px;background:#fff;border:2px solid #E1E2EE;border-radius:22px;box-shadow:0 30px 60px rgba(20,20,43,.12);overflow:hidden}
.bar{height:50px;background:#F4F5F8;display:flex;align-items:center;gap:10px;padding:0 20px}.bar i{width:13px;height:13px;border-radius:50%}.bar span{margin-left:12px;font-size:20px;font-weight:700;color:#585E73}
.bar i:nth-child(1){background:#FF5F57}.bar i:nth-child(2){background:#FEBC2E}.bar i:nth-child(3){background:#28C840}
.cb{padding:28px 30px}.ln{height:16px;border-radius:8px;background:#ECEDF3;margin-bottom:16px}.cn{font-size:26px;font-weight:800;margin-top:24px}
.side{position:absolute;left:280px;top:850px;display:flex;align-items:center;gap:20px}
.side svg{position:absolute;left:-20px;top:-112px;height:110px}
.sd{font-size:26px;font-weight:700;color:#585E73;margin-left:30px}.sd b{color:#6C47FF}
.why2{position:absolute;left:86px;top:930px;font-size:24px;font-weight:700;color:#14142B;display:none}
`);
}

// ---------- 3-2 merged B + C ----------
{
  const lk = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2.6" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`;
  const ck = (t, lock) => `<div class="ck ${lock ? 'lk' : ''}">${lock ? lk : ''}${t}</div>`;
  S['03b4'] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
<div class="bad"><span class="x">✕</span><div class="bh">결함을 아는 모델이<br>본문까지 쓰면</div>
  <div class="ba">${arrowSvg(80, 'mb').replace(/#6C47FF/g, '#CC2636')}</div>
  <div class="bq">"쿠폰을 두 장 겹쳐 쓰는 경우를 꼭 확인하세요"</div><div class="bv">문장에<br>답이 묻어남</div></div>
<div class="gh"><span class="o">✓</span>pAIr: 결함 정보를 걸러서 넘김<span class="gs">숨은 결함과 정답은 정답 생성과 검사에만 사용</span></div>
<div class="bx src"><div class="bt">설계도<span class="kn y">결함 앎</span></div>${ck('요구사항')}${ck('입력과 출력 형식')}${ck('숨은 결함', 1)}${ck('정답 사례', 1)}</div>
<div class="flt"><div class="fb"></div><div class="fl">결함 정보<br>걸러냄</div></div>
<div class="bx dst"><div class="bt">작성 모델<span class="kn n2">결함 모름</span></div>${ck('요구사항')}${ck('입력과 출력 형식')}<div class="gone">결함 정보 없음</div></div>
<div class="a1">${arrowSvg(90, 'm1')}</div><div class="a2">${arrowSvg(90, 'm2')}</div><div class="a3">${arrowSvg(80, 'm3')}</div>
<div class="cand"><div class="bar"><i></i><i></i><i></i><span>응시자 화면</span></div><div class="cb"><div class="ln" style="width:80%"></div><div class="ln" style="width:62%"></div>
  <div class="gq">"주문 결제에서 쿠폰 할인을 계산하는 기능을 고친다"</div><div class="ln" style="width:88%"></div><div class="cn">단서 없이 요구사항만 보임</div></div></div>
<div class="note">본문 문장은 설명을 위한 예시</div>`, `
.bad{position:absolute;left:86px;top:236px;width:1748px;height:150px;background:#FFF5F6;border:2px solid #F6D3D7;border-radius:26px;display:flex;align-items:center;padding:0 40px;gap:26px}
.x,.o{width:46px;height:46px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:24px}
.x{background:#CC2636}.o{background:#6C47FF}
.bh{font-size:30px;font-weight:800;line-height:1.3;letter-spacing:-.5px;width:300px}
.ba{flex:none}
.bq{flex:1;font-size:28px;font-weight:800;color:#CC2636;background:#fff;border:2px solid #F6D3D7;border-radius:16px;padding:20px 26px}
.bv{font-size:28px;font-weight:800;color:#CC2636;line-height:1.3;width:170px}
.gh{position:absolute;left:86px;top:420px;width:1748px;display:flex;align-items:center;gap:16px;font-size:32px;font-weight:800;letter-spacing:-.5px}
.gs{margin-left:auto;font-size:22px;font-weight:700;color:#585E73}
.bx{position:absolute;top:500px;width:400px;background:#fff;border-radius:24px;padding:24px 28px;box-shadow:0 24px 50px rgba(20,20,43,.08)}
.bx.src{left:86px;border:3px solid #6C47FF}.bx.dst{left:740px;border:2px solid #E1E2EE}
.bt{display:flex;align-items:center;justify-content:space-between;font-size:34px;font-weight:800;margin-bottom:12px}
.kn{font-size:18px;font-weight:800;padding:6px 12px;border-radius:8px}.kn.y{background:#F1EDFF;color:#6C47FF}.kn.n2{background:#EEEFF4;color:#585E73}
.ck{font-size:23px;font-weight:700;background:#F4F5F8;border-radius:12px;padding:13px 18px;margin-top:10px;display:flex;gap:10px;align-items:center}
.ck.lk{background:#F1EDFF;color:#6C47FF;font-weight:800}
.gone{margin-top:10px;border:2px dashed #D5D7E2;border-radius:12px;font-size:22px;font-weight:700;color:#8E93A6;height:114px;display:flex;align-items:center;justify-content:center}
.flt{position:absolute;left:560px;top:510px;width:100px;text-align:center}
.fb{width:20px;height:330px;margin:0 auto;border-radius:10px;background:repeating-linear-gradient(180deg,#14142B 0 24px,#FBFBFD 24px 34px)}
.fl{font-size:20px;font-weight:800;margin-top:12px;line-height:1.35}
.a1{position:absolute;left:490px;top:660px}.a2{position:absolute;left:650px;top:660px}.a3{position:absolute;left:1150px;top:660px}
.cand{position:absolute;left:1240px;top:500px;width:594px;height:388px;background:#fff;border:3px solid #6C47FF;border-radius:22px;box-shadow:0 30px 60px rgba(108,71,255,.16);overflow:hidden}
.bar{height:50px;background:#F4F5F8;display:flex;align-items:center;gap:10px;padding:0 20px}.bar i{width:13px;height:13px;border-radius:50%}.bar span{margin-left:12px;font-size:20px;font-weight:700;color:#585E73}
.bar i:nth-child(1){background:#FF5F57}.bar i:nth-child(2){background:#FEBC2E}.bar i:nth-child(3){background:#28C840}
.cb{padding:26px 30px}.ln{height:14px;border-radius:7px;background:#ECEDF3;margin-bottom:14px}
.gq{font-size:24px;font-weight:800;background:#F4F5F8;border-radius:12px;padding:14px 18px;margin:4px 0 16px}
.cn{font-size:26px;font-weight:800;color:#6C47FF;margin-top:20px}
.note{position:absolute;right:86px;top:950px;font-size:18px;font-weight:600;color:#8E93A6}
`);
}

// ---------- 3-2 merged v2: same visual language, two rows ----------
{
  const lk = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" stroke-width="2.6" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`;
  const ck = (t, lock) => `<div class="ck ${lock ? 'lk' : ''}">${lock ? lk : ''}${t}</div>`;
  const empty = '<div class="ck em">없음</div>';
  const box = (cls, left, top, name, tag, inner) => `<div class="bx ${cls}" style="left:${left}px;top:${top}px"><div class="bt">${name}${tag}</div><div class="gr">${inner}</div></div>`;
  const KN = '<span class="kn y">결함 앎</span>', KM = '<span class="kn n2">결함 모름</span>';
  const full = ck('상황과 사실') + ck('정해야 할 것') + ck('숨은 결함', 1) + ck('테스트 케이스', 1);
  const scr = (top, cls, q, v) => `<div class="cand ${cls}" style="top:${top}px"><div class="bar"><i></i><i></i><i></i><span>응시자 화면</span></div><div class="cb"><div class="ln" style="width:70%"></div><div class="gq">${q}</div><div class="cv">${v}</div></div></div>`;
  const R1 = 296, R2 = 650;
  const red = s => s.replace(/#6C47FF/g, '#CC2636');
  const rowY = (top, r) => top + (r ? 176 : 104) - 20;
  const MID = {
    wall: `<div class="ar" style="left:476px;top:${R2 + 96}px">${arrowSvg(80, 'r2')}</div>
<div class="flt" style="top:${R2}px"><div class="fb"></div><div class="fl"><span class="chip code">CODE</span> 입력 조립</div></div>
<div class="ar" style="left:650px;top:${R2 + 96}px">${arrowSvg(80, 'r3')}</div>`,
    card: `<div class="ar" style="left:470px;top:${R2 + 96}px">${arrowSvg(48, 'r2')}</div>
<div class="cc" style="top:${R2 + 30}px"><span class="chip code">CODE</span><div class="ct">입력 조립</div><div class="cs">결함 정보는<br>넣지 않음</div></div>
<div class="ar" style="left:690px;top:${R2 + 96}px">${arrowSvg(48, 'r3')}</div>`,
    rows: `<div class="ar" style="left:478px;top:${rowY(R2, 0)}px">${arrowSvg(254, 'r2')}</div>
<div class="ar" style="left:478px;top:${rowY(R2, 1)}px"><svg width="254" height="40" viewBox="0 0 254 40"><path d="M4 20 H104" stroke="#6C47FF" stroke-width="7" stroke-linecap="round" opacity=".35"/><circle cx="128" cy="20" r="19" fill="#14142B"/><path d="M120 12 L136 28 M136 12 L120 28" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></div>
<div class="rl" style="top:${R2 + 250}px"><span class="chip code">CODE</span> 입력 조립에서 결함 정보 제외</div>`,
  };
  const TOP = {
    wall: `<div class="long" style="top:${R1 + 96}px">${red(arrowSvg(254, 'r1'))}<div class="lt">걸러내지 않음</div></div>`,
    card: `<div class="long" style="top:${R1 + 96}px">${red(arrowSvg(254, 'r1'))}<div class="lt">걸러내지 않음</div></div>`,
    rows: `<div class="ar" style="left:478px;top:${rowY(R1, 0)}px">${red(arrowSvg(254, 'r1'))}</div><div class="ar" style="left:478px;top:${rowY(R1, 1)}px">${red(arrowSvg(254, 'r1b'))}</div><div class="rl red2" style="top:${R1 + 250}px">걸러내지 않고 전부 넘김</div>`,
  };
  // one shared blueprint on the left, forking into the bad (top) and pAIr (bottom) paths
  {
    const C1 = R1 + 116, C2 = R2 + 116, BT = (C1 + C2) / 2 - 116, OX = 466, OY = C1 - 40;
    const y0 = BT + 116 - OY, y1 = C1 - OY, y2 = C2 - OY;
    const fork = `<svg class="fork" style="left:${OX}px;top:${OY}px" width="280" height="${y2 + 40}" viewBox="0 0 280 ${y2 + 40}">
<path d="M0 ${y0} H34" stroke="#14142B" stroke-width="7" stroke-linecap="round"/>
<path d="M34 ${y0} V${y1 + 14} Q34 ${y1} 48 ${y1} H262" stroke="#CC2636" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M248 ${y1 - 12} L266 ${y1} L248 ${y1 + 12}" stroke="#CC2636" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M34 ${y0} V${y2 - 14} Q34 ${y2} 48 ${y2} H78" stroke="#6C47FF" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M64 ${y2 - 12} L82 ${y2} L64 ${y2 + 12}" stroke="#6C47FF" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    S['03b8'] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
${box('src', 86, BT, '설계도', KN, full)}
${fork}
<div class="lt2" style="top:${C1 - 56}px">걸러내지 않음</div>
<div class="rh" style="top:240px;left:740px;width:1094px"><span class="x">✕</span>결함을 아는 모델이 본문까지 쓰면</div>
${box('bad', 740, R1, '작성 모델', KN, full)}
<div class="ar" style="left:1132px;top:${R1 + 96}px">${red(arrowSvg(90, 'r5'))}</div>
${scr(R1, 'red', '"쿠폰을 두 장 겹쳐 쓰는 경우를 꼭 확인하세요"', '문장에 답이 묻어남')}
<div class="rh" style="top:594px;left:740px;width:1094px"><span class="o">✓</span>pAIr: 결함 정보를 걸러서 넘김</div>
<div class="cc" style="left:552px;width:136px;top:${C2 - 86}px"><span class="chip code">CODE</span><div class="ct">입력 조립</div><div class="cs">결함 정보<br>넣지 않음</div></div>
<div class="ar" style="left:692px;top:${C2 - 20}px">${arrowSvg(46, 'r3')}</div>
${box('dst', 740, R2, '작성 모델', KM, ck('상황과 사실') + ck('정해야 할 것') + empty + empty)}
<div class="ar" style="left:1132px;top:${R2 + 96}px">${arrowSvg(90, 'r4')}</div>
${scr(R2, 'ok', '"주문 결제에서 쿠폰 할인을 계산하는 기능을 고친다"', '단서 없이 요구사항만 보임')}
<div class="note">숨은 결함과 정답은 정답 생성과 검사에만 사용. 본문 문장은 설명을 위한 예시</div>`, css2());
  }
  // v9: color rule = shared source is ink, red path boxes red, pAIr path boxes purple; code step drawn as split -> pick -> reassemble
  {
    const C1 = R1 + 116, C2 = R2 + 116, BT = (C1 + C2) / 2 - 116, OX = 466, OY = C1 - 40;
    const y0 = BT + 116 - OY, y1 = C1 - OY, y2 = C2 - OY;
    const WX = 800, SX = 1262, TK = 66;
    const icDoc = c => `<svg class="ic" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>`;
    const icPen = c => `<svg class="ic" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="M5 2.5v3M3.5 4h3" stroke-width="1.8"/></svg>`;
    const nm = (ic, t) => `<span class="nmw">${ic}${t}</span>`;
    const head = (x, y, c) => `<path d="M${x - 16} ${y - 12} L${x + 2} ${y} L${x - 16} ${y + 12}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const EW = WX - OX - 6;
    const ln = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    const FORKS = {
      // smooth S-curves from one short black stem
      curve: () => ln(`M0 ${y0} H24`, '#14142B') + ln(`M24 ${y0} C110 ${y0} 70 ${y1} 170 ${y1} H${EW}`, '#CC2636') + ln(`M24 ${y0} C110 ${y0} 70 ${y2} 170 ${y2} H${EW}`, '#6C47FF'),
      // two lines leave the card separately, no black stem
      two: () => ln(`M0 ${y0 - 34} H40 Q66 ${y0 - 34} 66 ${y0 - 60} V${y1 + 26} Q66 ${y1} 92 ${y1} H${EW}`, '#CC2636') + ln(`M0 ${y0 + 34} H40 Q66 ${y0 + 34} 66 ${y0 + 60} V${y2 - 26} Q66 ${y2} 92 ${y2} H${EW}`, '#6C47FF'),
      // two lines leave the card separately with smooth curves
      twoCurve: () => ln(`M0 ${y0 - 34} C110 ${y0 - 34} 70 ${y1} 170 ${y1} H${EW}`, '#CC2636') + ln(`M0 ${y0 + 34} C110 ${y0 + 34} 70 ${y2} 170 ${y2} H${EW}`, '#6C47FF'),
    };
    const forkOf = (mode, fs) => fs ? `<svg class="fork" style="left:${OX}px;top:${OY}px" width="${WX - OX + 10}" height="${y2 + 40}" viewBox="0 0 ${WX - OX + 10} ${y2 + 40}">${FORKS[fs]()}${head(WX - OX - 4, y1, '#CC2636')}${head(WX - OX - 4, y2, '#6C47FF')}</svg>` : `<svg class="fork" style="left:${OX}px;top:${OY}px" width="${WX - OX + 10}" height="${y2 + 40}" viewBox="0 0 ${WX - OX + 10} ${y2 + 40}">
<path d="M0 ${y0} H${TK}" stroke="#14142B" stroke-width="7" stroke-linecap="round"/>
<path d="M${TK} ${y0} V${y1 + 26} Q${TK} ${y1} ${TK + 26} ${y1} H${WX - OX - 6}" stroke="#CC2636" stroke-width="7" fill="none" stroke-linecap="round"/>${head(WX - OX - 4, y1, '#CC2636')}
<path d="M${TK} ${y0} V${y2 - 26} Q${TK} ${y2} ${TK + 26} ${y2} H${mode === 'fun' ? WX - OX - 6 : 58}" stroke="#6C47FF" stroke-width="7" fill="none" stroke-linecap="round"/>${mode === 'fun' ? head(WX - OX - 4, y2, '#6C47FF') : head(62, y2, '#6C47FF')}</svg>`;
    // split -> pick -> reassemble, colors match the chips (gray = 사실/질문, purple lock = 결함 정보)
    const KX = 536, KY = C2 - 112;
    const tile = (y, lock) => `<rect x="18" y="${y}" width="56" height="38" rx="9" fill="${lock ? '#F1EDFF' : '#ECEDF3'}"/>` + (lock ? `<g transform="translate(36 ${y + 9}) scale(.85)" fill="none" stroke="#6C47FF" stroke-width="2.6" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></g>` : '');
    const ty = [30, 78, 126, 174];
    const asm = `<svg width="226" height="226" viewBox="0 0 226 226">
${ty.map((y, i) => tile(y, i > 1)).join('')}
<path d="M80 ${ty[0] + 19} H128" stroke="#6C47FF" stroke-width="5" stroke-linecap="round"/><path d="M80 ${ty[1] + 19} H128" stroke="#6C47FF" stroke-width="5" stroke-linecap="round"/>
<rect x="136" y="${ty[0] - 4}" width="74" height="94" rx="12" fill="#fff" stroke="#6C47FF" stroke-width="3"/>
<rect x="147" y="${ty[0] + 9}" width="52" height="26" rx="6" fill="#ECEDF3"/><rect x="147" y="${ty[1] + 5}" width="52" height="26" rx="6" fill="#ECEDF3"/>
<path d="M80 ${ty[2] + 19} H100" stroke="#B9BDCB" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9"/><path d="M80 ${ty[3] + 19} H100" stroke="#B9BDCB" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9"/>
${[ty[2], ty[3]].map(y => `<circle cx="120" cy="${y + 19}" r="14" fill="#14142B"/><path d="M114 ${y + 13} L126 ${y + 25} M126 ${y + 13} L114 ${y + 25}" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`).join('')}
</svg>`;
    const LK = (x, y) => `<rect x="${x}" y="${y}" width="24" height="22" rx="5" fill="#F1EDFF" stroke="#C9BCFF" stroke-width="1.5"/><g transform="translate(${x + 5} ${y + 3}) scale(.6)" fill="none" stroke="#6C47FF" stroke-width="3" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></g>`;
    const GB = (x, y, w = 24) => `<rect x="${x}" y="${y}" width="${w}" height="22" rx="5" fill="#D5D7E2"/>`;
    const ARM = `<svg width="226" height="226" viewBox="0 0 226 226">
<path d="M8 206 H218" stroke="#E1E2EE" stroke-width="3" stroke-linecap="round"/>
<rect x="14" y="182" width="64" height="24" rx="7" fill="#14142B"/>
<path d="M46 176 L80 96" stroke="#14142B" stroke-width="15" stroke-linecap="round"/>
<path d="M80 96 L150 68" stroke="#14142B" stroke-width="13" stroke-linecap="round"/>
<circle cx="46" cy="176" r="13" fill="#6C47FF"/><circle cx="80" cy="96" r="11" fill="#6C47FF"/><circle cx="150" cy="68" r="8" fill="#6C47FF"/>
<path d="M150 68 V84 M137 86 H163 M138 86 V108 M162 86 V108" stroke="#14142B" stroke-width="6" stroke-linecap="round" fill="none"/>
${GB(141, 92, 18)}
<rect x="156" y="128" width="58" height="76" rx="10" fill="#fff" stroke="#6C47FF" stroke-width="3"/>
<rect x="164" y="142" width="42" height="22" rx="5" fill="none" stroke="#C9CEDC" stroke-width="2" stroke-dasharray="4 4"/>${GB(164, 172, 42)}
${LK(94, 182)}${LK(122, 182)}
<circle cx="122" cy="166" r="10" fill="#14142B"/><path d="M117 161 L127 171 M127 161 L117 171" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
</svg>`;
    const MACH = `<svg width="226" height="226" viewBox="0 0 226 226">
${GB(8, 62)}${LK(36, 62)}${LK(8, 88)}${GB(36, 88)}
<path d="M64 86 H70" stroke="#6C47FF" stroke-width="5" stroke-linecap="round"/>
<rect x="72" y="44" width="82" height="96" rx="14" fill="#14142B"/>
<circle cx="113" cy="82" r="19" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="6 4"/><circle cx="113" cy="82" r="7" fill="#fff"/>
<text x="113" y="126" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="14" letter-spacing="2" fill="#fff">CODE</text>
<path d="M156 86 H164" stroke="#6C47FF" stroke-width="5" stroke-linecap="round"/><path d="M160 80 L166 86 L160 92" stroke="#6C47FF" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="170" y="52" width="50" height="68" rx="10" fill="#fff" stroke="#6C47FF" stroke-width="3"/>${GB(178, 62, 34)}${GB(178, 90, 34)}
<path d="M100 140 L106 160 H120 L126 140" fill="#2A2A45"/>
<rect x="78" y="166" width="70" height="40" rx="8" fill="#FBFBFD" stroke="#C9CEDC" stroke-width="2" stroke-dasharray="5 4"/>${LK(86, 175)}${LK(116, 175)}
</svg>`;
    const FL = 534;
    const FY = (BT + 116 + C2) / 2 - 44;
    const FB = 'M9 24 L46 66 V90 Q55 98 64 90 V66 L101 24 A46 12 0 0 1 9 24 Z';
    const FCX = Math.round((OX + TK + 26 + WX) / 2);
    const FUN = `<svg class="fn2" style="left:${FCX - 44}px;top:${C2 - 44}px;transform:rotate(-90deg);filter:drop-shadow(-8px 0 14px rgba(108,71,255,.3))" width="88" height="88" viewBox="0 0 110 110">
<defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8F72FF"/><stop offset="1" stop-color="#5530EC"/></linearGradient></defs>
<path d="${FB}" fill="url(#fg)"/>
<ellipse cx="55" cy="24" rx="46" ry="12" fill="#D9CFFF"/>
<ellipse cx="55" cy="25" rx="37" ry="7.5" fill="#4A28D6"/>
<path d="M30 42 L44 58" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/></svg>
<div class="fc" style="left:${FCX}px;transform:translateX(-50%);top:${C2 + 54}px;flex-direction:column;gap:8px">${chips([['code', 'CODE']])}결함 정보 제거</div>`;
    const mk = (name, art, mid, fs) => S[name] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
<div class="why">숨은 결함은 정답 검사에 꼭 필요하지만, <b>본문을 쓰는 모델이 알면 답이 문장에 새어 나온다</b></div>
${box('ink', 86, BT, nm(icDoc('#fff'), '설계도'), KN, full)}
${forkOf(mid ? 'fun' : '', fs)}
<div class="lt2" style="left:${OX + 60}px;top:${C1 - 56}px">걸러내지 않음</div>
<div class="rh" style="top:240px;left:${WX}px;width:${1834 - WX}px"><span class="x">✕</span>결함을 아는 모델이 본문까지 쓰면</div>
${box('bad', WX, R1, nm(icPen('#CC2636'), '작성 모델'), KN, full)}
<div class="ar" style="left:${WX + 384}px;top:${R1 + 96}px">${red(arrowSvg(74, 'r5'))}</div>
${scr(R1, 'red', '"쿠폰을 두 장 겹쳐 쓰는 경우를 꼭 확인하세요"', '문장에 답이 묻어남')}
<div class="rh" style="top:594px;left:${WX}px;width:${1834 - WX}px"><span class="o">✓</span>pAIr: 결함 정보를 걸러서 넘김</div>
${mid || `<div class="asm" style="left:${KX}px;top:${KY}px"><div class="at"><span class="chip code">CODE</span>입력 조립</div>${art}</div>
<div class="ac" style="left:${KX - 20}px;top:${KY + 284}px">나눈 뒤 필요한 것만 다시 묶음</div>
<div class="ar" style="left:${KX + 228}px;top:${C2 - 20}px">${arrowSvg(WX - KX - 228, 'r3')}</div>`}
${box('good', WX, R2, nm(icPen('#6C47FF'), '작성 모델'), KM, ck('상황과 사실') + ck('정해야 할 것') + empty + empty)}
<div class="ar" style="left:${WX + 384}px;top:${R2 + 96}px">${arrowSvg(74, 'r4')}</div>
${scr(R2, 'ok', '"주문 결제에서 쿠폰 할인을 계산하는 기능을 고친다"', '단서 없이 요구사항만 보임')}
<div class="note">숨은 결함과 정답은 정답 생성과 검사에만 사용. 본문 문장은 설명을 위한 예시</div>`, css2() + `
.bx.ink{border:3px solid #14142B}.bx.good{border:3px solid #6C47FF}
.cand{left:${SX}px;width:572px}.gq{font-size:21px}
.ac{position:absolute;width:268px;text-align:center;font-size:19px;font-weight:800;color:#585E73}
.asm{position:absolute;width:228px;background:#fff;border:2px dashed #C9CEDC;border-radius:20px}
.at{display:flex;align-items:center;gap:8px;font-size:19px;font-weight:800;padding:12px 14px 0}
.nmw{display:inline-flex;align-items:center;gap:10px}
.fn2{position:absolute;filter:drop-shadow(0 10px 18px rgba(108,71,255,.3))}
.bx.ink{border:2px solid #D5D7E2;box-shadow:0 26px 54px rgba(20,20,43,.12)}
.bx.ink .bt{background:#14142B;color:#fff;margin:-20px -24px 14px;padding:14px 24px;border-radius:19px 19px 0 0}
.bx.ink .kn.y{background:rgba(255,255,255,.14);color:#D9CFFF}
.fn{position:absolute;width:132px;height:132px;border-radius:50%;background:#fff;border:3px solid #6C47FF;display:flex;align-items:center;justify-content:center;box-shadow:0 20px 44px rgba(108,71,255,.18)}
.fc{position:absolute;display:flex;align-items:center;gap:10px;font-size:22px;font-weight:800;white-space:nowrap}
.slide>*:not(.label):not(.title):not(.why):not(.foot):not(.pg):not(.note){translate:0 56px}
.note{display:none}
`);
    mk('03b9', asm); mk('03b10', ARM); mk('03b11', MACH); mk('03b12', '', FUN, 'curve'); mk('03b13', '', FUN, 'curve'); mk('03b14', '', FUN, 'two'); mk('03b15', '', FUN, 'twoCurve');
  }
  for (const [vk, vname] of [['wall', '03b5'], ['card', '03b6'], ['rows', '03b7']])
  S[vname] = frame(4, 'GENERATION', '결함 정보 분리를 통한 정답 유출 차단', `
<div class="rh" style="top:240px"><span class="x">✕</span>결함을 아는 모델이 본문까지 쓰면</div>
${box('src', 86, R1, '설계도', KN, full)}
${TOP[vk]}
${box('bad', 740, R1, '작성 모델', KN, full)}
<div class="ar" style="left:1132px;top:${R1 + 96}px">${arrowSvg(90, 'r5').replace(/#6C47FF/g, '#CC2636')}</div>
${scr(R1, 'red', '"쿠폰을 두 장 겹쳐 쓰는 경우를 꼭 확인하세요"', '문장에 답이 묻어남')}
<div class="rh" style="top:594px"><span class="o">✓</span>pAIr: 결함 정보를 걸러서 넘김<span class="gs">숨은 결함과 정답은 정답 생성과 검사에만 사용</span></div>
${box('src', 86, R2, '설계도', KN, full)}
${MID[vk]}
${box('dst', 740, R2, '작성 모델', KM, ck('상황과 사실') + ck('정해야 할 것') + empty + empty)}
<div class="ar" style="left:1132px;top:${R2 + 96}px">${arrowSvg(90, 'r4')}</div>
${scr(R2, 'ok', '"주문 결제에서 쿠폰 할인을 계산하는 기능을 고친다"', '단서 없이 요구사항만 보임')}
<div class="note">본문 문장은 설명을 위한 예시</div>`, css2());
}
function css2() { return `
.fork{position:absolute}
.lt2{position:absolute;left:520px;width:200px;text-align:center;font-size:22px;font-weight:800;color:#CC2636}
.rh{position:absolute;left:86px;width:1748px;display:flex;align-items:center;gap:16px;font-size:30px;font-weight:800;letter-spacing:-.5px}
.cc{position:absolute;left:522px;width:164px;height:172px;background:#14142B;color:#fff;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;box-shadow:0 20px 44px rgba(20,20,43,.2)}
.cc .chip{background:#fff;color:#14142B}.ct{font-size:24px;font-weight:800}.cs{font-size:18px;font-weight:700;color:#C9CEDC;text-align:center;line-height:1.35}
.rl{position:absolute;left:470px;width:270px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:19px;font-weight:800;text-align:center}
.rl.red2{color:#CC2636}
.gs{margin-left:auto;font-size:22px;font-weight:700;color:#585E73}
.x,.o{width:42px;height:42px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:22px}
.x{background:#CC2636}.o{background:#6C47FF}
.bx{position:absolute;width:380px;height:232px;background:#fff;border-radius:22px;padding:20px 24px;box-shadow:0 20px 44px rgba(20,20,43,.08)}
.bx.src{border:3px solid #6C47FF}.bx.dst{border:2px solid #E1E2EE}.bx.bad{border:3px solid #CC2636}
.bt{display:flex;align-items:center;justify-content:space-between;font-size:30px;font-weight:800;margin-bottom:14px}
.gr{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.kn{font-size:17px;font-weight:800;padding:5px 11px;border-radius:8px}.kn.y{background:#F1EDFF;color:#6C47FF}.kn.n2{background:#EEEFF4;color:#585E73}
.ck{font-size:20px;font-weight:700;background:#F4F5F8;border-radius:11px;height:62px;padding:0 14px;display:flex;gap:8px;align-items:center;white-space:nowrap}
.ck.lk{background:#F1EDFF;color:#6C47FF;font-weight:800;padding:0 10px;gap:6px;letter-spacing:-.6px}.ck svg{flex:none}
.ck.em{background:none;border:2px dashed #D5D7E2;color:#A3A7B8;justify-content:center}
.long{position:absolute;left:480px;text-align:center}.lt{font-size:22px;font-weight:800;color:#CC2636;margin-top:-76px;margin-bottom:46px}
.ar{position:absolute}
.flt{position:absolute;left:560px;width:80px;text-align:center}
.fb{width:18px;height:232px;margin:0 auto;border-radius:9px;background:repeating-linear-gradient(180deg,#14142B 0 22px,#FBFBFD 22px 31px)}
.fl{position:absolute;top:244px;left:-60px;width:200px;font-size:21px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px}
.cand{position:absolute;left:1240px;width:594px;height:232px;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 24px 50px rgba(20,20,43,.10)}
.cand.red{border:3px solid #CC2636}.cand.ok{border:3px solid #6C47FF}
.bar{height:44px;background:#F4F5F8;display:flex;align-items:center;gap:9px;padding:0 18px}.bar i{width:12px;height:12px;border-radius:50%}.bar span{margin-left:10px;font-size:18px;font-weight:700;color:#585E73}
.bar i:nth-child(1){background:#FF5F57}.bar i:nth-child(2){background:#FEBC2E}.bar i:nth-child(3){background:#28C840}
.cb{padding:18px 24px}.ln{height:12px;border-radius:6px;background:#ECEDF3;margin-bottom:12px}
.gq{font-size:22px;font-weight:800;border-radius:11px;padding:12px 16px}
.red .gq{background:#FDE7EA;color:#CC2636}.ok .gq{background:#F4F5F8;color:#14142B}
.cv{font-size:24px;font-weight:800;margin-top:14px}.red .cv{color:#CC2636}.ok .cv{color:#6C47FF}
.note{position:absolute;right:86px;top:952px;font-size:18px;font-weight:600;color:#8E93A6}
`;
}

// ---------- 3. problem (B) ----------
{
  const sq = Array.from({ length: 33 }, (_, i) => `<i class="${i >= 22 ? 'bad' : ''}"></i>`).join('');
  const doc = Array.from({ length: 14 }, (_, i) => `<i class="${[4, 5, 10].includes(i) ? 'hit' : ''}" style="width:${[92, 78, 88, 64, 90, 82, 70, 94, 60, 86, 80, 72, 90, 56][i]}%"></i>`).join('');
  const li3 = () => '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>';
  const src2 = '<div class="src">평가 응시 54개 중 11개가 5점 넘게 흔들림</div>';
  // A: same attempt scored 3 times as bars of different length
  const bars = `<div class="sb"><div class="sbh">${li3()}<b>같은 응시</b></div>${[['1회', 58], ['2회', 70], ['3회', 64]].map(([t, w]) => `<div class="sr"><span>${t}</span><div class="st2"><i style="width:${w}%"></i></div></div>`).join('')}<div class="gap"><em>12점 차이</em></div></div>${src2}`;
  // B: gauge with three needles
  const nd = a => `<line x1="160" y1="150" x2="${160 + 118 * Math.cos(Math.PI * (1 - a))}" y2="${150 - 118 * Math.sin(Math.PI * (1 - a))}" stroke="#CC2636" stroke-width="5" stroke-linecap="round"/>`;
  const arcP = (a0, a1, r) => `M${160 + r * Math.cos(Math.PI * (1 - a0))} ${150 - r * Math.sin(Math.PI * (1 - a0))} A${r} ${r} 0 0 1 ${160 + r * Math.cos(Math.PI * (1 - a1))} ${150 - r * Math.sin(Math.PI * (1 - a1))}`;
  const gauge = `<div class="gg"><svg width="320" height="175" viewBox="0 0 320 175"><path d="${arcP(0, 1, 135)}" stroke="#E4E5EF" stroke-width="22" fill="none" stroke-linecap="round"/><path d="${arcP(0.58, 0.70, 135)}" stroke="#CC2636" stroke-opacity=".35" stroke-width="22" fill="none"/>${nd(0.58)}${nd(0.64)}${nd(0.70)}<circle cx="160" cy="150" r="12" fill="#14142B"/></svg><div class="ggl">같은 응시, 채점할 때마다 다른 점수</div></div>${src2}`;
  const card = (k, num, unit, desc, vis, fix) => `<div class="c pc"><div class="k">${k}</div><div class="num">${num}<small>${unit}</small></div><div class="ds">${desc}</div><div class="vis">${vis}</div><div class="fx"><span class="k">SOLUTION</span><b>${fix}</b></div></div>`;
  S['pr'] = frame(3, 'PROBLEM', 'LLM 단독 생성과 채점의 신뢰성 한계', `
<div class="pb">
${card('GENERATION', '33', '% 버림', '한 번에 만든 과제 중 쓸 수 없어 버린 비율', `<div class="tk3">${[0, 1, 2].map(i => `<div class="tk${i === 2 ? ' x' : ''}">${li3('file')}<i></i><i></i><i style="width:55%"></i>${i === 2 ? '<b class="stamp">버림</b>' : ''}</div>`).join('')}</div><div class="src">한 번에 생성하던 방식, 33개 중 11개 버림</div>`, '단계별 생성과 부분 재생성')}
${card('SCORING', '12', '점', '같은 응시를 3번 채점했을 때 최대 차이', process.env.PRV === 'B' ? gauge : bars, '판정과 점수 분리')}
${card('MATERIAL', '25,900', '자', '비개발 과제 자료 하나의 최대 길이', `<div class="dc">${doc}</div><div class="dn">채점에 필요한 건<br><b>몇 줄뿐</b></div>`, 'RAG로 필요한 부분만 검색')}
</div>`, `
.pb{position:absolute;left:86px;top:240px;width:1748px;height:730px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px}
.pc{display:flex;flex-direction:column;padding:38px 40px}
.num{font-size:104px;font-weight:800;color:#CC2636;letter-spacing:-3px;line-height:1;margin-top:26px}.num small{font-size:56px;margin-left:4px;letter-spacing:0}
.ds{font-size:25px;font-weight:700;margin-top:16px;line-height:1.4}
.vis{flex:1;display:flex;flex-direction:column;justify-content:center;position:relative}
.sq{display:grid;grid-template-columns:repeat(11,1fr);gap:9px}.sq i{aspect-ratio:1;border-radius:7px;background:#E4E5EF}.sq i.bad{background:#CC2636}
.lg{display:flex;gap:26px;margin-top:22px;font-size:20px;font-weight:700;color:#585E73}.lg span{display:flex;align-items:center;gap:9px}.lg i{width:18px;height:18px;border-radius:5px;background:#E4E5EF}.lg i.bad{background:#CC2636}
.rng{position:relative;height:150px}
.ln{position:absolute;left:6%;right:6%;top:96px;height:4px;background:#E1E2EE}
.br{position:absolute;left:6%;right:6%;top:20px;height:34px;border:3px solid #CC2636;border-bottom:none;border-radius:8px 8px 0 0;font-size:0}
.br::after{content:'최대 12점 차이';position:absolute;top:-17px;left:50%;transform:translateX(-50%);padding:4px 14px;border-radius:8px;color:#fff;background:#CC2636;font-size:20px;font-weight:800;line-height:1.2;white-space:nowrap}
.dt{position:absolute;top:84px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:12px;white-space:nowrap}.dt i{width:28px;height:28px;border-radius:50%;background:#14142B;border:5px solid #fff;box-shadow:0 0 0 2px #14142B}.dt span{font-size:20px;font-weight:700;color:#585E73}
.num small{font-size:48px}
.pc>.k{font-size:24px;color:#14142B;letter-spacing:5px}.fx .k{font-size:19px!important}
.sb{display:flex;flex-direction:column;gap:12px;position:relative}
.sbh{display:flex;align-items:center;gap:10px;color:#6C47FF;font-size:20px;margin-bottom:4px}.sbh b{color:#14142B;font-weight:800}
.sr{display:flex;align-items:center;gap:14px}.sr span{font-size:20px;font-weight:700;color:#585E73;width:40px}
.st2{flex:1;height:30px;border-radius:8px;background:#F1F2F7;position:relative}.st2 i{position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:linear-gradient(90deg,#D9CFFF,#6C47FF)}
.gap{position:absolute;left:calc(54px + (100% - 54px) * .58);width:calc((100% - 54px) * .12);top:44px;bottom:-12px;border-left:3px dashed #CC2636;border-right:3px dashed #CC2636;background:rgba(204,38,54,.1)}
.gap em{position:absolute;bottom:-34px;left:50%;transform:translateX(-50%);font-style:normal;white-space:nowrap;font-size:20px;font-weight:800;color:#CC2636}
.sb+.src{margin-top:54px}
.gg{display:flex;flex-direction:column;align-items:center}.ggl{font-size:20px;font-weight:800;color:#CC2636;margin-top:6px}
.tk3{display:flex;gap:18px}
.tk{position:relative;flex:1;height:190px;background:#fff;border:2px solid #E1E2EE;border-radius:16px;padding:20px 18px;display:flex;flex-direction:column;gap:12px;color:#6C47FF;box-shadow:0 14px 30px rgba(20,20,43,.06)}
.tk i{display:block;height:9px;border-radius:5px;background:#E4E5EF}
.tk.x{border-color:#F3C9CF;background:#FFF7F8;color:#E8A3AB}.tk.x i{background:#F6DDE0}
.stamp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-14deg);border:4px solid #CC2636;color:#CC2636;font-size:30px;font-weight:800;padding:4px 16px;border-radius:10px;background:rgba(255,255,255,.85);white-space:nowrap}
.src{font-size:19px;font-weight:600;color:#8E93A6;margin-top:20px}
.rul{position:relative;height:150px;margin-top:10px}
.bar{position:absolute;left:0;right:0;top:92px;height:12px;border-radius:6px;background:#E4E5EF}
.band{position:absolute;left:52%;width:12%;top:70px;height:56px;border-radius:8px;background:rgba(204,38,54,.18);border:3px solid #CC2636}
.band span{position:absolute;bottom:72px;left:50%;transform:translateX(-50%);white-space:nowrap;text-align:center;font-size:20px;font-weight:800;color:#CC2636;line-height:1.3}
.tks{position:absolute;left:0;right:0;top:136px}.tks span{position:absolute;transform:translateX(-50%);font-size:18px;font-weight:700;color:#8E93A6;font-family:'JetBrains Mono',monospace}
.dc{width:62%;background:#fff;border:2px solid #E1E2EE;border-radius:14px;padding:22px 20px;display:flex;flex-direction:column;gap:9px;box-shadow:0 14px 30px rgba(20,20,43,.06)}.dc i{height:8px;border-radius:4px;background:#E4E5EF}.dc i.hit{background:#6C47FF}
.dn{position:absolute;right:0;top:50%;transform:translateY(-50%);font-size:21px;font-weight:700;color:#585E73;line-height:1.45;text-align:right}.dn b{color:#6C47FF;font-size:26px}
.fx{border-top:1.5px solid #E4E5EF;padding-top:20px;display:flex;flex-direction:column;gap:8px}.fx .k{font-size:16px;color:#6C47FF}.fx b{font-size:27px;font-weight:800}
`);
}

// ---------- 4. quality gate (B) ----------
S['04'] = frame(4, 'GENERATION', '품질 기준의 코드화와 검증 게이트', `
<div class="bento">
  <div class="c hero grad"><div class="k" style="color:#D9CFFF">GOOD TASK CRITERIA</div>
    <div class="big">기준 문서의<br>필수 조건을<br>자동 검사로</div>
    <div class="m">하나라도 어기면 과제 풀에 넣지 않음</div></div>
  <div class="c"><div class="tp"><div class="k">M1 SOLVABLE</div>${chips([['code', 'CODE']])}</div><div class="h">풀 수 있다</div><div class="d">정답을 실제로 실행해 모든 사례 일치 확인</div></div>
  <div class="c"><div class="tp"><div class="k">M5 NO LEAK</div>${chips([['llm', 'CROSS MODEL']])}</div><div class="h">답을 알려 주지 않는다</div><div class="d">만든 모델과 다른 회사 모델이 정답 유출을 다시 검사</div></div>
  <div class="c"><div class="tp"><div class="k">M8 EQUIVALENCE</div>${chips([['code', 'CODE']])}</div><div class="h">세 언어가 같은 문제</div><div class="d">같은 입력이면 세 언어 정답의 출력이 같아야 통과</div></div>
  <div class="c agentc"><div class="k" style="color:#0E8A5F">AGENTS IN GATE</div>
    <div class="ag"><b>AI 단독 풀이</b>${chips([['agent', 'ON']])}</div><div class="d2">응시자 AI처럼 혼자 풀어 함정이 통하는지 확인</div>
    <div class="ag"><b>일관성 검수</b>${chips([['shadow', 'SHADOW']])}</div><div class="d2">자료 속 숫자, 날짜 모순 탐색</div></div>
</div>`, `
.tp{display:flex;justify-content:space-between;align-items:center}
.bento{position:absolute;left:86px;top:240px;width:1748px;height:730px;display:grid;grid-template-columns:1.1fr 1fr 1fr;grid-template-rows:1fr 1fr;gap:24px}
.hero{grid-row:span 2;display:flex;flex-direction:column}
.big{font-size:66px;font-weight:800;line-height:1.18;letter-spacing:-2px;margin-top:40px}
.m{margin-top:auto;font-size:26px;font-weight:700;color:#EDE7FF}
.h{font-size:38px;font-weight:800;margin:18px 0 14px;letter-spacing:-1px}
.d{font-size:23px;color:#585E73;font-weight:600;line-height:1.5;margin-bottom:22px}
.agentc{background:#F3FBF7;border-color:#BFE8D5}
.ag{display:flex;align-items:center;gap:14px;margin-top:18px;font-size:32px}.ag b{font-weight:800}
.d2{font-size:22px;color:#585E73;font-weight:600;margin-top:8px}
`);

// ---------- 5. yield (A) ----------
{
  const gates = ['설계도', '본문', '정답', '게이트'];
  S['05'] = frame(5, 'GENERATION', '부분 재생성을 통한 생성 수율 개선', `
<div class="lane">
  ${gates.map((g, i) => `<div class="gate ${i === 2 ? 'fail' : ''}" style="left:${i * 300}px"><div class="gn">${g}</div></div>`).join('')}
  <div class="tok" style="left:-150px"></div>
  <svg class="loop" width="900" height="200" viewBox="0 0 900 200"><path d="M690 40 C690 170, 610 170, 610 170 L 380 170 C 330 170, 330 40, 330 40" stroke="#CC2636" stroke-width="6" fill="none" stroke-dasharray="14 10" stroke-linecap="round"/><path d="M314 62 L330 34 L346 62" stroke="#CC2636" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <div class="lb">실패한 단계만 다시 생성</div>
  <div class="out">${arrowSvg(150, 'o')}<div class="pool">과제 풀</div></div>
</div>
<div class="rej"><span class="k" style="color:#CC2636">REJECTED</span><s>함정을 아는 모델이 직접 고치기</s><em>6개 중 0~1개 성공</em></div>
<div class="nums">
  <div class="nu"><span class="k">한 번에 생성</span><b class="g">67%</b><i>22/33</i></div>
  <div class="ar2">${arrowSvg(110, 'n')}</div>
  <div class="nu"><span class="k">개발 최종</span><b>73%</b><i>통과 과제당 $0.79</i></div>
  <div class="nu"><span class="k">비개발 최종</span><b>85%</b><i>통과 과제당 $0.39</i></div>
</div>`, `
.lane{position:absolute;left:250px;top:300px;width:1300px;height:300px}
.gate{position:absolute;top:0;width:220px;height:150px;border-radius:22px;background:#fff;border:2px solid #E1E2EE;box-shadow:0 22px 46px rgba(20,20,43,.08);display:flex;align-items:center;justify-content:center}
.gate.fail{border:3px solid #CC2636;box-shadow:0 22px 46px rgba(204,38,54,.18)}
.gn{font-size:36px;font-weight:800}
.lane::before{content:'';position:absolute;left:-150px;right:-40px;top:73px;height:4px;background:#E1E2EE;z-index:-1}
.tok{position:absolute;top:45px;width:80px;height:60px;border-radius:12px;background:#6C47FF;box-shadow:0 14px 30px rgba(108,71,255,.4)}
.loop{position:absolute;left:0;top:120px}
.lb{position:absolute;left:390px;top:300px;font-size:28px;font-weight:800;color:#CC2636}
.out{position:absolute;left:1170px;top:55px;display:flex;align-items:center;gap:14px}
.pool{font-size:32px;font-weight:800;padding:26px 30px;border-radius:20px;background:#14142B;color:#fff}
.rej{position:absolute;left:1180px;top:640px;display:flex;flex-direction:column;gap:8px;padding:24px 30px;border-radius:20px;background:#FFF7F8;border:1.5px solid #F3C9CF;width:560px}
.rej s{font-size:28px;font-weight:800;text-decoration-color:#CC2636;text-decoration-thickness:3px}.rej em{font-style:normal;font-size:23px;color:#585E73;font-weight:600}
.nums{position:absolute;left:86px;top:800px;display:flex;align-items:flex-end;gap:60px}
.nu{display:flex;flex-direction:column}.nu b{font-size:96px;font-weight:800;color:#6C47FF;letter-spacing:-3px;line-height:1.05}.nu b.g{color:#B7BBCB}
.nu i{font-style:normal;font-size:22px;color:#585E73;font-weight:600}
.ar2{padding-bottom:60px}
`);
}

// ---------- 7. yield, new (A: lane + numbers, B: before/after) ----------
{
  const IC = {
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    ok: '<path d="M20 6 9 17l-5-5"/>',
    redo: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  };
  const ic = (k, s = 36, w = 2.1) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const steps = [['layers', '설계도'], ['file', '글'], ['code', '시작 코드'], ['check', '정답과 사례'], ['clip', '관련 자료'], ['shield', '확인']];
  const SRC = '18차 생성 배치 12개(개발 6, 비개발 6), 12-10';

  // A: step lane with one failed step looping on itself, numbers below
  const lane = steps.map(([k, n], i) => {
    const st = i < 3 ? 'kept' : i === 3 ? 'fail' : 'next';
    const tag = st === 'kept' ? `<span class="tg ok">${ic('ok', 20, 3)}유지</span>` : st === 'fail' ? `<span class="tg bad">실패</span>` : '';
    return `<div class="ls ${st}"><div class="li">${ic(k, 40, 2)}</div><div class="ln2">${n}</div>${tag}</div>`;
  }).join('');
  const A = `
<div class="c top"><div class="k">REBUILD ONLY THE FAILED STEP</div>
  <div class="lane2">${lane}
    <svg class="self" width="250" height="120" viewBox="0 0 250 120"><path d="M70 112 C70 30, 180 30, 180 104" stroke="#6C47FF" stroke-width="6" fill="none" stroke-dasharray="14 10" stroke-linecap="round"/><path d="M164 86 L180 110 L196 86" stroke="#6C47FF" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <div class="selfl">${ic('redo', 26, 2.6)}이 단계만 다시 생성</div>
  </div>
  <div class="note2">앞 단계 결과는 그대로 두고, 실패 원인이 있는 단계만 다시 만듦</div></div>
<div class="row3">
  <div class="c nb"><div class="k">FIRST ATTEMPT</div><div class="v">75<small>%</small></div><div class="d">첫 시도에 모든 검사 통과 (9/12)</div></div>
  <div class="c nb grad"><div class="k" style="color:#D9CFFF">FINAL</div><div class="v">100<small>%</small></div><div class="d" style="color:#EDE7FF">부분 재생성 뒤 최종 통과 (12/12)</div></div>
  <div class="c nb"><div class="k">DISCARDED</div><div class="v">0<small>개</small></div><div class="d">버린 과제 <s>한 번에 생성할 때 33%</s></div></div>
</div>
<div class="src3">${SRC}</div>`;

  // B: before / after columns
  const flow = (items, cls) => `<div class="fl ${cls}">${items.map(([k, t, x], i) => `${i ? `<div class="fa">${arrowDown(cls === 'old' ? '#C9CCD8' : '#6C47FF')}</div>` : ''}<div class="fs ${x || ''}">${ic(k, 34, 2.2)}<b>${t}</b></div>`).join('')}</div>`;
  const B = `
<div class="ba">
  <div class="c col old"><div class="k">BEFORE</div><div class="h3">한 번에 생성</div>
    ${flow([['file', '과제 전체를 한 번에'], ['shield', '검사 하나라도 실패'], ['trash', '과제 통째로 버림', 'bad']], 'old')}
    <div class="big3 r">33<small>% 버림</small></div></div>
  <div class="mid">${arrowSvg(120, 'ba')}</div>
  <div class="c col now"><div class="k">AFTER</div><div class="h3">단계별 생성</div>
    ${flow([['layers', '6단계로 나눠 생성'], ['redo', '실패한 단계만 다시', 'hot'], ['db', '통과한 과제만 풀에 저장', 'ok']], 'now')}
    <div class="big3">0<small>개 버림</small></div><div class="sub3">첫 시도 75%에서 최종 100%</div></div>
</div>
<div class="src3">${SRC}</div>`;

  // C: B's before/after layout, each side shows the same 6 steps; before throws all away, after redoes one step
  const SN = ['설계도', '글', '시작 코드', '정답과 테스트 케이스', '관련 자료', '확인'];
  const rows = side => steps.map(([k], i) => {
    const n = SN[i];
    const fail = i === 3;
    let tag = '';
    if (side === 'old') tag = fail ? '<span class="t2 bad">실패</span>' : '';
    else tag = i < 3 ? `<span class="t2 ok">${ic('ok', 18, 3)}유지</span>` : fail ? `<span class="t2 redo">${ic('redo', 20, 2.6)}이 단계만 다시</span>` : `<span class="t2 ok">${ic('ok', 18, 3)}통과</span>`;
    return `<div class="r2 ${fail ? 'f' : ''}">${ic(k, 28, 2.2)}<b>${n}</b>${tag}</div>`;
  }).join('');
  const C = `
<div class="ba">
  <div class="c col old"><div class="k">BEFORE</div><div class="h3">한 번에 생성</div>
    <div class="stk old"><div class="trash">${ic('trash', 34, 2.4)}<b>전체 버림</b></div>${rows('old')}</div>
    <div class="big3 r">33<small>% 버림</small></div></div>
  <div class="mid">${arrowSvg(120, 'ca')}</div>
  <div class="c col now"><div class="k">AFTER</div><div class="h3">단계별 생성</div>
    <div class="stk">${rows('now')}</div>
    <div class="nrow"><div class="big3">0<small>개 버림</small></div><div class="sub3">첫 시도 75%에서<br>최종 100%</div></div></div>
</div>
<div class="src3">${SRC}</div>`;

  S['yd'] = frame(7, 'GENERATION', '부분 재생성을 통한 생성 수율 개선', process.env.PRV === 'B' ? B : process.env.PRV === 'C' ? C : A, `
.stk{position:relative;display:flex;flex-direction:column;gap:9px;margin-top:22px}
.r2{display:flex;align-items:center;gap:14px;height:46px;padding:0 18px;border-radius:12px;background:#fff;border:2px solid #E1E2EE;color:#6C47FF;font-size:23px}.r2 b{color:#14142B;font-weight:800;flex:1}
.r2.f{border:3px solid #CC2636;color:#CC2636}
.now .r2.f{border-color:#6C47FF;background:#F1EDFF;color:#6C47FF;box-shadow:0 14px 30px rgba(108,71,255,.2)}
.stk.old .r2{color:#B7BBCB}.stk.old .r2 b{color:#8E93A6}.stk.old .r2.f{color:#CC2636}.stk.old .r2.f b{color:#CC2636}
.stk.old::after{content:'';position:absolute;inset:-8px;border:3px dashed #CC2636;border-radius:18px;background:rgba(204,38,54,.05)}
.trash{position:absolute;right:-6px;top:-30px;z-index:2;display:flex;align-items:center;gap:8px;background:#CC2636;color:#fff;padding:8px 16px;border-radius:12px;font-size:22px;transform:rotate(-4deg)}.trash b{font-weight:800}
.t2{display:inline-flex;align-items:center;gap:5px;font-size:18px;font-weight:800;padding:4px 10px;border-radius:8px;white-space:nowrap}
.t2.ok{background:#F1EDFF;color:#6C47FF}.t2.bad{background:#CC2636;color:#fff}.t2.redo{background:#6C47FF;color:#fff}
.nrow{display:flex;align-items:flex-end;gap:28px;margin-top:auto}.nrow .sub3{margin:0 0 8px;line-height:1.35}
.col .big3{margin-top:auto}.nrow .big3{margin-top:0}
.col{padding:30px 38px}
`+`
.top{position:absolute;left:86px;top:240px;width:1748px;height:380px;box-sizing:border-box}
.lane2{position:relative;display:flex;gap:22px;margin-top:96px}
.ls{position:relative;flex:1;height:150px;background:#fff;border:2px solid #E1E2EE;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#6C47FF;box-shadow:0 16px 34px rgba(20,20,43,.06)}
.ln2{font-size:28px;font-weight:800;color:#14142B}
.ls.kept{background:#FAFAFD}
.ls.fail{border:3px solid #CC2636;color:#CC2636;box-shadow:0 22px 46px rgba(204,38,54,.16)}
.ls.next{opacity:.45}
.tg{position:absolute;top:-16px;right:14px;display:inline-flex;align-items:center;gap:4px;font-size:17px;font-weight:800;padding:4px 10px;border-radius:8px;white-space:nowrap}
.tg.ok{background:#F1EDFF;color:#6C47FF}.tg.bad{background:#CC2636;color:#fff}
.self{position:absolute;left:786px;top:-118px}
.selfl{position:absolute;left:1000px;top:-100px;display:flex;align-items:center;gap:10px;font-size:26px;font-weight:800;color:#6C47FF;white-space:nowrap}
.note2{font-size:22px;font-weight:600;color:#585E73;margin-top:26px}
.row3{position:absolute;left:86px;top:644px;width:1748px;height:290px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px}
.nb{display:flex;flex-direction:column}
.nb .v{font-size:110px;font-weight:800;letter-spacing:-3px;line-height:1;margin-top:18px;color:#6C47FF}.nb.grad .v{color:#fff}.nb .v small{font-size:50px;margin-left:4px;letter-spacing:0}
.nb .d{font-size:24px;font-weight:700;margin-top:auto;color:#585E73}.nb .d s{display:block;font-size:20px;color:#8E93A6;margin-top:6px;text-decoration-color:#CC2636;text-decoration-thickness:2px}
.c .k{font-size:22px;letter-spacing:5px}
.src3{position:absolute;left:86px;top:950px;font-size:19px;font-weight:600;color:#8E93A6}
.ba{position:absolute;left:86px;top:240px;width:1748px;height:690px;display:flex;align-items:stretch;gap:20px}
.col{flex:1;display:flex;flex-direction:column}
.col.old{background:#F7F8FB;border-color:#E4E5EF}.col.now{border:3px solid #6C47FF;box-shadow:0 30px 70px rgba(108,71,255,.18)}
.h3{font-size:44px;font-weight:800;letter-spacing:-1px;margin-top:10px}
.mid{display:flex;align-items:center}
.fl{display:flex;flex-direction:column;align-items:flex-start;margin-top:26px}
.fs{display:flex;align-items:center;gap:16px;padding:16px 24px;border-radius:16px;background:#fff;border:2px solid #E1E2EE;font-size:27px;color:#6C47FF}.fs b{color:#14142B;font-weight:800}
.old .fs{color:#8E93A6}
.fs.bad{border-color:#F3C9CF;background:#FFF7F8;color:#CC2636}.fs.bad b{color:#CC2636}
.fs.hot{border:3px solid #6C47FF;background:#F1EDFF}.fs.ok{background:#F1EDFF;border-color:#D9CFFF}
.fa{margin-left:30px;height:56px;overflow:hidden}.fa svg{height:56px;width:32px}
.big3{font-size:96px;font-weight:800;letter-spacing:-3px;line-height:1;margin-top:auto;color:#6C47FF}.big3.r{color:#CC2636}.big3 small{font-size:42px;margin-left:6px;letter-spacing:0}
.sub3{font-size:24px;font-weight:700;color:#585E73;margin-top:10px}
`);
}

// ---------- 3 PROBLEM, scene style ----------
{
  const P = {
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    stack: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    redo: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
    split: {
      A: '<path d="M8 19H5c-1 0-2-1-2-2V7c0-1 1-2 2-2h3"/><path d="M16 5h3c1 0 2 1 2 2v10c0 1-1 2-2 2h-3"/><line x1="12" x2="12" y1="4" y2="20"/>',
      B: '<rect width="8" height="6" x="5" y="4" rx="1"/><rect width="8" height="6" x="11" y="14" rx="1"/>',
      C: '<path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="8" x2="8" y1="2" y2="5"/><line x1="2" x2="5" y1="8" y2="8"/><line x1="16" x2="16" y1="19" y2="22"/><line x1="19" x2="22" y1="16" y2="16"/>',
    }[process.env.PRV || 'A'],
    search: CHIP_IC.rag,
  };
  const pi = (k, s = 30, w = 2.2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[k]}</svg>`;
  const lines = n => Array.from({ length: n }, (_, i) => `<i style="width:${[92, 70, 84, 60, 88, 76][i % 6]}%"></i>`).join('');
  // generation: three task cards, last one stamped
  const gen = `<div class="sg">${[0, 1, 2].map(i => `<div class="tk2 ${i === 2 ? 'x' : ''}" style="left:${i * 150}px;top:${i * 26}px;transform:rotate(${[-4, 1, 5][i]}deg)">${pi('file', 30)}${lines(3)}${i === 2 ? '<b class="stp">버림</b>' : ''}</div>`).join('')}</div>`;
  // scoring: one attempt, three different scores on a line
  const dots = [0.12, 0.88, 0.55];
  const sco = `<div class="ss"><div class="att">${pi('file', 30)}<b>같은 응시를 3번 채점</b></div>
    <div class="bars3">${[58, 70, 64].map(w => `<div class="b3"><i style="width:${w}%"></i></div>`).join('')}<div class="gap3"><em>12점 차이</em></div></div></div>`;
  // material: long document, few highlighted lines
  const mat = `<div class="sm"><div class="doc2">${Array.from({ length: 13 }, (_, i) => `<i class="${[4, 5, 10].includes(i) ? 'hit' : ''}" style="width:${[92, 70, 84, 60, 88, 76, 90, 66, 82, 72, 86, 64, 80][i]}%"></i>`).join('')}<div class="fade"></div></div><div class="dn2">채점에 필요한 건<br><b>몇 줄뿐</b></div></div>`;
  const col = (k, scene, num, unit, desc, sol, sic) => `<div class="pcol"><div class="pk">${k}</div><div class="scn">${scene}</div>
    <div class="pnum">${num}<small>${unit}</small></div><div class="pds">${desc}</div>
    <div class="solw"><div class="pdn">${arrowDown('#C9B8FF')}</div><div class="sol">${pi(sic, 28, 2.4)}${sol}</div></div></div>`;
  S['pr2'] = frame(3, 'PROBLEM', 'LLM 단독 생성과 채점의 신뢰성 한계', `
<div class="p3">
${col('과제 생성 실패', gen, '33', '%', '한 번에 만든 과제 중 버린 비율', '단계별 생성과 부분 재생성', 'redo')}
${col('채점 점수 흔들림', sco, '12', '점', '같은 응시를 3번 채점한 최대 차이', '판정과 점수 분리', 'split')}
</div>`, `
.p3{grid-template-columns:1fr 1fr!important;gap:60px!important;width:1400px!important;left:260px!important}
.p3::after{content:'';position:absolute;left:50%;top:40px;bottom:40px;border-left:2px dashed #D9CFFF}.scn{width:560px!important}
.p3{position:absolute;left:86px;top:240px;width:1748px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:60px}
.pcol{display:flex;flex-direction:column;align-items:flex-start}
.pk{font-size:32px;font-weight:800;color:#14142B;letter-spacing:-.5px}
.solw{display:flex;flex-direction:column;align-items:center;margin-top:6px}
.pdn{margin:10px 0 4px!important}
.bars3{position:absolute;left:0;top:110px;width:470px;display:flex;flex-direction:column;gap:16px}
.b3{height:38px;border-radius:10px;background:#F1F2F7;position:relative}.b3 i{position:absolute;left:0;top:0;bottom:0;border-radius:10px;background:linear-gradient(90deg,#D9CFFF,#6C47FF)}
.gap3{position:absolute;left:58%;width:12%;top:-14px;bottom:-14px;border-left:3px dashed #CC2636;border-right:3px dashed #CC2636;background:rgba(204,38,54,.1)}
.gap3 em{position:absolute;bottom:-38px;left:50%;transform:translateX(-50%);font-style:normal;white-space:nowrap;font-size:22px;font-weight:800;color:#CC2636}
.pnum{font-size:72px!important;margin-top:28px!important}.pnum small{font-size:34px!important}
.sol{font-size:34px!important;padding:22px 34px!important;gap:16px!important;border-radius:22px!important}.sol svg{width:38px;height:38px}
.att{left:50%!important;transform:translateX(-50%);white-space:nowrap}
.pcol{align-items:center!important;text-align:center}
.sg{left:26px!important}.ss{left:22px!important}.bars3{left:15px!important}.sm{left:40px!important}
.scn{position:relative;width:100%;height:300px;margin-top:22px}
.pnum{font-size:92px;font-weight:800;color:#CC2636;letter-spacing:-3px;line-height:1;margin-top:10px}.pnum small{font-size:44px;margin-left:4px;letter-spacing:0}
.pds{font-size:24px;font-weight:700;color:#585E73;margin-top:10px}
.pdn{margin:14px 0 4px 20px;height:60px;overflow:hidden}.pdn svg{height:60px}
.sol{display:flex;align-items:center;gap:12px;font-size:27px;font-weight:800;color:#14142B;padding:16px 24px;border-radius:18px;background:#fff;border:2px solid #D9CFFF;box-shadow:0 18px 40px rgba(108,71,255,.12)}.sol svg{color:#6C47FF}
.sg{position:absolute;left:10px;top:30px;width:100%;height:100%}
.tk2{position:absolute;width:190px;height:220px;box-sizing:border-box;background:#fff;border:2px solid #E1E2EE;border-radius:20px;padding:24px 22px;display:flex;flex-direction:column;gap:14px;color:#6C47FF;box-shadow:0 26px 50px rgba(20,20,43,.08)}
.tk2 i{display:block;height:10px;border-radius:5px;background:#E4E5EF}
.tk2.x{border-color:#F3C9CF;background:#FFF7F8;color:#E8A3AB}.tk2.x i{background:#F6DDE0}
.stp{position:absolute;left:50%;top:55%;transform:translate(-50%,-50%) rotate(-14deg);border:4px solid #CC2636;color:#CC2636;font-size:34px;font-weight:800;padding:4px 18px;border-radius:12px;background:rgba(255,255,255,.9);white-space:nowrap}
.ss{position:absolute;left:0;top:0;width:500px;height:100%}
.att{position:absolute;left:150px;top:10px;display:flex;align-items:center;gap:12px;padding:18px 24px;border-radius:18px;background:#fff;border:2px solid #E1E2EE;box-shadow:0 22px 44px rgba(20,20,43,.08);color:#6C47FF;font-size:26px}.att b{color:#14142B;font-weight:800}
.br3{position:absolute;left:0;top:80px}
.axl{position:absolute;left:0;top:190px;width:460px;height:80px}
.axl::before{content:'';position:absolute;left:20px;right:0;top:20px;height:4px;border-radius:2px;background:#E1E2EE}
.band{position:absolute;top:4px;height:36px;border-radius:18px;background:rgba(204,38,54,.12);border:3px dashed #CC2636;box-sizing:border-box}
.axl i{position:absolute;top:8px;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:#14142B;border:4px solid #fff;box-shadow:0 6px 14px rgba(20,20,43,.25);box-sizing:border-box}
.axl i span{font-style:normal;position:absolute;top:36px;left:50%;transform:translateX(-50%);font-size:19px;font-weight:800;color:#585E73;white-space:nowrap}
.sm{position:absolute;left:0;top:0;width:100%;height:100%}
.doc2{position:absolute;left:10px;top:0;width:270px;height:300px;box-sizing:border-box;background:#fff;border:2px solid #E1E2EE;border-radius:20px;padding:26px 24px;display:flex;flex-direction:column;gap:11px;box-shadow:0 26px 50px rgba(20,20,43,.08);overflow:hidden}
.doc2 i{height:9px;border-radius:5px;background:#E4E5EF;flex:none}.doc2 i.hit{background:#6C47FF}
.doc2 .fade{position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(180deg,rgba(255,255,255,0),#fff)}
.dn2{position:absolute;left:310px;top:110px;font-size:24px;font-weight:700;color:#585E73;line-height:1.45}.dn2 b{color:#6C47FF;font-size:30px}
`);
}

// ---------- 6 yield, scene style (like slides 2, 4, 5) ----------
{
  const IC = {
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    ok: '<path d="M20 6 9 17l-5-5"/>',
    redo: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  };
  const ic = (k, s = 36, w = 2.1) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const st = [['layers', '설계도'], ['file', '글'], ['code', '시작 코드'], ['check', '정답과<br>테스트 케이스'], ['clip', '관련 자료'], ['shield', '확인']];
  const W = 212, G = 20, L = 86, T = 500;
  const cards = st.map(([k, n], i) => {
    const f = i === 3;
    const tag = i < 3 ? `<span class="kp">${ic('ok', 18, 3)}유지</span>` : '';
    return `<div class="sc ${f ? 'f' : ''}${i === 5 ? ' lv' : ''}" style="left:${L + i * (W + G)}px;top:${T + (f ? -14 : 0)}px"><div class="no mono">0${i + 1}</div><div class="sic">${ic(k, 40, 2)}</div><div class="nm">${n}</div>${tag}</div>`;
  }).join('');
  // the 3 tasks that failed the first attempt in batch 18 (gen-18차_요약.md)
  const rr = [['개발', '시작 코드 검사 실패', '시작 코드 다시', 2],
    ['개발', '숨은 테스트 케이스가<br>경계 오답을 못 가려냄', '테스트 케이스 다시', 4],
    ['비개발', '정답 키 검사 실패', '정답 키 다시', 2]];
  // attempts per task: number of failed tries before passing, and what was redone
  const dev = [[1, '시작 코드'], [0], [3, '테스트 케이스'], [0], [0], [0]];
  const biz = [[0], [1, '정답 키'], [0], [0], [0], [0]];
  const col = ([f, lab]) => `<div class="tc">${Array.from({ length: f }, () => `<i class="pp x">${ic('redo', 16, 3)}</i>`).join('')}<i class="pp ok">${ic('ok', 16, 3.2)}</i>${lab ? `<span class="tl2">${lab}</span>` : ''}</div>`;
  const grp = (name, arr) => `<div class="grp"><div class="gn2">${name}</div><div class="cols">${arr.map(col).join('')}</div></div>`;
  const detail = `<div class="dt8"><div class="dl"><div class="dk">첫 시도에서 최종으로</div><div class="dv">9<small>/12</small>${arrowSvg(70, 'dv')}12<small>/12</small></div></div>
  ${grp('개발 과제 6', dev)}${grp('비개발 과제 6', biz)}
  <div class="lg2"><span><i class="pp x">${ic('redo', 14, 3)}</i>다시 만든 시도</span><span><i class="pp ok">${ic('ok', 14, 3.2)}</i>통과</span></div></div>`;
  IC.brief = '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>';
  const tiles = rd => Array.from({ length: 6 }, (_, i) => `<i class="${rd.includes(i) ? 'rd' : ''}">${rd.includes(i) ? ic('redo', 16, 3) : ''}</i>`).join('');
  const newViz = `<div class="old nw"><span class="ot">이후</span><b>단계별 생성</b><div class="gq"><span class="tg2">${ic('code', 26, 2.4)}개발</span><div class="blk n">${tiles([0, 2])}</div></div><div class="gq"><span class="tg2">${ic('file', 26, 2.2)}비개발</span><div class="blk n">${tiles([1])}</div></div>${arrowSvg(60, 'nb')}<em>0%</em><span class="ob2">버림</span>
  <div class="lg3"><span><i class="t"></i>첫 시도 통과</span><span><i class="t rd">${ic('redo', 16, 3)}</i>실패한 단계만<br>다시 생성해 통과</span></div></div>`;
  const oldViz =`<div class="old"><span class="ot">이전</span><b>한 번에 생성</b><div class="blk">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i === 3 ? 'bad' : ''}"></i>`).join('')}</div>${arrowSvg(60, 'ob')}<span class="bin">${ic('trash', 30, 2.4)}</span><em>33%</em><span class="ob2">통째로 버림</span></div>`;
  const fx = L + 3 * (W + G); // failed card x
  S['yd2'] = frame(6, 'GENERATION', '부분 재생성을 통한 생성 수율 개선', `
<div class="why">한 단계만 틀려도 통째로 버리면, <b>잘 만든 앞 단계까지 버려진다</b></div>
${oldViz}
${cards}
<svg class="loop" style="left:${fx + 6}px;top:${T - 190}px" width="${W - 12}" height="180" viewBox="0 0 200 180"><path d="M40 168 C 10 60, 190 60, 160 168" stroke="#6C47FF" stroke-width="7" fill="none" stroke-dasharray="16 11" stroke-linecap="round"/><path d="M142 150 L160 174 L176 148" stroke="#6C47FF" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
<div class="ll" style="left:${fx + W + 12}px;top:${T - 112}px;transform:none">${ic('redo', 28, 2.6)}실패한 단계만 다시 생성</div>
<div class="toPool" style="left:${L + 6 * (W + G) - 8}px;top:${T + 78}px">${arrowSvg(70, 'yp')}</div>
<div class="pool" style="left:${L + 6 * (W + G) + 70}px;top:${T - 20}px">${ic('db', 44, 2)}<div class="pn">과제 풀</div><div class="pb2">12<small>/12</small></div></div>
${process.env.PRV === 'OLD' ? detail : newViz}`, `
.sc.lv{background:#F1EDFF;border-color:#D9CFFF}
.dt8{position:absolute;left:86px;top:770px;width:1748px;display:flex;gap:20px;align-items:stretch}
.dl{width:420px;flex:none;display:flex;flex-direction:column;justify-content:center}
.dk{font-size:24px;font-weight:800;color:#585E73}
.dv{display:flex;align-items:center;gap:10px;font-size:68px;font-weight:800;color:#6C47FF;letter-spacing:-2px;margin-top:6px}.dv small{font-size:32px;color:#8E93A6;letter-spacing:0;margin-left:-6px}.dv svg{width:70px}
.rc{flex:1;background:#fff;border:2px solid #E1E2EE;border-radius:20px;padding:20px 24px;box-shadow:0 20px 40px rgba(20,20,43,.06);display:flex;flex-direction:column;gap:10px}
.rt2{align-self:flex-start;font-size:17px;font-weight:800;color:#585E73;background:#F4F5F8;padding:3px 10px;border-radius:7px}
.why2{font-size:23px;font-weight:800;color:#CC2636;line-height:1.3;flex:1}
.fx2{display:flex;align-items:center;gap:8px;font-size:21px;font-weight:800;color:#6C47FF}.fx2 b{margin-left:auto;color:#14142B;font-size:20px}
.pool{background:#fff!important;border:2px solid #E1E2EE;color:#6C47FF!important;box-shadow:0 34px 70px rgba(20,20,43,.12)!important}
.pool .pn{color:#14142B!important}.pool .pb2{color:#6C47FF!important}.pool .ps{color:#585E73!important}
.sc{height:200px!important}
.pool{height:250px!important;padding:22px 26px!important}.pool .pn{margin-top:6px!important}.pool .pb2{margin-top:8px!important}
.dt8{top:790px!important}
.sc.f{height:236px!important}
.pool{height:236px!important;padding:26px 28px!important}
.eg{font-size:20px;font-weight:700;color:#8E93A6;margin-left:10px}
.tg2{display:flex;align-items:center;gap:8px;font-size:22px;font-weight:800;color:#14142B;margin-left:14px}.tg2 svg{color:#6C47FF}
.blk.n i:nth-child(7){margin-left:0!important}
.old.nw{gap:18px!important;padding:30px 34px!important;top:780px;font-size:28px}
.old.nw .ot{font-size:22px;padding:6px 14px}.old.nw>b{font-size:32px}
.old.nw .tg2{font-size:28px;margin-left:22px}.old.nw .tg2 svg{width:32px;height:32px}
.blk.n{gap:8px;padding:10px;border-radius:16px}.blk.n i{width:46px;height:46px;border-radius:10px}.blk.n i svg{width:24px;height:24px}
.old.nw .nl{display:none}
.old.nw em{font-size:64px}.old.nw .ob2{font-size:30px}.old.nw svg[width="60"]{width:80px}
.gq{display:flex;flex-direction:column;gap:10px;margin-left:16px}.gq .tg2{margin-left:4px!important;font-size:24px!important}.gq .tg2 svg{width:26px!important;height:26px!important}
.blk.n i{width:42px!important;height:42px!important}
.old.nw{width:1748px;box-sizing:border-box;top:760px!important}
.lg3{margin-left:auto;padding-left:28px;border-left:2px solid #D9CFFF;display:flex;flex-direction:column;gap:14px;font-size:20px;font-weight:700;color:#585E73;line-height:1.25}
.lg3 span{display:flex;align-items:center;gap:12px}
.lg3 .t{width:34px;height:34px;border-radius:8px;background:#6C47FF;flex:none;display:flex;align-items:center;justify-content:center}
.lg3 .t.rd{background:#F1EDFF;color:#6C47FF;box-shadow:inset 0 0 0 2px #6C47FF}
.lgd{position:absolute;left:120px;top:962px;display:flex;align-items:center;gap:10px;font-size:21px;font-weight:700;color:#585E73}.lgd .sw{width:20px;height:20px;border-radius:5px;background:#6C47FF;margin-left:14px}.lgd .sw:first-child{margin-left:0}.lgd .sw.rd{background:#F1EDFF;box-shadow:inset 0 0 0 2px #6C47FF}
.blk{display:flex;gap:5px;padding:7px;border:3px dashed #CC2636;border-radius:12px;background:rgba(204,38,54,.06)}.blk i{width:26px;height:26px;border-radius:6px;background:#D5D7E2}.blk i.bad{background:#CC2636}
.old .bin{width:52px;height:52px;border-radius:50%;background:#FFE9EC;color:#CC2636;display:flex;align-items:center;justify-content:center}
.ob2{font-size:24px;font-weight:800;color:#CC2636}.old svg[width="60"]{opacity:.5}
.old{gap:16px!important;padding:14px 26px!important}
.grp{flex:none;display:flex;flex-direction:column;gap:12px;margin-left:30px}
.gn2{font-size:20px;font-weight:800;color:#585E73}
.cols{display:flex;gap:14px}
.tc{position:relative;width:72px;display:flex;flex-direction:column;align-items:center;gap:8px}
.pp{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;flex:none}
.pp.ok{background:#6C47FF}.pp.x{background:#FFE9EC;color:#CC2636;border:2px solid #F3C9CF;box-sizing:border-box}
.tl2{font-size:16px;font-weight:800;color:#CC2636;text-align:center;line-height:1.2;white-space:nowrap}
.lg2{position:absolute;right:0;top:-6px;display:flex;flex-direction:column;gap:10px;font-size:18px;font-weight:700;color:#585E73}.lg2 span{display:flex;align-items:center;gap:8px}.lg2 .pp{width:26px;height:26px}
.dt8{align-items:flex-start!important;top:770px!important}
.tc{gap:6px;height:150px}.tc .pp{width:30px;height:30px}
.old.nw{top:800px;background:#F7F5FF;border-color:#D9CFFF;color:#585E73}
.old.nw .ot{background:#6C47FF;color:#fff}.old.nw b{color:#14142B}
.blk.n{border:3px solid #D9CFFF;background:#fff}.blk.n i{background:#6C47FF;display:flex;align-items:center;justify-content:center}
.blk.n i:nth-child(7){margin-left:14px}
.blk.n i.rd{background:#F1EDFF;color:#6C47FF;box-shadow:inset 0 0 0 2px #6C47FF}
.nl{display:flex;align-items:center;gap:8px;font-size:19px;font-weight:700;color:#585E73}.nl .sw{width:16px;height:16px;border-radius:4px;background:#6C47FF;margin-left:8px}.nl .sw.rd{background:#F1EDFF;box-shadow:inset 0 0 0 2px #6C47FF}
.old.nw em{color:#6C47FF}.old.nw .ob2{color:#6C47FF}
.tl2{position:absolute;top:148px;left:50%;transform:translateX(-50%)}.dl{justify-content:flex-start!important}
` + `
.old{position:absolute;left:86px;top:266px;display:flex;align-items:center;gap:18px;padding:16px 26px;border-radius:18px;background:#F4F5F8;border:2px dashed #D5D7E2;color:#8E93A6;font-size:24px}
.old b{font-weight:800;color:#585E73}.ot{font-size:18px;font-weight:800;padding:4px 10px;border-radius:8px;background:#E4E5EF;color:#585E73}
.oa{display:flex;align-items:center;gap:8px;color:#CC2636;font-weight:800;margin-left:10px}
.old em{font-style:normal;font-size:40px;font-weight:800;color:#CC2636;letter-spacing:-1px}
.sc{position:absolute;width:${W}px;height:230px;box-sizing:border-box;background:#fff;border:2px solid #E1E2EE;border-radius:24px;padding:24px 22px;box-shadow:0 30px 50px rgba(20,20,43,.08);color:#6C47FF}
.sc .no{font-size:20px;font-weight:700;color:#8E93A6}
.sc .sic{margin-top:14px}
.sc .nm{font-size:30px;font-weight:800;color:#14142B;margin-top:12px;line-height:1.2;letter-spacing:-.5px}
.sc.f{border:3px solid #6C47FF;box-shadow:0 34px 70px rgba(108,71,255,.28)}.sc.f .no{color:#6C47FF}
.kp{position:absolute;right:16px;top:20px;display:inline-flex;align-items:center;gap:4px;font-size:17px;font-weight:800;color:#6C47FF;background:#F1EDFF;padding:4px 10px;border-radius:8px}
.loop{position:absolute}
.ll{position:absolute;transform:translateX(-50%);display:flex;align-items:center;gap:10px;font-size:28px;font-weight:800;color:#6C47FF;white-space:nowrap}
.toPool{position:absolute}
.pool{position:absolute;width:250px;height:290px;box-sizing:border-box;border-radius:26px;background:#14142B;color:#B9A6FF;padding:28px 26px;box-shadow:0 40px 80px rgba(20,20,43,.3)}
.pn{font-size:32px;font-weight:800;color:#fff;margin-top:12px}
.pb2{font-size:84px;font-weight:800;color:#fff;letter-spacing:-3px;line-height:1;margin-top:14px}.pb2 small{font-size:38px;color:#8E93A6;letter-spacing:0}
.ps{font-size:19px;font-weight:700;color:#C9CEDC;margin-top:10px}
.cap8{position:absolute;left:86px;top:850px;font-size:26px;font-weight:800;color:#14142B;display:flex;align-items:center;gap:20px}.cap8 span{font-size:22px;font-weight:700;color:#6C47FF;background:#F1EDFF;padding:6px 14px;border-radius:10px}
.src3{position:absolute;left:86px;top:950px;font-size:19px;font-weight:600;color:#8E93A6}
`);
}

// ---------- new 7. judge / score split (A: flow + numbers, B: before/after) ----------
{
  const SRC = '평가 응시 54개(과제 6 x 수준 9)를 3번씩 채점, 12-03 이전 방식 대 12-04 판정 분리';
  const vote = (v) => `<span class="vt ${v ? 'y' : 'n'}">${v ? '예' : '아니오'}</span>`;
  const votes = `<div class="vts">${['Claude', 'Claude', 'GPT', 'GPT'].map((m, i) => `<div class="vr"><span class="mono">${m}</span>${vote(i !== 3)}</div>`).join('')}</div>`;
  const A = `
<div class="c fl7"><div class="k">JUDGE BY LLM, SCORE BY CODE</div>
  <div class="fr7">
    <div class="bx"><div class="bh">${badges([['llm']])}<b>판정</b></div><div class="bd">체크마다 예, 아니오와 근거 턴만</div>${votes}</div>
    <div class="ar7">${arrowSvg(110, 'j1')}</div>
    <div class="bx code"><div class="bh">${badges([['code']])}<b>점수</b></div><div class="bd">예 비율로 계산, 모델에게 점수를 묻지 않음</div>
      <div class="eq"><b>3</b><span>/ 4 표</span><i>x 배점</i></div></div>
    <div class="ar7">${arrowSvg(110, 'j2')}</div>
    <div class="bx res"><div class="bh"><b>결과</b></div><div class="bd">같은 판정이면 항상 같은 점수</div><div class="same">${[0, 1, 2].map(() => '<span>61</span>').join('')}</div></div>
  </div></div>
<div class="row7">
  <div class="c nb7"><div class="k">MAX SWING</div><div class="cmp"><s>12</s>${arrowSvg(70, 'm1')}<b>7<small>점</small></b></div><div class="d">같은 응시를 3번 채점했을 때 최대 차이</div></div>
  <div class="c nb7"><div class="k">UNSTABLE</div><div class="cmp"><s>11</s>${arrowSvg(70, 'm2')}<b>2<small>개</small></b></div><div class="d">5점 넘게 흔들린 응시 (54개 중)</div></div>
  <div class="c nb7 grad"><div class="k" style="color:#D9CFFF">AGREEMENT</div><div class="cmp w"><s>83.7</s>${arrowSvg(70, 'm3')}<b>93.3<small>%</small></b></div><div class="d" style="color:#EDE7FF">정답 판정과 모델 판정이 같은 비율</div></div>
</div>
<div class="src3">${SRC}</div>`;

  const axis = (vals, span, cls) => `<div class="ax7 ${cls}"><div class="ln7"></div><div class="bd7" style="left:${(Math.min(...vals) - 40) * 18}px;width:${span * 18}px"></div>${vals.map(v => `<i style="left:${(v - 40) * 18}px"></i>`).join('')}<em style="left:${(Math.min(...vals) - 40 + span / 2) * 18}px">${span}점 차이</em></div>`;
  const B = `
<div class="ba">
  <div class="c col old"><div class="k">BEFORE</div><div class="h3">모델이 점수까지</div>
    <div class="pp"><span class="pi">${badges([['llm']])}</span><b>감점 항목을 골라 점수 계산</b></div>
    <div class="cap7">같은 응시, 3번 채점</div>
    <div class="ax7 old"><div class="ln7"></div><div class="bd7" style="left:120px;width:216px"></div><em style="left:228px">최대 12점 차이</em></div>
    <div class="big3 r">11<small>개 응시가 5점 넘게 흔들림</small></div></div>
  <div class="mid">${arrowSvg(120, 'jb')}</div>
  <div class="c col now"><div class="k">AFTER</div><div class="h3">판정은 모델, 점수는 코드</div>
    <div class="pp"><span class="pi">${badges([['llm']])}</span><b>체크마다 예, 아니오</b><span class="pa">${arrowSvg(60, 'jp')}</span><span class="pi">${badges([['code']])}</span><b>점수 계산</b></div>
    <div class="cap7">같은 응시, 3번 채점 (실제 54, 56, 61점)</div>
    ${axis([54, 56, 61], 7, 'now')}
    <div class="big3">2<small>개로 감소, 판정 일치 83.7% → 93.3%</small></div></div>
</div>
<div class="src3">${SRC}</div>`;

  S['sp'] = frame(7, 'SCORING', '판정과 점수 분리를 통한 채점 재현성 확보', process.env.PRV === 'B' ? B : A, `
.c .k{font-size:22px;letter-spacing:5px}
.fl7{position:absolute;left:86px;top:240px;width:1748px;height:400px;box-sizing:border-box}
.fr7{display:flex;align-items:center;gap:18px;margin-top:26px}
.bx{flex:1;height:270px;box-sizing:border-box;border:2px solid #E1E2EE;border-radius:22px;padding:24px 26px;background:#fff;display:flex;flex-direction:column}
.bx.code{border:3px solid #6C47FF;box-shadow:0 22px 46px rgba(108,71,255,.16)}
.bx.res{background:#F1EDFF;border-color:#D9CFFF}
.bh{display:flex;align-items:center;gap:14px}.bh b{font-size:34px;font-weight:800}.bh .bdg{width:52px;height:52px;border-radius:14px}
.bd{font-size:21px;font-weight:700;color:#585E73;margin-top:10px}
.vts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto}
.vr{display:flex;justify-content:space-between;align-items:center;background:#F4F5F8;border-radius:10px;padding:8px 12px;font-size:17px;color:#585E73;font-weight:700}
.vt{font-size:18px;font-weight:800}.vt.y{color:#6C47FF}.vt.n{color:#8E93A6}
.eq{display:flex;align-items:baseline;gap:10px;margin-top:auto}.eq b{font-size:84px;font-weight:800;color:#6C47FF;line-height:1}.eq span{font-size:30px;font-weight:800;color:#585E73}.eq i{font-style:normal;font-size:24px;font-weight:700;color:#8E93A6}
.same{display:flex;gap:10px;margin-top:auto}.same span{flex:1;text-align:center;font-size:44px;font-weight:800;color:#6C47FF;background:#fff;border-radius:14px;padding:12px 0}
.ar7{flex:none}
.row7{position:absolute;left:86px;top:664px;width:1748px;height:270px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px}
.nb7{display:flex;flex-direction:column}
.cmp{display:flex;align-items:center;gap:16px;margin-top:22px}.cmp s{font-size:56px;font-weight:800;color:#B7BBCB;text-decoration-color:#CC2636;text-decoration-thickness:4px}
.cmp b{font-size:96px;font-weight:800;color:#6C47FF;letter-spacing:-3px;line-height:1}.cmp b small{font-size:44px;margin-left:4px;letter-spacing:0}
.cmp.w b{color:#fff}.cmp.w s{color:rgba(255,255,255,.5);text-decoration-color:#fff}
.nb7 .d{font-size:22px;font-weight:700;color:#585E73;margin-top:auto}
.src3{position:absolute;left:86px;top:950px;font-size:19px;font-weight:600;color:#8E93A6}
.ba{position:absolute;left:86px;top:240px;width:1748px;height:690px;display:flex;align-items:stretch;gap:20px}
.col{flex:1;display:flex;flex-direction:column;padding:30px 38px}
.col.old{background:#F7F8FB;border-color:#E4E5EF}.col.now{border:3px solid #6C47FF;box-shadow:0 30px 70px rgba(108,71,255,.18)}
.h3{font-size:42px;font-weight:800;letter-spacing:-1px;margin-top:10px}
.mid{display:flex;align-items:center}
.pp{display:flex;align-items:center;gap:12px;margin-top:28px;font-size:25px}.pp b{font-weight:800}.pp .bdg{width:48px;height:48px;border-radius:13px}.pa svg{width:60px}
.cap7{font-size:21px;font-weight:700;color:#585E73;margin-top:44px}
.ax7{position:relative;height:110px;margin-top:6px}
.ln7{position:absolute;left:0;right:0;top:60px;height:4px;border-radius:2px;background:#E1E2EE}
.bd7{position:absolute;top:44px;height:36px;border-radius:18px;border:3px dashed #6C47FF;background:rgba(108,71,255,.1)}
.old .bd7{border-color:#CC2636;background:rgba(204,38,54,.1)}
.ax7 i{position:absolute;top:48px;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:#6C47FF;border:4px solid #fff;box-shadow:0 6px 14px rgba(20,20,43,.2);box-sizing:border-box}
.ax7 em{position:absolute;top:0;transform:translateX(-50%);font-style:normal;font-size:24px;font-weight:800;color:#6C47FF;white-space:nowrap}.old .ax7 em,.ax7.old em{color:#CC2636}
.big3{font-size:96px;font-weight:800;letter-spacing:-3px;line-height:1;margin-top:auto;color:#6C47FF}.big3.r{color:#CC2636}.big3 small{display:block;font-size:24px;letter-spacing:0;color:#585E73;margin-top:12px;font-weight:700}
`);
}

// ---------- 7 judge / score split, scene style ----------
{
  const Q = {
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    llm: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
    code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    ok: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    eq: '<path d="M5 9h14M5 15h14"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    code2: CHIP_IC.code,
  };
  const qi = (k, s = 30, w = 2.4) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${Q[k]}</svg>`;
  const mini = (ws, cls, lab) => `<div class="mb ${cls}">${ws.map(w => `<div class="mr"><i style="width:${w}%"></i></div>`).join('')}<div class="mg" style="left:${Math.min(...ws)}%;width:${Math.max(...ws) - Math.min(...ws)}%"></div></div>`;
  const before = `<div class="st7 bf"><span class="tg7">이전</span><b>모델이 점수까지</b>${mini([52, 74, 63], 'r')}${arrowSvg(60, 's1')}<em>12<small>점</small></em><span class="ds7">같은 응시 3번 채점 최대 차이</span></div>`;
  const after = `<div class="st7 af"><span class="tg7">이후</span><b>판정은 LLM, 점수는 코드</b>${mini([60, 66, 58], 'p')}${arrowSvg(60, 's2')}<em>7<small>점</small></em><span class="ds7">같은 응시 3번 채점 최대 차이</span>
    <div class="ex7"><span><s>11</s>→<b>2</b>개<br><small>5점 넘게 흔들린 응시</small></span><span><s>83.7</s>→<b>93.3</b>%<br><small>판정이 정답과 같은 비율</small></span></div></div>`;
  const LOGO = { Claude: 'claude-color', GPT: 'openai' };
  const votes = [['Claude', 1], ['Claude', 1], ['GPT', 1], ['GPT', 0]].map(([m, v]) => `<div class="v7 ${v ? 'y' : 'n'}"><span><img class="lg7" src="https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/${LOGO[m]}.svg">${m}</span><i>${qi(v ? 'ok' : 'x', 20, 3)}</i></div>`).join('');
  const flow = `
<div class="sc7 rec" style="left:86px"><b>응시 기록</b><div class="rl7">${[['chat', 'AI 대화'], ['code2', '코드'], ['file', '산출물']].map(([k, t]) => `<div class="ri7"><i>${qi(k, 26, 2.4)}</i>${t}</div>`).join('')}</div></div>
<div class="ar7a" style="left:316px">${arrowSvg(70, 'f1')}</div>
<div class="sc7 jd" style="left:420px"><div class="hd7">${chips([['llm', 'LLM']])}<b>판정</b></div><div class="q7">체크 항목마다 충족 여부만</div><div class="vs7">${votes}</div></div>
<div class="ar7a" style="left:810px">${arrowSvg(70, 'f2')}</div>
<div class="sc7 cd" style="left:950px"><div class="hd7">${chips([['code', 'CODE']])}<b>점수</b></div><div class="tb7"><div class="th"><span>체크 항목</span><span>표</span><span>배점</span><span>점수</span></div>${[['요구사항 충족', '3/4', 20, 15, 1], ['예외 처리', '4/4', 10, 10], ['근거 인용', '2/4', 10, 5]].map(([n, v, w, s, h]) => `<div class="tr ${h ? 'h' : ''}"><span>${n}</span><span>${v}</span><span>${w}</span><b>${s}</b></div>`).join('')}<div class="tt"><span>합계</span><b>30</b></div></div></div>
<div class="ar7a" style="left:1376px">${arrowSvg(70, 'f3')}</div>
<div class="sc7 rs" style="left:1440px"><b class="t">판정이 같으면<br>점수도 같다</b><div class="sm7"><span>30</span><span>30</span><span>30</span></div><small class="sb7">점수는 판정이 바뀔 때만 움직인다</small></div>`;
  S['sp2'] = frame(7, 'SCORING', '판정과 점수 분리를 통한 채점 재현성 확보', `<div class="why">LLM은 기준 충족 여부는 안정적으로 판단하지만, <b>점수를 직접 매기면 같은 답안도 매번 달라진다</b></div>${before}${flow}${after}`, `
.st7{position:absolute;left:86px;width:1748px;box-sizing:border-box;display:flex;align-items:center;gap:20px;padding:20px 30px;border-radius:22px;font-size:26px}
.st7>b{font-size:28px;font-weight:800;color:#14142B}
.st7.bf{top:262px;width:max-content;padding-right:40px;border:2px dashed #E1E2EE;background:rgba(255,255,255,.6)}
.st7.af{top:792px;border:2px dashed #D9CFFF;background:rgba(241,237,255,.55);padding:24px 30px}
.tg7{font-size:20px;font-weight:800;padding:5px 14px;border-radius:9px;background:#EDEEF3;color:#585E73}.af .tg7{background:#6C47FF;color:#fff}
.mb{position:relative;width:300px;display:flex;flex-direction:column;gap:8px;margin-left:16px}
.mr{height:16px;border-radius:6px;background:#EDEEF3;position:relative}.mr i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#D9CFFF,#6C47FF)}
.mb.r .mr i{background:linear-gradient(90deg,#E4E5EF,#B7BBCB)}
.mg{position:absolute;top:-8px;bottom:-8px;border-left:3px dashed #CC2636;border-right:3px dashed #CC2636;background:rgba(204,38,54,.1)}
.mb.p .mg{border-color:#6C47FF;background:rgba(108,71,255,.12)}
.st7 em{font-style:normal;font-size:56px;font-weight:800;letter-spacing:-2px;line-height:1;color:#CC2636}.st7 em small{font-size:28px;margin-left:2px}
.af em{color:#6C47FF}
.ds7{font-size:20px;font-weight:700;color:#585E73}
.ex7{margin-left:auto;display:flex;gap:34px;padding-left:30px;border-left:2px solid #D9CFFF}
.ex7 span{font-size:30px;font-weight:800;color:#14142B;line-height:1.15}.ex7 s{color:#B7BBCB;text-decoration-color:#CC2636;text-decoration-thickness:3px;margin-right:6px}.ex7 b{color:#6C47FF;margin-left:6px}
.ex7 small{font-size:18px;font-weight:700;color:#585E73}
.sc7{position:absolute;top:416px;height:316px;box-sizing:border-box;background:#fff;border:2px solid #E1E2EE;border-radius:24px;padding:28px 28px;box-shadow:0 28px 56px rgba(20,20,43,.08);display:flex;flex-direction:column;color:#6C47FF}
.sc7.rec{width:220px;justify-content:flex-start;gap:20px}
.rl7{display:flex;flex-direction:column;gap:12px}
.ri7{display:flex;align-items:center;gap:12px;font-size:21px;font-weight:800;color:#14142B;background:#F4F5F8;border-radius:12px;padding:9px 12px}
.ri7 i{width:40px;height:40px;border-radius:10px;background:#F1EDFF;color:#6C47FF;display:flex;align-items:center;justify-content:center;flex:none}
.sc7{height:336px!important}.sc7.jd{left:396px!important;width:404px!important}.sc7.cd{left:890px!important;width:476px!important;padding:24px 26px!important}
.v7{padding:10px 10px!important;font-size:18px!important}.v7 span{gap:8px!important}.vs7{gap:8px!important}
.tb7{gap:4px!important;margin-top:12px!important}.tb7 .tt{padding-top:6px!important}.sc7.rs{left:1456px!important;width:378px!important}
.ar7a:nth-of-type(1){}
.tb7>div{font-size:22px!important;padding:6px 14px!important}.tb7 .th{font-size:16px!important}.tb7 b{font-size:26px!important}.tb7 .tt b{font-size:30px!important}
.tb7{margin-top:18px;display:flex;flex-direction:column;gap:5px;color:#14142B}
.tb7>div{display:grid;grid-template-columns:1.9fr .8fr .8fr .8fr;align-items:center;padding:7px 12px;border-radius:10px;font-size:19px;font-weight:700}
.tb7 .th{font-size:15px;color:#8E93A6;padding-bottom:2px}.tb7 .tr{background:#F4F5F8}.tb7 .tr span:not(:first-child),.tb7 .th span:not(:first-child),.tb7 b{text-align:center}
.tb7 .tr.h{background:#F1EDFF;box-shadow:inset 0 0 0 2px #6C47FF}.tb7 b{font-size:22px;font-weight:800;color:#6C47FF}
.tb7 .tt{background:none;border-top:2px solid #E1E2EE;border-radius:0;margin-top:2px}.tb7 .tt span{font-size:19px;color:#585E73}.tb7 .tt b{grid-column:4;font-size:26px}
.sc7.rs{gap:18px!important}.sb7{font-size:20px;font-weight:700;color:#585E73}
.v7.n i{background:#FDECEE!important;color:#CC2636!important}.rec b{font-size:30px;font-weight:800;color:#14142B}.rec small{font-size:19px;font-weight:700;color:#585E73}
.sc7.jd{width:420px}.sc7.cd{width:380px;border:3px solid #6C47FF;box-shadow:0 30px 64px rgba(108,71,255,.2)}
.sc7.rs{width:394px;background:#F1EDFF;border-color:#D9CFFF;justify-content:center;gap:26px}
.hd7{display:flex;align-items:center;gap:12px}.hd7 b{font-size:34px;font-weight:800;color:#14142B}
.hd7{gap:18px!important}.hd7 .chip{font-size:24px;padding:12px 18px 12px 14px;gap:10px;border-radius:14px;letter-spacing:3px}.hd7 .chip svg{width:36px!important;height:36px!important;margin:-4px 0!important}.hd7 .bdg{width:56px;height:56px;border-radius:16px}.hd7 .bdg svg{width:34px!important;height:34px!important}
.v7 span{display:flex;align-items:center;gap:10px}.lg7{width:26px;height:26px}
.who{margin-left:auto;font-size:18px;font-weight:800;padding:4px 12px;border-radius:8px;background:#F1EDFF;color:#6C47FF}.who.c{background:#6C47FF;color:#fff}
.q7{font-size:21px;font-weight:700;color:#585E73;margin-top:10px}
.vs7{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:auto}
.v7{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:12px;background:#F4F5F8;font-size:19px;font-weight:700;color:#585E73}
.v7 i{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center}
.v7.y i{background:#6C47FF;color:#fff}.v7.n i{background:#E4E5EF;color:#8E93A6}
.fm7{display:flex;align-items:baseline;gap:8px;margin-top:auto}.fm7 b{font-size:84px;font-weight:800;color:#6C47FF;line-height:1;letter-spacing:-2px}.fm7 b.s{font-size:60px;color:#14142B}
.fm7 span{font-size:26px;font-weight:800;color:#585E73}.fm7 i{font-style:normal;font-size:34px;font-weight:800;color:#8E93A6;margin:0 6px}
.rs .t{font-size:30px;font-weight:800;color:#14142B;line-height:1.3}
.sm7{display:flex;gap:12px}.sm7 span{flex:1;text-align:center;font-size:46px;font-weight:800;color:#6C47FF;background:#fff;border-radius:16px;padding:14px 0;box-shadow:0 10px 22px rgba(108,71,255,.1)}
.ar7a{position:absolute;top:554px}
`);
}

// ---------- 10 WRAP UP, scene style ----------
{
  const W = {
    redo: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
    split: '<path d="M8 19H5c-1 0-2-1-2-2V7c0-1 1-2 2-2h3"/><path d="M16 5h3c1 0 2 1 2 2v10c0 1-1 2-2 2h-3"/><line x1="12" x2="12" y1="4" y2="20"/>',
    rag: CHIP_IC.rag,
    gen: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 11v6M9 14h6"/>',
    score: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.1-1.6M12 6v2M12 16v2"/>',
  };
  const wi = (k, s = 30, w = 2.2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${W[k]}</svg>`;
  const R = [
    { ic: 'gen', t: '과제 생성', b: '33<small>%</small>', bd: '버린 과제<br>(옛 방식, 한 번에 생성)', s: 'redo', sol: '부분 재생성', a: '0<small>개</small>', ad: '버린 과제<br>(18차 12개 중)' },
    { ic: 'score', t: '채점', b: '12<small>점</small>', bd: '같은 응시 3번 채점<br>최대 차이', s: 'split', sol: '판정과 점수 분리', a: '7<small>점</small>', ad: '5점 넘게 흔들린 응시<br>11개에서 2개로' },
    { ic: 'coin', t: '채점 비용', b: '<span class="tx">자료 전체</span>', bd: '채점마다<br>통째로 입력', s: 'rag', sol: 'RAG 자료 선별', a: '47<small>%</small>', ad: '비용 감소<br>(입력 토큰 60~76% 감소)' },
  ];
  const why = `<div class="why">LLM에게 맡기던 판단을 코드가 검증하게 바꾸자, <b>세 숫자가 모두 바뀌었다</b></div>`;
  const lim = `<div class="lm"><span class="lt">남은 과제</span>표본이 작다 (생성 직군마다 6개, 채점 응시 54개, RAG 응시 2개). 에이전트 도입 뒤 같은 방식으로 다시 잰다</div>`;
  const A = R.map((r, i) => `<div class="rw10" style="top:${270 + i * 206}px">
  <div class="tp10"><span class="ti">${wi(r.ic, 32)}</span><b>${r.t}</b></div>
  <div class="bf10"><div class="n">${r.b}</div><div class="d">${r.bd}</div></div>
  <div class="sl10">${arrowSvg(54, 'wa' + i)}<span class="pl">${wi(r.s, 28, 2.4)}${r.sol}</span>${arrowSvg(54, 'wb' + i)}</div>
  <div class="af10"><div class="n">${r.a}</div><div class="d">${r.ad}</div></div></div>`).join('');
  const B = `<div class="cl10">${R.map((r, i) => `<div class="cc10${i === 1 ? ' hot' : ''}">
  <div class="tp10"><span class="ti">${wi(r.ic, 32)}</span><b>${r.t}</b></div>
  <div class="ob"><div class="n">${r.b}</div><div class="d">${r.bd.replace('<br>', ' ')}</div></div>
  <div class="mv"><div class="ln"></div><span class="pl">${wi(r.s, 26, 2.4)}${r.sol}</span><div class="ln"></div></div>
  <div class="nb"><div class="n">${r.a}</div><div class="d">${r.ad}</div></div></div>`).join('')}</div>`;
  S['wr'] = frame(10, 'WRAP UP', '코드 검증 구조의 적용 결과와 한계', `${why}${process.env.PRV === 'B' ? B : A}${lim}`, `
.tp10{display:flex;align-items:center;gap:14px}.tp10 b{font-size:32px;font-weight:800}
.ti{width:56px;height:56px;border-radius:16px;background:#F1EDFF;color:#6C47FF;display:flex;align-items:center;justify-content:center;flex:none}
.pl{display:inline-flex;align-items:center;gap:12px;padding:14px 22px;border-radius:16px;background:#F1EDFF;border:2px solid #D9CFFF;font-size:26px;font-weight:800;color:#6C47FF;white-space:nowrap}
.lm{position:absolute;left:86px;top:922px;display:flex;align-items:center;gap:16px;font-size:22px;font-weight:700;color:#585E73}
.lt{font-size:19px;font-weight:800;padding:5px 14px;border-radius:9px;background:#EDEEF3;color:#585E73}
.rw10{position:absolute;left:86px;width:1748px;height:180px;background:#fff;border:2px solid #E1E2EE;border-radius:26px;box-shadow:0 24px 50px rgba(20,20,43,.07);display:flex;align-items:center;padding:0 44px}
.rw10 .tp10{width:270px}
.bf10{width:330px}.bf10 .n{font-size:62px;font-weight:800;letter-spacing:-2px;line-height:1;color:#A3A8BA}.bf10 .n small{font-size:30px;margin-left:4px}.bf10 .n .tx{font-size:40px;letter-spacing:-1px}
.rw10 .d{font-size:20px;font-weight:700;color:#8A8FA3;margin-top:10px;line-height:1.35}
.sl10{display:flex;align-items:center;gap:14px;width:560px}
.af10{margin-left:auto;width:360px}.af10 .n{font-size:84px;font-weight:800;letter-spacing:-3px;line-height:1;color:#6C47FF}.af10 .n small{font-size:38px;margin-left:4px;letter-spacing:0}
.af10 .d{color:#585E73}
.cl10{position:absolute;left:86px;top:270px;width:1748px;display:flex;gap:44px}
.cc10{flex:1;height:610px;background:#fff;border:2px solid #E1E2EE;border-radius:28px;box-shadow:0 26px 54px rgba(20,20,43,.08);padding:36px 40px;display:flex;flex-direction:column}
.cc10.hot{border:3px solid #6C47FF;box-shadow:0 30px 64px rgba(108,71,255,.18)}
.ob{margin-top:34px}.ob .n{font-size:52px;font-weight:800;letter-spacing:-1.5px;line-height:1;color:#A3A8BA}.ob .n small{font-size:26px;margin-left:4px}.ob .n .tx{font-size:40px}
.cc10 .d{font-size:20px;font-weight:700;color:#8A8FA3;margin-top:10px;line-height:1.35}
.mv{display:flex;align-items:center;gap:12px;margin:30px 0}.mv .ln{flex:1;height:2px;background:repeating-linear-gradient(90deg,#C9BBFF 0 8px,transparent 8px 14px)}
.mv .pl{font-size:24px;padding:12px 18px}
.nb{margin-top:auto}.nb .n{font-size:104px;font-weight:800;letter-spacing:-4px;line-height:1;color:#6C47FF}.nb .n small{font-size:44px;margin-left:4px;letter-spacing:0}.nb .d{color:#585E73;font-size:21px}
.lm{top:${process.env.PRV === 'B' ? 912 : 922}px}
`);
}

// ---------- 10 WRAP UP, new drafts (wn A = pipeline return, wn B = loop + numbers) ----------
{
  const ic = (p, s = 30, w = 2.3) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const lim = `<div class="lm2"><span class="lt2">남은 과제</span>표본 확대 (생성 직군마다 6개, 채점 응시 54개, RAG 응시 2개), 에이전트 도입 뒤 같은 기준으로 재측정</div>`;
  const css0 = `
.lm2{position:absolute;left:86px;top:930px;display:flex;align-items:center;gap:16px;font-size:22px;font-weight:700;color:#585E73}
.lt2{font-size:19px;font-weight:800;padding:5px 14px;border-radius:9px;background:#EDEEF3;color:#585E73}
.tg{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:13px;padding:0!important;flex:none}
.tg.tgl{background:#F1EDFF;color:#6C47FF}.tg.tgc{background:#14142B;color:#fff}
`;
  // ----- A: return to the slide 2 pipeline, results pinned under each stage -----
  const st = [
    ['01', '과제 생성', ['llm', 'code'], 1],
    ['02', '과제 풀', ['code'], 0],
    ['03', '응시', ['code'], 0],
    ['04', '채점', ['llm', 'code'], 1],
    ['05', '리포트', ['llm', 'code'], 1],
  ];
  const X = [86, 504, 772, 1040, 1530], W2 = [330, 180, 180, 402, 304];
  const cardsA = st.map(([n, t, k, on], i) => `<div class="sa${on ? '' : ' dim'}${i === 3 ? ' hot' : ''}" style="left:${X[i]}px;width:${W2[i]}px"><span class="nn">${n}</span><b>${t}</b><div class="ks">${k.map(c => `<span class="tg ${c === 'llm' ? 'tgl' : 'tgc'}">${ic(CHIP_IC[c], 24)}</span>`).join('')}</div></div>`).join('')
    + X.slice(0, 4).map((x, i) => `<div class="aa" style="left:${x + W2[i] + (X[i + 1] - x - W2[i] - 56) / 2}px">${arrowSvg(56, 'wn' + x)}</div>`).join('');
  const res = [
    [86, '0<small>개</small>', '버린 과제', '이전 33%, 부분 재생성'],
    [1040, '7<small>점</small>', '채점 최대 차이', '이전 12점, 판정과 점수 분리'],
    [1270, '47<small>%</small>', '채점 비용 감소', 'RAG 자료 선별'],
    [1530, '근거', '모든 점수에 원문', '판정 엇갈림도 표시'],
  ];
  const resA = res.map(([x, n, h, d], j) => `<div class="ra${j === 1 ? ' hot' : ''}" style="left:${x}px;top:580px"><div class="n">${n}</div><b>${h}</b><span>${d}</span></div>`).join('')
    + [0, 3, 4].map(c => `<div class="vl" style="left:${X[c] + 40}px"></div>`).join('');
  S['wnA'] = frame(10, 'WRAP UP', 'LLM 제안, 코드 검증 구조의 적용 결과', `<div class="why">생성부터 리포트까지 같은 원칙을 적용했다: <b>LLM이 제안하고, 코드가 검증한다</b></div>${cardsA}${resA}${lim}`, css0 + `
.sa{position:absolute;top:300px;height:200px;background:#fff;border:2px solid #E1E2EE;border-radius:24px;box-shadow:0 22px 46px rgba(20,20,43,.08);padding:24px 26px;display:flex;flex-direction:column}
.sa.dim{opacity:.55;box-shadow:none}
.sa.hot{border:3px solid #6C47FF;box-shadow:0 26px 56px rgba(108,71,255,.2)}
.sa .nn{font-family:'JetBrains Mono',monospace;font-size:18px;font-weight:700;color:#6C47FF}
.sa b{font-size:34px;font-weight:800;margin-top:6px;letter-spacing:-.5px}
.sa .ks{display:flex;gap:10px;margin-top:auto}
.aa{position:absolute;top:378px}
.vl{position:absolute;top:510px;height:56px;border-left:3px dashed #C9BBFF}
.ra{width:220px}
.ra{position:absolute;padding:4px 4px}
.ra .n{font-size:76px;font-weight:800;color:#6C47FF;letter-spacing:-3px;line-height:1}.ra .n small{font-size:34px;margin-left:4px;letter-spacing:0}
.ra b{display:block;font-size:24px;font-weight:800;margin-top:10px}
.ra span{display:block;font-size:19px;font-weight:700;color:#8A8FA3;margin-top:6px;line-height:1.4}
`);
  // ----- B: the principle as a loop on the left, three numbers on the right -----
  const loop = `<div class="lp">
  <div class="nd l"><span class="tg tgl">${ic(CHIP_IC.llm, 28)}</span><div><b>LLM</b><span>생성과 판정</span></div></div>
  <div class="ar1">${arrowSvg(70, 'lpa')}</div>
  <div class="nd c hot"><span class="tg tgc">${ic(CHIP_IC.code, 28)}</span><div><b>CODE</b><span>검사와 점수 계산</span></div></div>
  <svg class="back" width="560" height="120" viewBox="0 0 560 120"><defs><marker id="bk" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6C47FF"/></marker></defs><path d="M470 6 V70 a24 24 0 0 1 -24 24 H114 a24 24 0 0 1 -24 -24 V14" fill="none" stroke="#6C47FF" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#bk)"/></svg>
  <div class="bl">실패한 부분만 다시</div>
  <div class="ok">${ic('<path d="M20 6 9 17l-5-5"/>', 26, 3)}통과한 것만 반영</div>
</div>`;
  const nums = [
    ['0<small>개</small>', '버린 과제', '이전 33%, 부분 재생성'],
    ['7<small>점</small>', '채점 최대 차이', '이전 12점, 판정과 점수 분리'],
    ['47<small>%</small>', '채점 비용 감소', '자료 전체 입력에서 RAG 선별로'],
  ].map(([n, h, d], i) => `<div class="nm${i === 1 ? ' hot' : ''}"><div class="n">${n}</div><div><b>${h}</b><span>${d}</span></div></div>`).join('');
  S['wnB'] = frame(10, 'WRAP UP', 'LLM 제안, 코드 검증 구조의 적용 결과', `<div class="why">LLM의 출력을 그대로 쓰지 않고 <b>코드가 검증한 것만 반영하자, 수율, 재현성, 비용이 함께 개선됐다</b></div>${loop}<div class="nms">${nums}</div>${lim}`, css0 + `
.lp{position:absolute;left:86px;top:380px;width:840px;height:520px}
.nd{position:absolute;top:40px;width:330px;height:150px;background:#fff;border:2px solid #E1E2EE;border-radius:24px;box-shadow:0 22px 46px rgba(20,20,43,.08);display:flex;align-items:center;gap:18px;padding:0 28px}
.nd.l{left:0}.nd.c{left:450px}
.nd.hot{border:3px solid #6C47FF;box-shadow:0 26px 56px rgba(108,71,255,.2)}
.nd .tg{width:58px;height:58px;border-radius:16px;flex:none;display:flex!important;margin:0!important}
.nd b{display:block;font-family:'JetBrains Mono',monospace;font-size:30px;font-weight:800}
.nd span{display:block;font-size:22px;font-weight:700;color:#585E73;margin-top:4px}
.ar1{position:absolute;left:350px;top:92px}
.back{position:absolute;left:75px;top:190px}
.bl{position:absolute;left:290px;top:300px;font-size:24px;font-weight:800;color:#6C47FF;background:#F1EDFF;padding:8px 18px;border-radius:12px}
.ok{position:absolute;left:450px;top:380px;display:none}
.nms{position:absolute;left:1010px;top:300px;width:824px;display:flex;flex-direction:column;gap:22px}
.nm{display:flex;align-items:center;gap:34px;padding:24px 36px;border-radius:24px;background:#fff;border:2px solid #E1E2EE;box-shadow:0 18px 40px rgba(20,20,43,.06)}
.nm.hot{border:3px solid #6C47FF;box-shadow:0 24px 52px rgba(108,71,255,.18)}
.nm .n{width:210px;font-size:86px;font-weight:800;color:#6C47FF;letter-spacing:-3px;line-height:1}.nm .n small{font-size:38px;margin-left:4px;letter-spacing:0}
.nm b{display:block;font-size:30px;font-weight:800}
.nm span{display:block;font-size:21px;font-weight:700;color:#8A8FA3;margin-top:6px}
`);
}

// ---------- 8 RAG, scene style ----------
{
  const R = {
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    pen: '<path d="M12 20h9"/><path d="M16.4 3.6a2 2 0 0 1 2.8 2.8L7 18.6 3 20l1.4-4Z"/>',
    rag: CHIP_IC.rag,
  };
  const ri = (k, s = 30, w = 2.2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${R[k]}</svg>`;
  const FAN = false;
  const V2 = process.env.PRV === 'B';
  const pp = (n, c = '') => Array.from({ length: n }, () => `<i class="pp ${c}"></i>`).join('');
  const res = V2 ? `<div class="rs8 v2">
  <div class="hf"><div class="lb">입력 토큰</div>
    <div class="br"><span>자료 전체</span><div class="tr"><i class="g" style="width:100%"></i></div></div>
    <div class="br"><span>찾은 쪽만</span><div class="tr"><i class="pl" style="width:40%"></i><i class="p" style="width:24%"></i><i class="lbl" style="left:40%"><b>60~76<small>%</small></b>감소</i></div></div>
    <div class="nt">줄무늬는 답안마다 달라지는 범위</div></div>
  <div class="dv"></div>
  <div class="hf"><div class="lb">채점 비용</div>
    <div class="br"><span>자료 전체</span><div class="tr"><i class="g" style="width:100%"></i></div></div>
    <div class="br"><span>찾은 쪽만</span><div class="tr"><i class="p" style="width:53%"></i><i class="lbl" style="left:53%"><b>47<small>%</small></b>감소</i></div></div></div>
</div>` : `<div class="rs8 v1">
  <div class="lf"><div class="lb">판정 한 번에 넣는 자료</div>
    <div class="rw"><span class="rk">자료 전체</span><div class="ps">${pp(10)}</div></div>
    <div class="rw"><span class="rk p">찾은 쪽만</span><div class="ps">${pp(3, 'h')}${pp(7, 'gh')}</div></div></div>
  <div class="dv"></div>
  <div class="nm"><em>47<small>%</small></em><span>채점 비용 감소</span></div>
  <div class="nm"><em>60~76<small>%</small></em><span>입력 토큰 감소</span></div>
</div>`;
  const pages = hit => `<div class="pg8${FAN ? ' fan' : ''}">${Array.from({ length: 10 }, (_, i) => `<i class="pp${hit.includes(i) ? ' h' : ''}" style="--i:${i}"><b>${i + 1}</b></i>`).join('')}</div>`;
  const before = `<div class="st8 bf"><span class="tg8">이전</span><b>자료 전체를 매번 입력</b><div class="bar8"><i style="width:100%"></i></div><span class="ds8">과제 자료 1만~3만 자</span></div>`;
  const after = `<div class="st8 af"><span class="tg8">이후</span><b>필요한 쪽만 입력</b><div class="bar8 p"><i style="width:26%"></i></div>${arrowSvg(60, 'r8')}<em>47<small>%</small></em><span class="ds8">채점 비용 감소</span><em class="s">60~76<small>%</small></em><span class="ds8">입력 토큰 감소</span></div>`;
  const flow = `
<div class="sc8 d1" style="left:86px;width:529px"><div class="hd8"><span class="ic8">${ri('file', 30)}</span><b>과제 자료</b></div><div class="q8">쪽 단위로 잘라 미리 저장</div>${pages([])}<span class="nt8">12,000자 넘을 때만</span></div>
<div class="ar8" style="left:623px">${arrowSvg(64, 'g1')}</div>
<div class="sc8 d2" style="left:695px;width:529px"><div class="hd8"><span class="ic8">${ri('pen', 28)}</span><b>응시 답안</b></div><div class="q8">숫자가 든 문장이 검색어</div>
  <div class="ln8"><i style="width:88%"></i><i class="h" style="width:76%"><span>매출 12% 증가</span></i><i style="width:64%"></i><i class="h" style="width:82%"><span>재고 3주 부족</span></i><i style="width:70%"></i></div></div>
<div class="ar8" style="left:1232px">${arrowSvg(64, 'g2')}</div>
<div class="sc8 d3" style="left:1305px;width:529px"><div class="hd8">${chips([['llm', 'RAG', 'rag']])}<b>검색</b></div><div class="q8">문장마다 가까운 쪽 3개</div>${pages([1, 2, 5, 7, 8])}<span class="nt8 bg">판정에는 찾은 쪽만</span></div>`;
  S['rg2'] = frame(8, 'RAG', 'RAG 기반 자료 선별을 통한 채점 비용 절감', `<div class="why">비개발 과제 자료는 수만 자지만, <b>답안을 판정하는 데 필요한 건 몇 쪽뿐이다</b></div>${flow}${res}`, `
.st8{position:absolute;left:86px;box-sizing:border-box;display:flex;align-items:center;gap:20px;padding:22px 30px;border-radius:22px;font-size:26px}
.st8>b{font-size:28px;font-weight:800;color:#14142B}
.st8.bf{top:262px;border:2px dashed #E1E2EE;background:rgba(255,255,255,.6)}
.st8.af{top:792px;width:1748px;border:2px dashed #D9CFFF;background:rgba(241,237,255,.55)}
.tg8{font-size:20px;font-weight:800;padding:5px 14px;border-radius:9px;background:#EDEEF3;color:#585E73}.af .tg8{background:#6C47FF;color:#fff}
.bar8{width:520px;height:22px;border-radius:8px;background:#EDEEF3;margin-left:10px;position:relative}.bar8 i{position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:repeating-linear-gradient(90deg,#B7BBCB 0 30px,#C9CCD8 30px 34px)}
.bar8.p{width:520px}.bar8.p i{background:linear-gradient(90deg,#D9CFFF,#6C47FF)}
.ds8{font-size:21px;font-weight:700;color:#585E73}
.st8 em{font-style:normal;font-size:60px;font-weight:800;letter-spacing:-2px;line-height:1;color:#6C47FF;margin-left:6px}.st8 em small{font-size:30px}
.st8 em.s{font-size:44px;margin-left:24px}.st8 em.s small{font-size:24px}
.sc8{position:absolute;top:416px;width:410px;height:336px;box-sizing:border-box;background:#fff;border:2px solid #E1E2EE;border-radius:24px;padding:26px 26px;box-shadow:0 28px 56px rgba(20,20,43,.08);display:flex;flex-direction:column}
.sc8.d3{border:3px solid #6C47FF;box-shadow:0 30px 64px rgba(108,71,255,.2)}
.sc8.d4{width:266px;background:#F1EDFF;border-color:#D9CFFF;justify-content:center;gap:22px}
.hd8{display:flex;align-items:center;gap:14px}.hd8 b{font-size:32px;font-weight:800;color:#14142B}
.ic8{width:52px;height:52px;border-radius:14px;background:#F1EDFF;color:#6C47FF;display:flex;align-items:center;justify-content:center}
.hd8 .chip{font-size:22px;padding:10px 16px 10px 12px;gap:10px;border-radius:14px;letter-spacing:3px}.hd8 .chip svg{width:32px!important;height:32px!important;margin:-4px 0!important}
.q8{font-size:21px;font-weight:700;color:#585E73;margin-top:10px}
.sc8{top:272px;height:352px}.ar8{top:424px!important}
.rs8{position:absolute;left:86px;top:680px;width:1748px;height:268px;box-sizing:border-box;background:#fff;border:2px solid #E1E2EE;border-radius:24px;box-shadow:0 28px 56px rgba(20,20,43,.08);display:flex;align-items:center;padding:0 56px;gap:56px}
.rs8 .lb{font-size:26px;font-weight:800;color:#14142B;margin-bottom:20px}
.rs8 .dv{width:2px;align-self:stretch;margin:40px 0;background:#ECEDF3}
.rs8 .nm{display:flex;flex-direction:column;gap:8px}.rs8 .nm em{font-style:normal;font-size:76px;font-weight:800;letter-spacing:-2.5px;line-height:1;color:#6C47FF}.rs8 .nm em small{font-size:36px}
.rs8 .nm span{font-size:22px;font-weight:800;color:#585E73}
.v1 .rw{display:flex;align-items:center;gap:22px}.v1 .rw+.rw{margin-top:16px}
.v1 .rk{width:130px;font-size:23px;font-weight:800;color:#8A8FA3}.v1 .rk.p{color:#6C47FF}
.v1 .ps{display:flex;gap:10px}.v1 .ps .pp{width:44px;height:56px}
.pp.gh{background:none;border:2px dashed #DADCE6;box-shadow:none}.pp.gh::after{display:none}
.v1 .nm{flex:1;align-items:center}.v1{gap:40px}
.v2{gap:48px}.v2 .hf{flex:1;position:relative}
.v2 .br{display:flex;align-items:center;gap:20px}.v2 .br+.br{margin-top:16px}.v2 .br span{width:124px;font-size:22px;font-weight:800;color:#8A8FA3}.v2 .br+.br span{color:#6C47FF}
.v2 .tr{width:580px;height:52px;position:relative}.v2 .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:12px;font-style:normal}
.v2 .tr .g{background:linear-gradient(90deg,#D3D6E0,#BFC3D1)}.v2 .tr .p{background:linear-gradient(90deg,#9B82FF,#6C47FF);box-shadow:0 10px 22px rgba(108,71,255,.28)}
.v2 .tr .pl{background:repeating-linear-gradient(135deg,#C9BBFF 0 8px,#E6DEFF 8px 16px)}
.v2 .tr .lbl{margin-left:18px;display:flex;align-items:center;gap:8px;font-size:21px;font-weight:800;color:#6C47FF;white-space:nowrap}
.v2 .tr .lbl b{font-size:38px;letter-spacing:-1px;line-height:1}.v2 .tr .lbl b small{font-size:22px}
.rs8.v2{background:none;border:none;box-shadow:none;padding:0 40px;top:690px}
.nt8.bg{font-size:25px;padding:8px 18px;border-radius:10px;background:#6C47FF;color:#fff;margin-top:14px}
.pg8{grid-template-columns:repeat(5,72px)!important;gap:10px 18px!important}.pg8 .pp{height:78px!important}
.sc8{height:392px!important}.ar8{top:444px!important}.pp{background-size:58% 5px,72% 5px,50% 5px,66% 5px;background-position:10px 14px,10px 26px,10px 38px,10px 50px}
.v2 .lb{font-size:28px}.v2 .nt{position:absolute;left:144px;bottom:-34px;font-size:17px;font-weight:700;color:#8A8FA3}
.pp{--ln:#E1E2EA;--bg:#fff;--fd:#D5D7E2;position:relative;display:block;box-sizing:border-box;background-color:#fff;border:2px solid #D5D7E2;border-radius:5px;font-style:normal;background-image:linear-gradient(var(--ln),var(--ln)),linear-gradient(var(--ln),var(--ln)),linear-gradient(var(--ln),var(--ln)),linear-gradient(var(--ln),var(--ln));background-size:56% 4px,70% 4px,48% 4px,64% 4px;background-position:8px 13px,8px 23px,8px 33px,8px 43px;background-repeat:no-repeat}
.pp::after{content:'';position:absolute;top:-2px;right:-2px;width:15px;height:15px;background:linear-gradient(225deg,var(--bg) 50%,var(--fd) 50%);border-bottom-left-radius:3px}
.pp b{position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:14px;font-weight:800;color:#A9AEC0}
.pp.h{--ln:#C9BBFF;--fd:#6C47FF;background-color:#F8F6FF;border-color:#6C47FF;box-shadow:0 10px 20px rgba(108,71,255,.25)}.pp.h b{color:#6C47FF}
.pg8{display:grid;grid-template-columns:repeat(5,1fr);gap:10px 14px;margin-top:auto}
.pg8 .pp{height:72px}.pg8 .pp.h{transform:translateY(-4px)}
.pg8.fan{display:block;position:relative;height:132px}
.fan .pp{position:absolute;width:74px;height:98px;top:32px;left:calc(var(--i) * 31px);box-shadow:-4px 0 10px rgba(20,20,43,.06)}
.fan .pp.h{top:0;z-index:2;transform:none;box-shadow:-4px 0 10px rgba(20,20,43,.06),0 12px 22px rgba(108,71,255,.28)}
.fan .pp b{left:8px;right:auto;text-align:left}
.nt8{margin-top:12px;font-size:18px;font-weight:800;color:#6C47FF;background:#F1EDFF;border-radius:8px;padding:5px 12px;align-self:flex-start}
.ln8{display:flex;flex-direction:column;gap:12px;margin-top:auto}
.ln8 i{height:14px;border-radius:7px;background:#EDEEF3;position:relative}
.ln8 i.h{height:34px;border-radius:9px;background:#F1EDFF;box-shadow:inset 0 0 0 2px #6C47FF}.ln8 i span{position:absolute;left:12px;top:50%;transform:translateY(-50%);font-style:normal;font-size:19px;font-weight:800;color:#6C47FF;white-space:nowrap}
.d4 .t{font-size:30px;font-weight:800;color:#14142B;line-height:1.3}
.mini8{display:flex;gap:14px}.mini8 .pp{width:60px;height:72px;--bg:#F1EDFF}
.ar8{position:absolute;top:556px}
`);
}

// ---------- 6. scoring structure (A) ----------
S['06'] = frame(6, 'SCORING', '다중 모델 판정 기반 채점 구조', `
<div class="row">
  <div class="rec"><div class="k">ATTEMPT LOG</div><div class="t">응시 기록</div>
    <div class="tl"><span class="mono">#T03</span> 응시자: 이 함수 경계값 확인해 줘</div>
    <div class="tl ai"><span class="mono">#T04</span> AI: 이상과 초과가 다릅니다</div>
    <div class="tl"><span class="mono">#T07</span> 응시자: 테스트 3개 추가</div></div>
  <div class="ar">${arrowSvg(110, 'r1')}</div>
  <div class="judges"><div class="k" style="color:#B9A8FF">4 JUDGES</div><div class="t" style="color:#fff">체크마다 예, 아니오</div>
    <div class="jg">${['Claude', 'Claude', 'GPT', 'GPT'].map((n, i) => `<div class="j"><span>${n}</span><b class="${i === 3 ? 'no' : ''}">${i === 3 ? '아니오' : '예'}</b></div>`).join('')}</div>
    <div class="jn">근거 턴이 없으면 그 표는 무효</div></div>
  <div class="ar">${arrowSvg(110, 'r2')}</div>
  <div class="calc"><div class="k">CODE</div><div class="t">점수 계산</div><div class="fr"><b>3</b><span>/ 4 표</span></div><div class="cn">예 비율로 체크 점수<br>역량 6개 합산</div></div>
</div>
<div class="note">${chips([['llm', 'LLM']])}<span>판정만</span>${chips([['code', 'CODE']])}<span>점수 계산, 근거 확인</span></div>`, `
.row{position:absolute;left:86px;top:270px;display:flex;align-items:center;gap:22px;perspective:2000px}
.rec,.calc{width:470px;height:520px;background:#fff;border:2px solid #E1E2EE;border-radius:28px;padding:38px;box-shadow:0 30px 60px rgba(20,20,43,.08)}
.rec{transform:rotateY(5deg)}.calc{transform:rotateY(-5deg);width:420px}
.t{font-size:44px;font-weight:800;margin:14px 0 30px;letter-spacing:-1px}
.tl{font-size:22px;font-weight:600;padding:16px 18px;border-radius:14px;background:#F4F5F8;margin-bottom:14px}.tl.ai{background:#F1EDFF}.tl span{color:#6C47FF;font-weight:700;margin-right:8px}
.judges{width:520px;height:560px;background:#14142B;border-radius:28px;padding:38px;box-shadow:0 40px 80px rgba(20,20,43,.3)}
.jg{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.j{background:rgba(255,255,255,.07);border-radius:16px;padding:20px;display:flex;justify-content:space-between;align-items:center;font-size:26px;font-weight:700;color:#fff}
.j b{font-size:24px;color:#B9A8FF}.j b.no{color:#8E93A6}
.jn{font-size:23px;color:#C9CEDC;font-weight:600;margin-top:30px}
.fr{display:flex;align-items:baseline;gap:12px}.fr b{font-size:140px;font-weight:800;color:#6C47FF;line-height:1}.fr span{font-size:36px;font-weight:800;color:#585E73}
.cn{font-size:24px;color:#585E73;font-weight:600;margin-top:24px;line-height:1.5}
.note{position:absolute;left:86px;top:890px;display:flex;align-items:center;gap:12px;font-size:24px;font-weight:700;color:#585E73}.note span:not(.chip){margin-right:24px}
`);

// ---------- 7. deviation (B) ----------
{
  const axis = (span, color, label, y) => `<div class="ax" style="top:${y}px"><div class="lb2">${label}</div><div class="line"></div>
    <div class="spanb" style="width:${span * 34}px;background:${color}22;border-color:${color}"></div>
    ${[0, span / 2, span].map(v => `<div class="dot" style="left:${300 + v * 34}px;background:${color}"></div>`).join('')}
    <div class="sv" style="left:${300 + span * 34 + 30}px;color:${color}">${span}점</div></div>`;
  S['07'] = frame(7, 'SCORING', '판정과 점수 계산 분리를 통한 채점 편차 감소', `
<div class="bento">
  <div class="c main"><div class="k">SAME ATTEMPT, SCORED 3 TIMES</div><div class="h">같은 응시를 3번 채점했을 때 최대 차이</div>
    ${axis(12, '#B7BBCB', '이전', 230)}${axis(5, '#6C47FF', '이후', 400)}
    <div class="avg">평균 편차 <b>2.6점 → 0.6점</b></div></div>
  <div class="c grad"><div class="k" style="color:#D9CFFF">AGREEMENT</div><div class="num">93.3%</div><div class="sub">정답표와 판정 일치 (이전 83.7%)</div></div>
  <div class="c rej"><div class="k" style="color:#CC2636">REJECTED</div><div class="tag">판정 문장 다듬기</div><div class="why">v2~v6까지 고쳐도 편차 그대로</div></div>
  <div class="c agentc"><div class="k" style="color:#0E8A5F">AGENT</div><div class="ag"><b>판정 갈림 조사</b></div>
    <div class="cs">${chips([['shadow', 'BIZ SHADOW'], ['code', 'DEV OFF']])}</div><div class="why">표가 갈린 체크만 대화 기록을 다시 읽고 판정</div></div>
</div>`, `
.bento{position:absolute;left:86px;top:240px;width:1748px;height:730px;display:grid;grid-template-columns:1.6fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:24px}
.main{grid-row:span 3}
.h{font-size:36px;font-weight:800;margin-top:16px;letter-spacing:-1px}
.ax{position:absolute;left:38px;right:38px;height:100px}
.lb2{position:absolute;left:0;top:30px;font-size:30px;font-weight:800;width:120px}
.line{position:absolute;left:140px;right:0;top:48px;height:3px;background:#E4E5EF}
.spanb{position:absolute;left:290px;top:24px;height:52px;border-radius:26px;border:2px dashed}
.dot{position:absolute;top:34px;width:32px;height:32px;border-radius:50%;margin-left:-6px;box-shadow:0 8px 18px rgba(20,20,43,.18);border:4px solid #fff}
.sv{position:absolute;top:18px;font-size:52px;font-weight:800;letter-spacing:-1px}
.avg{position:absolute;left:38px;bottom:40px;font-size:30px;font-weight:700;color:#585E73}.avg b{color:#14142B;font-weight:800}
.num{font-size:84px;font-weight:800;letter-spacing:-3px;line-height:1;margin-top:10px}
.sub{font-size:22px;font-weight:700;margin-top:8px;color:#EDE7FF}
.rej{background:#FFF7F8;border-color:#F3C9CF}
.tag{font-size:32px;font-weight:800;margin-top:10px;text-decoration:line-through;text-decoration-color:#CC2636;text-decoration-thickness:3px}
.why{font-size:22px;color:#585E73;font-weight:600;margin-top:8px}
.agentc{background:#F3FBF7;border-color:#BFE8D5}
.ag{font-size:32px;font-weight:800;margin-top:8px}.cs{position:absolute;right:34px;top:30px;display:flex;gap:8px}
.c{padding:28px 34px}
`);
}

// ---------- 9. report (B) ----------
{
  // crop helper: show region [x0,y0,w,h] of a 3840x2160 capture inside a box of width bw
  const crop = (src, x0, y0, w, h, bw) => {
    const s = bw / w;
    return `<div class="crop" style="width:${bw}px;height:${Math.round(h * s)}px"><img src="${src}" style="width:${Math.round(3840 * s)}px;left:${-Math.round(x0 * s)}px;top:${-Math.round(y0 * s)}px"></div>`;
  };
  S['09'] = frame(9, 'REPORT', '근거 기반 역량 리포트', `
<div class="bento">
  <div class="c big"><div class="tp"><div class="k">FOR COMPANY</div><span class="chip code">실전 평가</span></div>
    <div class="h">역량마다 점수와 <b>근거 대화</b>를 함께</div>
    ${crop('cap_real.png', 500, 760, 2170, 960, 1000)}
    <div class="cn">근거는 대화 턴 번호(#T05)로 원문과 연결, 모델 판정이 갈리면 그대로 표시</div></div>
  <div class="c"><div class="tp"><div class="k">FOR CANDIDATE</div><span class="chip llm">자가진단</span></div>
    <div class="h2">한 것, 이유, 다음엔</div>
    ${crop('cap_coach.png', 560, 150, 1400, 560, 560)}</div>
  <div class="c dark"><div class="k" style="color:#8E93A6">FAIL-SAFE</div>
    <div class="h2" style="color:#fff">문장이 실패해도<br>채점은 그대로</div>
    <div class="cn" style="color:#C9CEDC">코칭 문장은 채점 뒤 값싼 모델로 따로 생성<br>실패하면 그 칸만 비움</div></div>
</div>`, `
.bento{position:absolute;left:86px;top:240px;width:1748px;height:730px;display:grid;grid-template-columns:1.75fr 1fr;grid-template-rows:1.25fr 1fr;gap:24px}
.big{grid-row:span 2}
.tp{display:flex;justify-content:space-between;align-items:center}
.h{font-size:40px;font-weight:800;margin:14px 0 22px;letter-spacing:-1px}.h b{color:#6C47FF}
.h2{font-size:32px;font-weight:800;margin:12px 0 16px;letter-spacing:-.5px;line-height:1.3}
.crop{position:relative;overflow:hidden;border-radius:16px;border:1.5px solid #E4E5EF;box-shadow:0 18px 40px rgba(20,20,43,.10)}
.crop img{position:absolute;display:block}
.cn{font-size:22px;color:#585E73;font-weight:600;margin-top:18px;line-height:1.5}
`);
}

// ---------- 8. report (scene) ----------
{
  const crop = (src, x0, y0, w, h, bw, over = '') => {
    const s = bw / w;
    const hl = over.replace(/\{(\d+),(\d+),(\d+),(\d+),(\d)\}/g, (_, a, b, c, d, n) =>
      `<div class="hs" style="left:${Math.round((a - x0) * s) - 8}px;top:${Math.round((b - y0) * s) - 8}px;width:${Math.round((c - a) * s) + 16}px;height:${Math.round((d - b) * s) + 16}px"><i>${n}</i></div>`);
    return `<div class="cropw" style="width:${bw}px;height:${Math.round(h * s)}px"><div class="crop2" style="width:${bw}px;height:${Math.round(h * s)}px"><img src="${src}" style="width:${Math.round(3840 * s)}px;left:${-Math.round(x0 * s)}px;top:${-Math.round(y0 * s)}px"></div>${hl}</div>`;
  };
  const WHY = `<div class="why">결과물만으로는 AI 활용 역량을 판단할 수 없기에, <b>대화 과정을 역량별로 판정하고 근거 원문을 함께 제시한다</b></div>`;
  const T = '대화 과정 기반 AI 활용 역량 평가 리포트';
  const css = `
.cropw{position:relative}
.crop2{position:relative;overflow:hidden;border-radius:18px;border:2px solid #E1E2EE;box-shadow:0 40px 80px rgba(20,20,43,.14);background:#fff}
.crop2 img{position:absolute;display:block}
.hs{position:absolute;border:3px dashed #6C47FF;border-radius:12px}
.hs i{position:absolute;left:-18px;top:-18px;width:36px;height:36px;border-radius:50%;background:#6C47FF;color:#fff;font-style:normal;font-size:20px;font-weight:800;display:grid;place-items:center}
.pill{display:inline-flex;align-items:center;gap:10px;padding:10px 20px;border-radius:999px;background:#fff;border:2px solid #E1E2EE;font-size:24px;font-weight:800;box-shadow:0 10px 24px rgba(20,20,43,.08)}
.pill.on{border-color:#6C47FF;color:#6C47FF}
`;
  // A: one big capture + three floating callout cards
  const cards = [
    ['역량별 과정 점수', '결과가 아니라 대화 과정을 6개 역량으로 평가'],
    ['근거 대화', '판정 근거인 대화 턴(#T05)을 원문으로 인용'],
    ['판정 엇갈림', '모델 4표가 갈린 항목은 숨기지 않고 표시'],
  ].map(([h, d], i) => `<div class="cc${i === 0 ? ' on' : ''}"><i>${i + 1}</i><div><b>${h}</b><span>${d}</span></div></div>`).join('');
  S['rpA'] = frame(8, 'REPORT', T, `${WHY}
<div style="position:absolute;left:86px;top:300px">${crop('cap_real.png', 500, 730, 2170, 980, 1120,
    '{834,1030,1070,1110,1}{1135,1030,1740,1100,2}{2405,1030,2600,1095,3}')}</div>
<div class="ccs">${cards}</div>`, css + `
.ccs{position:absolute;left:1290px;top:330px;width:544px;display:flex;flex-direction:column;gap:26px}
.cc{display:flex;gap:20px;align-items:flex-start;background:#fff;border:2px solid #E1E2EE;border-radius:20px;padding:28px 30px;box-shadow:0 18px 40px rgba(20,20,43,.08)}
.cc.on{border-color:#6C47FF;box-shadow:0 24px 50px rgba(108,71,255,.20)}
.cc i{flex:none;width:40px;height:40px;border-radius:50%;background:#6C47FF;color:#fff;font-style:normal;font-size:22px;font-weight:800;display:grid;place-items:center}
.cc b{display:block;font-size:32px;font-weight:800;letter-spacing:-.5px}
.cc span{display:block;font-size:23px;font-weight:600;color:#585E73;margin-top:8px;line-height:1.4}
`);
  // B: company report + candidate coaching, two floating captures
  S['rpB'] = frame(8, 'REPORT', T, `${WHY}
<div style="position:absolute;left:86px;top:290px"><div class="pill on">기업 콘솔: 역량별 점수와 근거</div>
  <div style="margin-top:20px">${crop('cap_real.png', 500, 730, 2170, 980, 1060, '{1117,1030,1740,1100,1}{2405,1030,2600,1095,2}')}</div></div>
<div style="position:absolute;left:1210px;top:400px"><div class="pill">응시자 자가진단: 한 것, 이유, 다음엔</div>
  <div style="margin-top:20px">${crop('cap_coach.png', 560, 160, 1150, 600, 624)}</div></div>`, css);
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const only = process.argv[3]; // e.g. "02": also write a content-only transparent PNG for the deck
  for (const [name, html] of Object.entries(S)) {
    if (only && name !== only) continue;
    const f = path.join(OUT, `s${name}.html`);
    fs.writeFileSync(f, html, 'utf8');
    await page.goto('file:///' + f.replace(/\\/g, '/'));
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `s${name}.png`) });
    if (only) {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.addStyleTag({ content: '.label,.title,.foot,.pg{visibility:hidden}.slide,body{background:transparent!important}' });
      const p2 = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
      await p2.goto('file:///' + f.replace(/\\/g, '/'));
      await p2.waitForLoadState('networkidle');
      await p2.addStyleTag({ content: '.label,.title,.foot,.pg{visibility:hidden}.slide,body{background:transparent!important}' });
      await p2.evaluate(() => document.fonts.ready);
      await p2.screenshot({ path: path.join(OUT, `deck_s${name}.png`), omitBackground: true, clip: { x: 0, y: 200, width: 1920, height: 800 } });
      await p2.close();
    }
    console.log('ok', name);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
