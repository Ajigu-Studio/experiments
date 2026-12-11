"use strict";

const mapInfo = {
  alley: ["alley.jpg", "原图。巷子里四盏灯都亮着，可以对照墙上的暖光和石板路上的倒影。"],
  normal: ["normal.jpg", "法线图里的颜色代表表面朝向。对照一下石板路、门板和两侧的墙。"],
  depth: ["depth.jpg", "深度图记录相对远近。沿着石板路从脚下看到巷子尽头，灰度也在变化。"],
  off: ["how-it-works/left-far-off.jpg", "Gemini 生成的关灯图。左远灯的灯纸还在，门框和积水里的暖光暗了下来。"],
  light2: ["light2.png", "校正、相减、去噪后得到的光照比例图。往下看，台阶和水里的红光也在里面。"]
};
const maps = document.querySelector("#maps");
const pictureURL = file => "../" + file;
for (const panel of [maps, document.querySelector("#passes")]) {
  const figure = panel.closest("figure");
  const image = figure.querySelector("img");
  const caption = figure.querySelector("figcaption");
  panel.hidden = false;
  panel.addEventListener("click", event => {
    const selected = event.target.closest("[data-map]");
    if (!selected) return;
    const [file, description] = mapInfo[selected.dataset.map];
    image.src = pictureURL(file);
    image.alt = description;
    caption.textContent = description;
    for (const button of panel.children) button.setAttribute("aria-pressed", String(button === selected));
  });
  image.addEventListener("error", () => {
    caption.textContent = "这张图暂时没加载出来，请点其他图层或重试。";
  });
}

const view = document.querySelector("#weather-view");
const marks = document.querySelector("#marks").getContext("2d");
const switches = document.querySelector("#switches");
const explain = document.querySelector("#explain");
const pause = document.querySelector("#pause");
const layers = { air: true, water: true, drips: true };
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reducedMotion.matches, annotated = true, visible = false;
let seconds = 2.75, lastFrame = 0, frameId = 0;
effects.id = "motion";
effects.setAttribute("aria-hidden", "true");
view.insertBefore(effects, marks.canvas);
view.classList.add("active");
pause.hidden = switches.hidden = false;

// Trace the scene's click test in image space, including the step at the right-hand wall.
const road = new Path2D();
road.moveTo(bank(446)[0], 446);
for (let y = 446; y <= H; y++) road.lineTo(bank(y)[1], y);
for (let y = H; y >= 446; y--) road.lineTo(bank(y)[0], y);
road.closePath();

