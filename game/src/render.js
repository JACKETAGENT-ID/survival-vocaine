// Every pixel of Frostline Hollow: the snow forest, the day-night light, the
// blizzard, the survivor, the frost wolves, the campfires and igloos, and the
// HUD — health, hunger, warmth, the clock, the pack and the craft bar. The
// renderer only paints the world's state; it never changes it.
import { DAYLIGHT_END, DAY_LENGTH, PALETTE, VIEW, WOLF, WORLD } from './config.js';
import { KIND_BUSH, KIND_ROCK, KIND_TREE } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }

  window.addEventListener('resize', resize);
  resize();

  function toScreen(x, y) {
    return { x: offsetX + x * scale, y: offsetY + y * scale };
  }

  /** Draw one pine: trunk, three snow-capped tiers, a soft ground shadow. */
  function drawPine(x, y, size, night) {
    const s = size / 30;
    ctx.fillStyle = 'rgba(20, 30, 46, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * s, 20 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 14 * s);
    const tiers = [
      { w: 46, top: -52, bottom: -18 },
      { w: 36, top: -40, bottom: -6 },
      { w: 24, top: -28, bottom: 6 },
    ];
    for (const tier of tiers) {
      ctx.fillStyle = night ? '#16382c' : PALETTE.pine;
      ctx.beginPath();
      ctx.moveTo(x, y + tier.top * s);
      ctx.lineTo(x - tier.w / 2 * s, y + tier.bottom * s);
      ctx.lineTo(x + tier.w / 2 * s, y + tier.bottom * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = night ? '#9db4cc' : PALETTE.pineSnow;
      ctx.beginPath();
      ctx.moveTo(x, y + tier.top * s);
      ctx.lineTo(x - tier.w / 4 * s, y + (tier.top + 12) * s);
      ctx.lineTo(x + tier.w / 4 * s, y + (tier.top + 12) * s);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBush(x, y, size, berries, phase, night) {
    ctx.fillStyle = 'rgba(20, 30, 46, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, size * 0.9, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#1d4432' : PALETTE.bush;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.arc(x - size * 0.55, y + size * 0.25, size * 0.6, 0, Math.PI * 2);
    ctx.arc(x + size * 0.55, y + size * 0.25, size * 0.6, 0, Math.PI * 2);
    ctx.fill();
    if (berries > 0) {
      for (let i = 0; i < 5; i += 1) {
        const a = phase + i * 1.256;
        const bx = x + Math.cos(a) * size * 0.55;
        const by = y + Math.sin(a) * size * 0.4 - size * 0.15;
        ctx.fillStyle = PALETTE.berry;
        ctx.beginPath();
        ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawRock(x, y, size, night) {
    ctx.fillStyle = 'rgba(20, 30, 46, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.35, size, size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#5d6b7d' : PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(x - size, y + size * 0.3);
    ctx.lineTo(x - size * 0.5, y - size * 0.7);
    ctx.lineTo(x + size * 0.4, y - size * 0.85);
    ctx.lineTo(x + size, y + size * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = night ? '#9db4cc' : PALETTE.rockSnow;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.5, y - size * 0.7);
    ctx.lineTo(x + size * 0.4, y - size * 0.85);
    ctx.lineTo(x + size * 0.1, y - size * 0.35);
    ctx.lineTo(x - size * 0.2, y - size * 0.3);
    ctx.closePath();
    ctx.fill();
  }

  function drawIgloo(x, y) {
    ctx.fillStyle = 'rgba(20, 30, 46, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef4fb';
    ctx.beginPath();
    ctx.arc(x, y, 46, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b9cfe4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 30, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 15, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.fillStyle = '#20293a';
    ctx.beginPath();
    ctx.arc(x, y + 2, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y + 2, 5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  function drawCampfire(x, y, flame) {
    const glow = 90 + Math.sin(flame) * 14;
    const gradient = ctx.createRadialGradient(x, y, 6, x, y, glow);
    gradient.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
    gradient.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, glow, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 22, y + 2, 44, 6);
    ctx.fillRect(x - 20, y - 2, 40, 6);
    ctx.fillStyle = PALETTE.fireEdge;
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 2);
    ctx.quadraticCurveTo(x - 10, y - 26 - Math.sin(flame) * 4, x, y - 30 - Math.sin(flame * 1.3) * 5);
    ctx.quadraticCurveTo(x + 10, y - 26, x + 13, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 2);
    ctx.quadraticCurveTo(x - 6, y - 16, x, y - 20);
    ctx.quadraticCurveTo(x + 6, y - 16, x + 8, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 4.5, 8 + Math.sin(flame * 1.7) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSurvivor(player, gear, night) {
    const x = player.x;
    const y = player.y;
    ctx.fillStyle = 'rgba(20, 30, 46, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hooded cloak, drawn facing the movement direction.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(player.facing);
    ctx.fillStyle = night ? '#5d3a24' : PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.quadraticCurveTo(2, -15, -12, -11);
    ctx.lineTo(-14, 11);
    ctx.quadraticCurveTo(0, 15, 14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerScarf;
    ctx.fillRect(-14, -4, 7, 8);
    ctx.fillStyle = night ? '#472a18' : PALETTE.playerHood;
    ctx.beginPath();
    ctx.arc(6, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(10, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (player.swing > 0) {
      const swingArc = (0.22 - player.swing) / 0.22;
      ctx.strokeStyle = '#d8dee8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -1.1 + swingArc * 2.2, -0.4 + swingArc * 2.2);
      ctx.stroke();
    }
    ctx.restore();
    if (gear.torch) {
      const tx = x + Math.cos(player.facing + 2.4) * 18;
      const ty = y + Math.sin(player.facing + 2.4) * 18;
      const gradient = ctx.createRadialGradient(tx, ty, 2, tx, ty, 120);
      gradient.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
      gradient.addColorStop(1, 'rgba(255, 140, 50, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(tx, ty, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(224, 82, 82, ${player.hurtFlash * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWolf(wolf) {
    const x = wolf.x;
    const y = wolf.y;
    ctx.fillStyle = 'rgba(20, 30, 46, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wolf.angle);
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-26, -10);
    ctx.lineTo(-24, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(14, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.moveTo(10, -7);
    ctx.lineTo(13, -14);
    ctx.lineTo(16, -6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(19, -11);
    ctx.lineTo(21, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b23a';
    ctx.beginPath();
    ctx.arc(15, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c2433';
    ctx.beginPath();
    ctx.arc(21, 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.wolf;
    ctx.lineWidth = 3;
    for (const legY of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(-8, legY);
      ctx.lineTo(-12, legY + (legY < 0 ? -6 : 6));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, legY);
      ctx.lineTo(12, legY + (legY < 0 ? -6 : 6));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFlakes(state, camX, camY) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const flake of state.flakes) {
      const sx = flake.x - camX;
      const sy = flake.y - camY;
      if (sx < -8 || sx > VIEW.width + 8 || sy < -8 || sy > VIEW.height + 8) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, flake.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function bar(x, y, width, height, fraction, colour, label, value) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 1, y + 1, (width - 2) * clamp(fraction, 0, 1), height - 2);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 12px ' + '"Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + height / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillText(String(value), x + width - 6, y + height / 2 + 0.5);
  }

  function drawHud(state, screen) {
    const { meters, pack, gear, day, clock } = state;
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(14, 12, 250, 92, 10);
    ctx.fill();
    bar(24, 22, 230, 20, meters.health / 100, PALETTE.barHealth, '♥ HEALTH', Math.ceil(meters.health));
    bar(24, 48, 230, 20, meters.hunger / 100, PALETTE.barHunger, '🍖 HUNGER', Math.ceil(meters.hunger));
    bar(24, 74, 230, 20, meters.warmth / 100, PALETTE.barWarmth, '🔥 WARMTH', Math.ceil(meters.warmth));

    // Day, clock and storm banner, top centre.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - 130, 12, 260, 52, 10);
    ctx.fill();
    const night = clock >= DAYLIGHT_END;
    const sunMoon = night ? '☾' : '☀';
    const hour = Math.floor((clock / DAY_LENGTH) * 24);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${sunMoon} DAY ${day}  ·  ${String(hour).padStart(2, '0')}:00`, VIEW.width / 2, 30);
    ctx.fillStyle = state.storm ? '#ffd166' : PALETTE.hudMuted;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText(state.storm ? '❄ BLIZZARD — FIND SHELTER ❄' : night ? 'Night — wolves hunt' : 'Gather before dark', VIEW.width / 2, 52);

    // Pack and craft bar, bottom.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(14, VIEW.height - 64, 560, 50, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🪵 ${pack.wood}   🪨 ${pack.stone}   🫐 ${pack.berry}   🦴 ${pack.hide}`, 26, VIEW.height - 40);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillText('Q eat berry · E gather · Space / click swing axe', 26, VIEW.height - 22);
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(VIEW.width - 474, VIEW.height - 64, 460, 50, 10);
    ctx.fill();
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    const crafts = [
      ['1', 'Torch', '2🪵', gear.torch],
      ['2', 'Campfire', '3🪵 2🪨', false],
      ['3', 'Igloo', '4🪵 4🪨', false],
      ['4', 'Bandage', '2🫐', false],
      ['5', 'Coat', '2🦴', gear.coat],
    ];
    let cx = VIEW.width - 462;
    for (const [key, label, cost, owned] of crafts) {
      ctx.fillStyle = owned ? '#4fc3f7' : PALETTE.hudText;
      ctx.textAlign = 'left';
      ctx.fillText(`[${key}] ${label}`, cx, VIEW.height - 40);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = '11px "Trebuchet MS", sans-serif';
      ctx.fillText(owned ? 'owned' : cost, cx, VIEW.height - 22);
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      cx += 92;
    }

    if (state.toastTimer > 0 && screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(16, 24, 38, 0.8)';
      const tw = ctx.measureText(state.toast).width + 28;
      ctx.beginPath();
      ctx.roundRect(VIEW.width / 2 - tw / 2, 78, tw, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.toast, VIEW.width / 2, 94);
    }

    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Score ${state.gathered * 10 + state.nightsSurvived * 100 + state.kills * 25} · ${state.kills} wolves driven off`, VIEW.width - 16, 84);
  }

  function drawOverlay(title, lines, hint) {
    ctx.fillStyle = 'rgba(8, 14, 28, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 90);
    ctx.font = '19px "Trebuchet MS", sans-serif';
    let y = VIEW.height / 2 - 20;
    for (const line of lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 30;
    }
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.fillText(hint, VIEW.width / 2, y + 26);
  }

  function draw(state, screen, best) {
    resize();
    const camX = state.camera.x;
    const camY = state.camera.y;
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
    ctx.setTransform(scale, 0, 0, scale, offsetX + shakeX * scale, offsetY + shakeY * scale);
    ctx.clearRect(-40, -40, VIEW.width + 80, VIEW.height + 80);

    const night = state.clock >= DAYLIGHT_END;
    const light = night ? 0 : Math.sin((state.clock / DAYLIGHT_END) * Math.PI);
    // Snowfield with a cold gradient that deepens as the light fades.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    if (night) {
      sky.addColorStop(0, '#2a3a5c');
      sky.addColorStop(1, '#4a5f83');
    } else if (light < 0.45) {
      sky.addColorStop(0, '#e8b48a');
      sky.addColorStop(1, '#c9d8e8');
    } else {
      sky.addColorStop(0, '#bcd6ee');
      sky.addColorStop(1, '#e6eef6');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-40, -40, VIEW.width + 80, VIEW.height + 80);

    // World-space drawing, translated by the camera.
    ctx.save();
    ctx.translate(-camX, -camY);
    ctx.fillStyle = night ? PALETTE.snowNight : PALETTE.snowDay;
    ctx.fillRect(camX - 40, camY - 40, VIEW.width + 80, VIEW.height + 80);
    for (const drift of state.drifts) {
      ctx.fillStyle = night ? '#7d92ad' : PALETTE.snowShadow;
      ctx.beginPath();
      ctx.ellipse(drift.x, drift.y, drift.rx, drift.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // World edge: the treeline that hems the hollow in.
    ctx.fillStyle = night ? '#12261e' : PALETTE.pine;
    ctx.fillRect(camX - 40, camY - 40, VIEW.width + 80, 26);
    ctx.fillRect(camX - 40, camY + VIEW.height + 14, VIEW.width + 80, 26);

    const drawables = [];
    for (const res of state.resources) {
      if (res.active) drawables.push({ y: res.y, draw: () => {
        if (res.kind === KIND_TREE) drawPine(res.x, res.y, res.size, night);
        else if (res.kind === KIND_BUSH) drawBush(res.x, res.y, res.size, res.hits, res.phase, night);
        else drawRock(res.x, res.y, res.size, night);
      } });
    }
    for (const item of state.built) {
      if (!item.active) continue;
      drawables.push({ y: item.y, draw: () => {
        if (item.kind === 'igloo') drawIgloo(item.x, item.y);
        else drawCampfire(item.x, item.y, item.flame);
      } });
    }
    for (const wolf of state.wolves) {
      if (wolf.active) drawables.push({ y: wolf.y, draw: () => drawWolf(wolf) });
    }
    drawables.push({ y: state.player.y, draw: () => drawSurvivor(state.player, state.gear, night) });
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    // Gather progress ring over the resource being worked.
    const target = state.player.gatherTarget;
    if (target && state.player.gatherTimer > 0) {
      const frac = state.player.gatherTimer / 0.55;
      ctx.strokeStyle = 'rgba(16, 24, 38, 0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(target.x, target.y - 34, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(target.x, target.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }

    // Warmth rings: campfire glow and igloo shelter, drawn faintly so the
    // player can read the safe ground at a glance.
    for (const item of state.built) {
      if (!item.active) continue;
      ctx.strokeStyle = item.kind === 'campfire' ? 'rgba(255, 190, 80, 0.35)' : 'rgba(79, 195, 247, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.kind === 'campfire' ? 170 : 128, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Night darkness, then the blizzard's white veil, then falling snow.
    const darkness = night ? 0.36 : (1 - light) * 0.22;
    if (darkness > 0.01) {
      ctx.fillStyle = `rgba(8, 14, 34, ${darkness})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (state.storm) {
      ctx.fillStyle = PALETTE.stormTint;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    drawFlakes(state, camX, camY);

    // Warm light around the survivor's torch and campfires punches through the dark.
    if (night || state.storm) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const item of state.built) {
        if (!item.active || item.kind !== 'campfire') continue;
        const p = toScreen(item.x - camX, item.y - camY);
        const gradient = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 150 * scale);
        gradient.addColorStop(0, 'rgba(255, 170, 60, 0.28)');
        gradient.addColorStop(1, 'rgba(255, 140, 50, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 150 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (state.player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(224, 82, 82, ${state.player.hurtFlash * 0.22})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    drawHud(state, screen);

    if (screen === SCREEN_TITLE) {
      drawOverlay('FROSTLINE HOLLOW', [
        'A snow forest. Three nights. One survivor — you.',
        'Gather wood, stone and berries. Craft a torch, a campfire, an igloo.',
        'Eat to stay fed, stay warm, and drive the frost wolves off.',
        'Survive until the dawn of Day 4.',
        '',
        'WASD / arrows — move      E — gather      Space / click — swing axe',
        'Q — eat a berry      1–5 — craft      P — pause',
      ], 'Press Space or click to begin');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('PAUSED', ['The hollow waits under its snow.'], 'Press P or Space to keep going');
    } else if (screen === SCREEN_OVER) {
      drawOverlay('THE HOLLOW KEEPS YOU', [
        `You lasted ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'} and gathered ${state.gathered} times.`,
        `Wolves driven off: ${state.kills}. Best score: ${best}.`,
      ], 'Press Space or click to try again');
    } else if (screen === SCREEN_WIN) {
      drawOverlay('DAWN OF DAY 4 — YOU SURVIVED', [
        `Three nights in Frostline Hollow, and the sun still rises for you.`,
        `Gathered ${state.gathered} times · ${state.kills} wolves driven off · best ${best}.`,
      ], 'Press Space or click to play again');
    }
  }

  return { draw, resize, toScreen };
}
