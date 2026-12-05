/* 魔城夜当 — the portrait idle castle + night-pawnshop game lives in its own folder (../yedang/: own build, art in
   ../yedang/art/, saves under the yedang. prefix). Like 房产大亨 and 猫猫咕咕的家 it is shown full-size inside the tea house
   in an iframe instead of having its own card in the game hub. ?embed=1 turns the game's "back to the hub" actions
   (start screen pill, ☰ menu) into a message that brings the player back to the 百戏茶馆 lobby. */
BX.register({
  id: 'yedang', title: '魔城夜当', cat: 'solo', order: 0.5, sub: '竖屏放置养成 · 魔王城经营',
  desc: '把影子当给了夜当铺，你成了魔王城的掌柜：鉴宝砍价、收当赎当，收服魔物、结识五十位伙伴，在百夜之内赎回妖市的月亮。离开游戏时城堡也在产出。',
  alias: 'yedang 魔城 夜当 魔王 当铺 放置 养成 魔物 伙伴',
  kind: 'solo', hint: false, resume: false,
  howto: [
    '为手机竖屏设计，单手就能玩；电脑和 iPad 上也是同一列布局。',
    '<b>城堡</b>升级各层楼；<b>当铺</b>鉴定后选出价；<b>魔物</b>和<b>伙伴</b>编队；<b>出征</b>打野怪、首领和来袭的勇者。',
    '把野生魔物打到半血以下，手动回合点「🪔 收服」。敌人头顶写着下一步要做什么，首领蓄力时防御或抢先打断。',
    '自动存档；离开游戏时城堡按现实时间继续产出（最多 8 小时）。开始界面左上角「茶馆」或「☰ 菜单 → 回到百戏茶馆」回到大厅。'
  ],
  rules: `<p>魔王留下一句“城交给你了”就进了寝殿闭关。你是她挑的大总管：魂火井烧着城就活着，城下的<b>夜当铺</b>什么都收——鉴定真假、砍价收货、转手赚魂火。</p>
<p>出征时把野生魔物打残，用契约灯笼收进城里；勇者小队会定期来攻城，打赢了俘虏关进地牢，多去劝几次就会成为伙伴。有些伙伴会以客人的身份来当铺，来三次就留下。</p>
<p>回合制，最多 5 位出战，另带 2 只后援魔物：火克木、木克水、水克火，光暗互克；回魂药不占回合。新存档走新主线《百夜赎月》（30 章），旧存档继续第一部。不受茶馆「经典 / 辅助模式」开关影响。</p>`,
  icon(g, w, h) {
    const D = BX.draw;
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2a1840'); sky.addColorStop(0.65, '#4a2858'); sky.addColorStop(1, '#1a1024');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,240,210,' + (0.35 + (i % 3) * 0.2) + ')'; g.fillRect((i * 53) % w, (i * 29) % (h * 0.45), 1.6, 1.6); }
    g.save(); g.shadowColor = '#fff3c8'; g.shadowBlur = 16; g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(w * 0.78, h * 0.22, h * 0.11, 0, Math.PI * 2); g.fill(); g.restore();
    /* castle silhouette */
    const b = h * 0.86; g.fillStyle = '#120a1c';
    g.beginPath(); g.moveTo(0, h); g.lineTo(0, b - h * 0.1); g.lineTo(w * 0.16, b - h * 0.1); g.lineTo(w * 0.16, b - h * 0.34); g.lineTo(w * 0.22, b - h * 0.46); g.lineTo(w * 0.28, b - h * 0.34);
    g.lineTo(w * 0.28, b - h * 0.24); g.lineTo(w * 0.4, b - h * 0.24); g.lineTo(w * 0.4, b - h * 0.52); g.lineTo(w * 0.47, b - h * 0.66); g.lineTo(w * 0.54, b - h * 0.52); g.lineTo(w * 0.54, b - h * 0.2);
    g.lineTo(w * 0.66, b - h * 0.2); g.lineTo(w * 0.66, b - h * 0.08); g.lineTo(w, b - h * 0.08); g.lineTo(w, h); g.closePath(); g.fill();
    g.save(); g.shadowColor = '#ff8a3d'; g.shadowBlur = 10; g.fillStyle = '#ffb050';
    for (const [x, y] of [[0.22, 0.3], [0.47, 0.5], [0.47, 0.36], [0.6, 0.12], [0.08, 0.04]]) g.fillRect(w * x - 3, b - h * y - 4, 6, 8);
    g.restore();
    /* pawnshop lantern hanging on the right */
    const lx = w * 0.82, ly = h * 0.58, r = h * 0.12;
    g.strokeStyle = '#3a2a20'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, ly - r * 1.9); g.lineTo(lx, ly - r); g.stroke();
    g.save(); g.shadowColor = '#ff8a3d'; g.shadowBlur = 18;
    const lg = g.createRadialGradient(lx, ly, 2, lx, ly, r * 1.2); lg.addColorStop(0, '#ffe08a'); lg.addColorStop(0.6, '#ff8a3d'); lg.addColorStop(1, '#a83a14');
    g.fillStyle = lg; g.beginPath(); g.ellipse(lx, ly, r * 0.85, r, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.strokeStyle = 'rgba(120,40,10,.55)'; g.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { const yy = ly + k * r * 0.35, ww = Math.sqrt(Math.max(0, 1 - (k * 0.35) ** 2)) * r * 0.85; g.beginPath(); g.moveTo(lx - ww, yy); g.lineTo(lx + ww, yy); g.stroke(); }
    g.fillStyle = '#3a2a20'; D.rr(g, lx - r * 0.45, ly - r * 1.12, r * 0.9, r * 0.2, 2); g.fill(); D.rr(g, lx - r * 0.45, ly + r * 0.94, r * 0.9, r * 0.2, 2); g.fill();
    g.fillStyle = '#5a1a0a'; g.font = 'bold ' + Math.round(r * 0.8) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('当', lx, ly + 1);
  },
  create(ctx) {
    const ui = ctx.ui('yd-wrap');
    ui.style.cssText = 'position:absolute;inset:0;pointer-events:auto;background:#120d1c';
    if (BX.ARTIFACT) {   /* the yedang folder isn't published with the single-file version */
      ui.innerHTML = '<div class="bx-panel" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:340px;text-align:center;line-height:1.7">魔城夜当需要在游戏厅网页版里玩：<br><b>chunxiao-lin-2023.github.io/Claude_space_0/baixi/</b></div>';
      return { st: {}, frame() {} };
    }
    const fr = document.createElement('iframe');
    fr.src = '../yedang/?embed=1';
    fr.title = '魔城夜当';
    fr.allow = 'fullscreen; autoplay; clipboard-write';
    fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#120d1c';
    ui.appendChild(fr);
    ctx.status('魔城夜当 · 魔王不在家，夜当铺营业中');
    const post = m => { try { fr.contentWindow && fr.contentWindow.postMessage(Object.assign({ yedang: 1 }, m), '*'); } catch (e) {} };
    ctx.on(window, 'message', e => { if (e.source === fr.contentWindow && e.data && e.data.yedang && e.data.lobby) BX.toLobby(); });
    setTimeout(() => { try { fr.focus(); } catch (e) {} }, 300);
    return {
      st: {},
      frame() {},
      destroy() { post({ save: 1 }); setTimeout(() => { try { fr.src = 'about:blank'; fr.remove(); } catch (e) {} }, 60); }
    };
  }
});
