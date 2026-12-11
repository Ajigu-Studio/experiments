"use strict";

// Use the real scene shader, with weather and lightning held still for comparison.
async function startLighting() {
  const lab = document.querySelector("#light-lab");
  const frame = lab.querySelector(".frame");
  const output = lab.querySelector("canvas");
  const controls = document.querySelector("#light-controls");
  const torch = document.querySelector("#torch");
  const jump = document.querySelector("#try-torch");
  const caption = document.querySelector("#light-note");
  const lampButtons = Array.from(controls.querySelectorAll("[data-lamp]"));
  const lit = [1, 1, 1, 1];
  const origins = [[308, 244], [984, 269], [583, 334], [740, 353]];
  const spot = [488, 460];
  const look = [0, 0];
  let beam = false;
  let gpu;
  try {
    const images = await Promise.all(["alley.jpg", "light0.png", "light1.png", "light2.png", "light3.png", "depth.jpg", "normal.jpg"].map(async file => {
      const image = new Image();
      image.src = pictureURL(file);
      await image.decode();
      return image;
    }));
    const blank = document.createElement("canvas");
    blank.width = blank.height = 1;
    blank.getContext("2d", { alpha: false }).fillRect(0, 0, 1, 1);
    gpu = await FZgpu(output, images, blank);
    gpu.resize(W, H);
    gpu.render(0, W, H, look, spot, lit, 0, 0, 0, 0);
  } catch (error) {
    console.warn("Lighting preview unavailable", error);
    caption.textContent = "当前浏览器无法启动实时打光。往下看第二节，仍然可以对比全亮、关灯和光照图。";
    return;
  }
  output.hidden = controls.hidden = jump.hidden = false;
  frame.classList.add("interactive");
  let requested = false;
  function redraw() {
    if (requested) return;
    requested = true;
    requestAnimationFrame(() => {
      requested = false;
      gpu.render(0, W, H, look, spot, lit, 0, Number(beam), 0, 0);
    });
  }
  function syncLighting() {
    lampButtons.forEach(b => b.setAttribute("aria-pressed", String(!!lit[b.dataset.lamp])));
    torch.setAttribute("aria-pressed", String(beam));
    const off = lampButtons.filter(b => !lit[b.dataset.lamp]).map(b => b.textContent);
    const state = off.length === 4 ? "四盏灯都关了，远处的白灯还亮着。" :
      off.length ? off.join("、") + "已关。留意门框、墙面和倒影。" : "点图里的灯笼或下方的灯名，可以任意组合四盏灯。";
    caption.textContent = beam ? "移动鼠标，或在图上轻点。对比木门、墙角和路面被照亮时的区别。" : state;
    redraw();
  }
  function aimLight(event) {
    const box = frame.getBoundingClientRect();
    spot[0] = (event.clientX - box.left) / box.width * W;
    spot[1] = (event.clientY - box.top) / box.height * H;
    if (!reducedMotion.matches) {
      look[0] = spot[0] * 2 / W - 1;
      look[1] = spot[1] * 2 / H - 1;
    }
    redraw();
  }
  frame.addEventListener("pointermove", aimLight);
  frame.addEventListener("click", event => {
    aimLight(event);
    const closest = origins.map(([x, y], i) => ({i, distance: Math.hypot(x - spot[0], y - spot[1])}))
      .sort((a, b) => a.distance - b.distance)[0];
    if (closest.distance < Math.max(closest.i < 2 ? 68 : 42, 21 * W / frame.clientWidth)) {
      lit[closest.i] = 1 - lit[closest.i];
      syncLighting();
    }
  });
  lampButtons.forEach(button => button.addEventListener("click", () => {
    const i = Number(button.dataset.lamp);
    lit[i] = 1 - lit[i];
    syncLighting();
  }));
  torch.addEventListener("click", () => {
    beam = !beam;
    syncLighting();
  });
  jump.addEventListener("click", () => {
    beam = true;
    spot[0] = 488;
    spot[1] = 460;
    syncLighting();
    visitFigure(jump, lab, torch);
  });
  torch.addEventListener("keydown", event => {
    const delta = {ArrowUp: [0, -40], ArrowDown: [0, 40], ArrowLeft: [-40, 0], ArrowRight: [40, 0]}[event.key];
    if (!beam || !delta) return;
    event.preventDefault();
    spot[0] = Math.min(W, Math.max(0, spot[0] + delta[0]));
    spot[1] = Math.min(H, Math.max(0, spot[1] + delta[1]));
    redraw();
  });
  syncLighting();
}
startLighting();