function mark(x, y, hit) {
  marks.clearRect(0, 0, W, H);
  const unit = Math.min(2, Math.max(1, 780 / view.clientWidth));
  if (annotated && layers.water) {
    marks.fillStyle = "rgba(67,196,222,.17)";
    marks.fill(road);
    marks.strokeStyle = "#96efff";
    marks.lineWidth = 1.7 * unit;
    marks.setLineDash([7 * unit, 5 * unit]);
    marks.stroke(road);
    marks.setLineDash([]);
  }
  if (annotated && layers.drips) {
    for (const [a, b] of eaves) {
      marks.beginPath();
      marks.arc(a, b, 6 * unit, 0, 2 * Math.PI);
      marks.fillStyle = "#ffc46d";
      marks.fill();
      marks.lineWidth = 2 * unit;
      marks.strokeStyle = "#4d230b";
      marks.stroke();
    }
  }
  if (x === undefined) return;
  marks.strokeStyle = hit ? "#abf4ff" : "#fff2d7";
  marks.lineWidth = 2.5 * unit;
  marks.beginPath();
  marks.arc(x, y, 13 * unit, 0, 2 * Math.PI);
  marks.stroke();
  if (!hit) {
    marks.beginPath();
    for (const sign of [-1, 1]) {
      marks.moveTo(x - 6 * unit, y - sign * 6 * unit);
      marks.lineTo(x + 6 * unit, y + sign * 6 * unit);
    }
    marks.stroke();
  }
}
function describe() {
  const {air, water, drips} = layers;
  let text;
  if (!air && !water && !drips) text = "三层都关了。现在只剩那张雨后的巷子图，积水和倒影原本就在图里。";
  else if (!air && !water) text = "只留了屋檐滴水。每一滴都从预先标好的位置出发，越落越快。";
  else if (!air && water) text = "雨丝消失了，水纹还在。它有自己的计时器，不用等雨滴落地。";
  else if (!water) text = "地上不再冒圈，雨丝还在往下落。两种动画可以各自开关。";
  else if (!drips) text = "屋檐不再往下滴水，空中的雨丝和地面水纹仍各自动着。";
  else text = "试试点左边门槛和路中间，看看哪里会起水纹。";
  const labels = [];
  if (annotated && water) labels.push("蓝色是可点击的路面");
  if (annotated && drips) labels.push("金点是滴水的起点");
  explain.textContent = (labels.length ? labels.join("，") + "。" : "") + text;
}
function drawDemo() {
  weather(seconds, .8, layers);
}
function animate(now) {
  if (now - lastFrame >= 1000 / 30) {
    if (lastFrame) seconds += Math.min(.08, (now - lastFrame) / 1000);
    lastFrame = now;
    drawDemo();
  }
  frameId = requestAnimationFrame(animate);
}
function updateLoop() {
  cancelAnimationFrame(frameId);
  lastFrame = 0;
  pause.setAttribute("aria-label", paused ? "播放动画" : "暂停动画");
  pause.querySelector("path").setAttribute("d", paused ? "M6 4l13 8-13 8z" : "M8 5v14M16 5v14");
  drawDemo();
  if (visible && !paused && !document.hidden && Object.values(layers).some(Boolean)) {
    frameId = requestAnimationFrame(animate);
  }
}
pause.addEventListener("click", () => {
  paused = !paused;
  updateLoop();
});
switches.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const active = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(active));
  if (button.id === "guides") annotated = active;
  else layers[button.dataset.layer] = active;
  if (!layers.water) extra.length = 0;
  mark();
  describe();
  updateLoop();
});
view.addEventListener("click", event => {
  if (event.target.closest("button")) return;
  const rect = view.getBoundingClientRect();
  const x = (event.clientX - rect.left) * W / rect.width;
  const y = (event.clientY - rect.top) * H / rect.height;
  const hit = isRoad(x, y);
  mark(x, y, hit);
  if (!hit) explain.textContent = "这里在路面范围外，程序跳过了这次点击。再试试路中间那摊水。";
  else if (!layers.water) explain.textContent = "这里在路面范围内。打开「地面水纹」再点一下，就能看到涟漪。";
  else {
    extra.push([x, y, seconds - (paused ? .35 : 0)]);
    if (extra.length > 20) extra.shift();
    drawDemo();
    explain.textContent = "这里在路面范围内。点一下，程序就在这个位置画出三个先后扩大的椭圆。";
  }
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateLoop();
}).observe(view);
window.addEventListener("resize", () => mark());
document.addEventListener("visibilitychange", updateLoop);
reducedMotion.addEventListener("change", () => {
  paused = reducedMotion.matches;
  updateLoop();
});
mark();
describe();
updateLoop();

// Keep a way back to the paragraph that opened a diagram.
const resume = document.createElement("button");
resume.className = "resume";
resume.textContent = "回到刚才读的地方 ↓";
let opener;
resume.addEventListener("click", () => {
  resume.remove();
  opener.focus({ preventScroll: true });
  opener.scrollIntoView({ block: "center" });
});
function visitFigure(button, figure, focus) {
  opener = button;
  figure.append(resume);
  focus.focus({ preventScroll: true });
  figure.scrollIntoView({ block: "center" });
}
for (const button of document.querySelectorAll("[data-show]")) {
  button.hidden = false;
  button.addEventListener("click", () => {
    const id = button.dataset.show;
    const demo = id in layers;
    const panel = demo ? switches : maps;
    if (demo) {
      for (const option of switches.children) {
        const want = option.id === "guides" || option.dataset.layer === id;
        if ((option.getAttribute("aria-pressed") === "true") !== want) option.click();
      }
    } else {
      maps.querySelector('[data-map="' + id + '"]').click();
    }
    visitFigure(button, panel.closest("figure"), panel.querySelector('[aria-pressed="true"]'));
  });
}
