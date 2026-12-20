/* Interactive dark/light blog engine: Theme toggle, ScrollSpy, Copy, Inline Orthogonal SVGs & Interactive Charts */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const DATA = window.BENCH_DATA || {};

  /* ---------- Utilities ---------- */
  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function ema(arr, alpha = 0.24) {
    const out = new Array(arr.length);
    out[0] = arr[0];
    for (let i = 1; i < arr.length; i++) {
      out[i] = alpha * arr[i] + (1 - alpha) * out[i - 1];
    }
    return out;
  }

  /* ---------- Tooltip ---------- */
  const tooltip = document.createElement("div");
  tooltip.className = "chart-tooltip";
  document.body.appendChild(tooltip);

  function showTip(evt, html) {
    tooltip.innerHTML = html;
    tooltip.classList.add("visible");
    const pad = 14;
    const rect = tooltip.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 10) x = evt.clientX - rect.width - pad;
    if (y < 10) y = evt.clientY + pad;
    tooltip.style.left = x + "px";
    tooltip.style.top = y + "px";
  }

  function hideTip() {
    tooltip.classList.remove("visible");
  }

  /* ---------- Theme Toggle ---------- */
  function initTheme() {
    const btn = document.getElementById("theme-toggle");
    const sunIcon = document.getElementById("icon-sun");
    const moonIcon = document.getElementById("icon-moon");
    const label = document.getElementById("theme-label");

    function apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("blog-theme", theme);
      const dark = theme === "dark";
      if (sunIcon) sunIcon.style.display = dark ? "block" : "none";
      if (moonIcon) moonIcon.style.display = dark ? "none" : "block";
      if (label) label.textContent = dark ? "Light" : "Dark";
    }

    const current = document.documentElement.getAttribute("data-theme") || "light";
    apply(current);

    if (btn) {
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        apply(next);
      });
    }
  }

  /* ---------- ScrollSpy ---------- */
  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
    const sections = links
      .map((a) => ({ a, el: document.querySelector(a.getAttribute("href")) }))
      .filter((x) => x.el);

    if (!sections.length) return;

    function update() {
      const scrollY = window.scrollY + 120;
      let current = sections[0];
      for (const s of sections) {
        if (s.el.offsetTop <= scrollY) current = s;
      }
      for (const s of sections) s.a.classList.toggle("active", s === current);
    }

    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ---------- Copy Buttons ---------- */
  function initCopyButtons() {
    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pre = btn.closest(".code-block")?.querySelector("pre");
        if (!pre) return;
        try {
          await navigator.clipboard.writeText(pre.textContent.trim());
          const orig = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => (btn.textContent = orig), 1500);
        } catch {
          btn.textContent = "Copy failed";
        }
      });
    });
  }

  /* =========================================================================
   * ORTHOGONAL DRAW.IO-STYLE INLINE SVG RENDERER (Auto Dark & Light)
   * ========================================================================= */
  function createDiagramSVG(width, height) {
    const svg = el("svg", { viewBox: `0 0 ${width} ${height}`, role: "img" });
    const defs = el("defs", {}, svg);
    // Crisp solid arrow marker
    const mEnd = el("marker", {
      id: "arr-end",
      viewBox: "0 0 10 10",
      refX: "8.8",
      refY: "5",
      markerWidth: "6.5",
      markerHeight: "6.5",
      orient: "auto",
    }, defs);
    el("path", { d: "M 0 1.2 L 9.5 5 L 0 8.8 z", fill: "var(--diag-wire)" }, mEnd);

    const mStart = el("marker", {
      id: "arr-start",
      viewBox: "0 0 10 10",
      refX: "1.2",
      refY: "5",
      markerWidth: "6.5",
      markerHeight: "6.5",
      orient: "auto",
    }, defs);
    el("path", { d: "M 9.5 1.2 L 0 5 L 9.5 8.8 z", fill: "var(--diag-wire)" }, mStart);
    return svg;
  }

  function dBox(svg, x, y, w, h, title, subLines, style = "gray", titleFs = 14, subFs = 11) {
    const g = el("g", {}, svg);
    el("rect", {
      x, y, width: w, height: h, rx: 10, ry: 10,
      fill: `var(--diag-${style}-fc)`,
      stroke: `var(--diag-${style}-ec)`,
      "stroke-width": 1.7,
    }, g);
    const cx = x + w / 2;
    if (!subLines || !subLines.length) {
      const t = el("text", {
        x: cx, y: y + h / 2 + 5,
        "text-anchor": "middle",
        "font-size": titleFs,
        "font-weight": 550,
        fill: `var(--diag-${style}-tc)`,
      }, g);
      t.textContent = title;
    } else {
      const titleY = subLines.length === 1 ? y + h * 0.42 : y + h * 0.34;
      const t = el("text", {
        x: cx, y: titleY,
        "text-anchor": "middle",
        "font-size": titleFs,
        "font-weight": 600,
        fill: `var(--diag-${style}-tc)`,
      }, g);
      t.textContent = title;

      subLines.forEach((line, idx) => {
        const sy = (subLines.length === 1 ? y + h * 0.72 : y + h * 0.60 + idx * (subFs + 4.5));
        const st = el("text", {
          x: cx, y: sy,
          "text-anchor": "middle",
          "font-size": subFs,
          fill: `var(--diag-${style}-tc)`,
          opacity: 0.9,
        }, g);
        st.textContent = line;
      });
    }
  }

  function dWire(svg, pts, opts = {}) {
    const { dashed = false, end = true, start = false, label = "", lx = 0, ly = 0, anchor = "middle", fs = 11.2 } = opts;
    const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
    el("path", {
      d,
      fill: "none",
      stroke: "var(--diag-wire)",
      "stroke-width": 1.6,
      "stroke-dasharray": dashed ? "6 4.5" : undefined,
      "marker-end": end ? "url(#arr-end)" : undefined,
      "marker-start": start ? "url(#arr-start)" : undefined,
    }, svg);

    if (label) {
      const lines = label.split("\n");
      lines.forEach((ln, idx) => {
        const tx = el("text", {
          x: lx,
          y: ly + idx * (fs + 3.5),
          "text-anchor": anchor,
          "font-size": fs,
          fill: "var(--diag-label)",
        }, svg);
        tx.textContent = ln;
      });
    }
  }

  /* Diagram 1: End-to-End Architecture Overview */
  function renderArchitectureDiagram() {
    const host = document.getElementById("diag-architecture");
    if (!host) return;
    host.innerHTML = "";
    const svg = createDiagramSVG(960, 480);

    // 3x3 orthogonal grid (zero crossings)
    // Cols: [24..224] (w=200), [336..608] (w=272), [720..936] (w=216)
    // Rows: [24..112] (h=88), [192..280] (h=88), [368..456] (h=88)

    // Top row
    dBox(svg, 24, 24, 200, 88, "CPU Engram Offload", ["196B N-gram (layers 1, 14)", "MXFP4 → FP8 lossless"], "orange", 13.5, 10.8);
    dBox(svg, 336, 24, 272, 88, "4× B200 Rollout Engine", ["vLLM v0.31 + FlashInfer (TP4/EP4)", "TRT-LLM NVFP4 MoE · 1,967 tok/s"], "yellow", 14, 10.8);
    dBox(svg, 720, 24, 216, 88, "GRPO Verifier", ["32 rollouts/step (G=8)", "Reward 0.884 · 100% pass@8"], "gray", 13.5, 10.8);

    // Middle row
    dBox(svg, 24, 192, 200, 88, "NVFP4 Weights", ["row-scaled, 1×16 block", "PTX e2m1x2 (0.76 ms sync)"], "green", 13.5, 10.8);
    dBox(svg, 336, 192, 272, 88, "Shrunk-Q FlashMLA", ["RHT-128 NVFP4 Q×K + BF16 RoPE", "420 B/tok · 1.38× · 21.6× less VRAM"], "green", 13.8, 10.8);
    dBox(svg, 720, 192, 216, 88, "Aligned NVFP4 Fprop", ["SM100 CUTLASS EVT (FP32 acc)", "row-scaled act + weight"], "yellow", 13.5, 10.8);

    // Bottom row
    dBox(svg, 24, 368, 200, 88, "Optimizer States", ["FP32 master weight", "BF16 copy (AdamW)"], "orange", 13.5, 10.8);
    dBox(svg, 336, 368, 272, 88, "Backward (HP / Dequant)", ["BF16 tensor core, FP32 acc", "-85% / -79% peak e2e mem"], "yellow", 13.8, 10.8);
    dBox(svg, 720, 368, 216, 88, "BF16 Gradients", ["zero grad spikes", "rollout-vs-train KL = 0.0000"], "gray", 13.5, 10.8);

    // Orthogonal wires
    dWire(svg, [[224, 68], [336, 68]], { dashed: true, end: true, start: true, label: "UVA lookup", lx: 280, ly: 58 });
    dWire(svg, [[472, 112], [472, 192]], { end: true, start: true, label: "KV (420 B/tok)", lx: 482, ly: 156, anchor: "start" });
    dWire(svg, [[608, 68], [720, 68]], { label: "trajectories", lx: 664, ly: 58 });
    dWire(svg, [[828, 112], [828, 192]], { label: "logprobs +\nadvantages", lx: 838, ly: 148, anchor: "start" });
    dWire(svg, [[828, 280], [828, 368]], { label: "GRPO loss", lx: 838, ly: 328, anchor: "start" });
    dWire(svg, [[720, 412], [608, 412]], { label: "keep BF16", lx: 664, ly: 402 });
    dWire(svg, [[336, 428], [224, 428]], { label: "Wgrad", lx: 280, ly: 446 });
    dWire(svg, [[224, 392], [336, 392]], { dashed: true, label: "BF16 / dequant", lx: 280, ly: 382 });
    dWire(svg, [[124, 368], [124, 280]], { label: "PTX quantize\n(0.76 ms)", lx: 134, ly: 318, anchor: "start" });

    // NVFP4 Weights -> Rollout (weight sync)
    dWire(svg, [[224, 216], [280, 216], [280, 90], [336, 90]], { dashed: true, label: "to rollout", lx: 271, ly: 156, anchor: "end" });
    // NVFP4 Weights -> Aligned Fprop (shared per-row weight contract, horizontal corridor y=322)
    dWire(svg, [[224, 256], [280, 256], [280, 324], [666, 324], [666, 236], [720, 236]], {
      dashed: true,
      label: "shared NVFP4 weights (identical per-row scale → KL = 0)",
      lx: 472,
      ly: 314,
    });

    host.appendChild(svg);
  }

  /* Diagram 2: Shrunk-Q FlashMLA Dataflow */
  function renderFlashMLADiagram() {
    const host = document.getElementById("diag-flashmla");
    if (!host) return;
    host.innerHTML = "";
    const svg = createDiagramSVG(960, 345);

    // Col 1: BF16 inputs
    dBox(svg, 16, 26, 148, 68, "BF16 Q/K_rope", ["dim = 64 (guard)"], "gray", 13, 10.6);
    dBox(svg, 16, 138, 148, 68, "BF16 Q_nope", ["dim = 512"], "gray", 13, 10.6);
    dBox(svg, 16, 250, 148, 68, "BF16 c_KV", ["latent dim = 512"], "gray", 13, 10.6);

    // Col 2: RoPE GEMM + NVFP4 Q/K
    dBox(svg, 246, 26, 174, 68, "RoPE GEMM", ["BF16 C_rope (FP32)"], "yellow", 13, 10.6);
    dBox(svg, 246, 138, 174, 68, "NVFP4 Q_rot", ["RHT-128, 1×16 row"], "green", 13, 10.6);
    dBox(svg, 246, 250, 174, 68, "NVFP4 K_rot", ["KV cache (420 B/tok)"], "green", 13, 10.6);

    // Col 3: CUTLASS EVT + L2 Online Softmax
    dBox(svg, 508, 72, 198, 86, "CUTLASS SM100 EVT", ["ga[m]·gb[n]·acc + s·C_rope", "1.68× BF16 (707 TFLOP/s)"], "yellow", 13, 10.4);
    dBox(svg, 508, 232, 198, 86, "L2 Online Softmax", ["tiled P @ c_KV (no S matrix)", "5.4×–21.6× less VRAM"], "yellow", 13, 10.4);

    // Col 4: Exact iRHT + Output
    dBox(svg, 778, 72, 166, 86, "Exact iRHT", ["H · D orthogonal", "(preserves inner prod)"], "orange", 13, 10.4);
    dBox(svg, 778, 232, 166, 86, "BF16 Output O", ["1.38× end-to-end", "KL 0.0091 (< BF16-Q!)"], "gray", 13, 10.4);

    // Zero-crossing orthogonal wires
    dWire(svg, [[164, 60], [246, 60]], { label: "keep BF16", lx: 205, ly: 51 });
    dWire(svg, [[164, 172], [246, 172]], { label: "RHT+PTX", lx: 205, ly: 163 });
    dWire(svg, [[164, 284], [246, 284]], { label: "RHT+PTX", lx: 205, ly: 275 });

    dWire(svg, [[420, 60], [464, 60], [464, 92], [508, 92]], { dashed: true, label: "fuse C_rope", lx: 464, ly: 50 });
    dWire(svg, [[420, 172], [456, 172], [456, 118], [508, 118]]);
    dWire(svg, [[420, 274], [474, 274], [474, 144], [508, 144]], { label: "K_rot", lx: 482, ly: 206, anchor: "start" });
    dWire(svg, [[420, 294], [508, 294]], { dashed: true, label: "V tile", lx: 464, ly: 312 });

    dWire(svg, [[607, 158], [607, 232]], { label: "tile logits", lx: 616, ly: 199, anchor: "start" });
    dWire(svg, [[706, 275], [742, 275], [742, 115], [778, 115]], { label: "O_rot", lx: 734, ly: 199, anchor: "end" });
    dWire(svg, [[861, 158], [861, 232]], { label: "invert", lx: 870, ly: 199, anchor: "start" });

    host.appendChild(svg);
  }

  /* Diagram 3: Interactive High-Precision vs Dequantized Backward Recipes */
  function renderRecipeDiagram(mode = "hp") {
    const host = document.getElementById("diag-recipes");
    if (!host) return;
    host.innerHTML = "";
    const isHP = mode === "hp";
    const svg = createDiagramSVG(820, 410);

    // Exact LMSYS draw.io reference layout
    dBox(svg, 18, 154, 140, 56, "BF16 activation", [], "gray", 13.5);
    dBox(svg, 18, 260, 140, 56, "BF16 weight", [], "gray", 13.5);

    dBox(svg, 214, 102, 172, 66, "NVFP4 activation", ["row-scaled, 1×16 block"], "green", 13.5, 10.6);
    dBox(svg, 214, 198, 172, 68, "Fprop", ["SM100 EVT, FP32 acc", "row-scaled epilogue"], "yellow", 13.5, 10.3);
    dBox(svg, 214, 298, 172, 66, "NVFP4 weight", ["row-scaled, 1×16 block"], "green", 13.5, 10.6);

    dBox(svg, 444, 24, 176, 66, "Wgrad", ["BF16 tensor core, FP32 acc"], "yellow", 13.5, 10.5);
    dBox(svg, 444, 198, 176, 68, "Optimizer states", ["FP32 master weight"], "orange", 13.5, 10.8);
    dBox(svg, 444, 330, 176, 66, "Dgrad", ["BF16 tensor core, FP32 acc"], "yellow", 13.5, 10.5);

    dBox(svg, 660, 266, 144, 56, "BF16 gradient", [], "gray", 13.5);

    // Forward paths
    dWire(svg, [[88, 154], [88, 135], [214, 135]], { label: "quantize", lx: 151, ly: 127 });
    dWire(svg, [[300, 168], [300, 198]]);
    dWire(svg, [[214, 232], [88, 232], [88, 210]], { dashed: true, label: "to next layer", lx: 151, ly: 224 });

    dWire(svg, [[88, 316], [88, 331], [214, 331]], { label: "quantize", lx: 151, ly: 348 });
    dWire(svg, [[300, 298], [300, 266]]);
    dWire(svg, [[386, 331], [488, 331]], { dashed: true, label: "to rollout (KL=0)", lx: 437, ly: 322 });

    // Wgrad -> Optimizer -> BF16 weight
    dWire(svg, [[532, 90], [532, 198]]);
    dWire(svg, [[532, 266], [532, 288], [158, 288]], { dashed: true });

    // Gradient paths
    dWire(svg, [[732, 266], [732, 57], [620, 57]], { label: "keep BF16", lx: 676, ly: 49 });
    dWire(svg, [[732, 322], [732, 363], [620, 363]], { label: "keep BF16", lx: 676, ly: 355 });
    dWire(svg, [[532, 330], [532, 294], [660, 294]], { dashed: true, label: "to prev layer", lx: 596, ly: 286 });

    if (isHP) {
      dWire(svg, [[88, 135], [88, 57], [444, 57]], { label: "keep BF16 (save BF16 act)", lx: 210, ly: 49 });
      dWire(svg, [[88, 331], [88, 382], [444, 382]], { label: "keep BF16 (save BF16 weight)", lx: 210, ly: 374 });
    } else {
      dWire(svg, [[300, 102], [300, 57], [444, 57]], { label: "dequantize NVFP4 → BF16", lx: 372, ly: 49 });
      dWire(svg, [[300, 364], [300, 382], [444, 382]], { label: "dequantize NVFP4 → BF16", lx: 372, ly: 374 });
    }

    host.appendChild(svg);
  }

  /* =========================================================================
   * ZERO-DEPENDENCY INTERACTIVE SVG CHARTS (Auto Dark & Light + Tooltips)
   * ========================================================================= */
  function createChartFrame(W, H, pad) {
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}` });
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    return { svg, iw, ih, W, H, pad };
  }

  function drawAxes(frame, yMin, yMax, yTicks, yLabel, xLabels, yFmt = (v) => String(v)) {
    const { svg, iw, ih, pad } = frame;
    const mapY = (v) => pad.t + ih * (1 - (v - yMin) / (yMax - yMin));

    // Horizontal grid & y ticks
    for (let i = 0; i <= yTicks; i++) {
      const val = yMin + ((yMax - yMin) * i) / yTicks;
      const y = mapY(val);
      el("line", { x1: pad.l, x2: pad.l + iw, y1: y, y2: y, stroke: "var(--chart-grid)", "stroke-width": 1 }, svg);
      const tx = el("text", { x: pad.l - 9, y: y + 4, "text-anchor": "end", "font-size": 11, fill: "var(--chart-text)" }, svg);
      tx.textContent = yFmt(val);
    }

    // Axis spines
    el("line", { x1: pad.l, x2: pad.l + iw, y1: pad.t + ih, y2: pad.t + ih, stroke: "var(--chart-axis)", "stroke-width": 1.1 }, svg);
    el("line", { x1: pad.l, x2: pad.l, y1: pad.t, y2: pad.t + ih, stroke: "var(--chart-axis)", "stroke-width": 1.1 }, svg);

    // Y label
    const yl = el("text", {
      x: 16,
      y: pad.t + ih / 2,
      transform: `rotate(-90 16 ${pad.t + ih / 2})`,
      "text-anchor": "middle",
      "font-size": 11.8,
      "font-weight": 550,
      fill: "var(--chart-text)",
    }, svg);
    yl.textContent = yLabel;

    // X category labels if provided
    if (xLabels) {
      const step = iw / xLabels.length;
      xLabels.forEach((lbl, idx) => {
        const cx = pad.l + step * (idx + 0.5);
        lbl.split("\n").forEach((ln, li) => {
          const tx = el("text", {
            x: cx,
            y: pad.t + ih + 18 + li * 14,
            "text-anchor": "middle",
            "font-size": 11,
            fill: "var(--chart-text)",
          }, svg);
          tx.textContent = ln;
        });
      });
    }
    return mapY;
  }

  function drawLegend(svg, items, xStart, yTop) {
    let x = xStart;
    let y = yTop;
    items.forEach((it) => {
      if (x > 640) {
        x = xStart;
        y += 18;
      }
      if (it.line) {
        el("line", {
          x1: x, x2: x + 16, y1: y - 4, y2: y - 4,
          stroke: it.color, "stroke-width": 2.4,
          "stroke-dasharray": it.dash || undefined,
        }, svg);
      } else {
        el("rect", { x, y: y - 9, width: 11, height: 11, rx: 2.5, fill: it.color }, svg);
      }
      const tx = el("text", { x: x + (it.line ? 21 : 16), y: y, "font-size": 11.2, fill: "var(--chart-text)" }, svg);
      tx.textContent = it.label;
      x += (it.line ? 26 : 22) + it.label.length * 6.3 + 12;
    });
  }

  /* Chart 1: Linear Memory & SM100 Speed Progression */
  function renderLinearChart(tab = "speed") {
    const host = document.getElementById("chart-linear");
    if (!host || !DATA.linear_memory) return;
    host.innerHTML = "";
    const frame = createChartFrame(760, 355, { l: 64, r: 22, t: 46, b: 56 });
    const { svg, iw, ih, pad } = frame;

    if (tab === "memory") {
      const rows = DATA.linear_memory;
      const cats = ["default\n(NVFP4 bwd)", "high precision\n(BF16 bwd)", "dequantized\n(Dequant bwd)", "bf16_cublas\n(Reference)"];
      const mapY = drawAxes(frame, 0, 360, 6, "Peak Allocated Memory (MB)", cats, (v) => `${v}`);
      drawLegend(svg, [
        { label: "fwd_alloc (MB)", color: "var(--c-tensor)" },
        { label: "bwd_alloc (MB)", color: "var(--c-deq)" },
        { label: "e2e_alloc (MB)", color: "var(--c-evt)" },
      ], 66, 22);

      const gW = iw / rows.length;
      const bW = Math.min(34, gW * 0.22);
      const metrics = [
        { key: "fwd_alloc", name: "fwd_alloc", color: "var(--c-tensor)" },
        { key: "bwd_alloc", name: "bwd_alloc", color: "var(--c-deq)" },
        { key: "e2e_alloc", name: "e2e_alloc", color: "var(--c-evt)" },
      ];

      rows.forEach((r, i) => {
        const cx = pad.l + gW * (i + 0.5);
        metrics.forEach((m, j) => {
          const val = r[m.key];
          const x = cx + (j - 1) * (bW + 3) - bW / 2;
          const y = mapY(val);
          const h = pad.t + ih - y;
          const bar = el("rect", { x, y, width: bW, height: Math.max(1, h), rx: 3, fill: m.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>${r.mode}</b><br>${m.name}: <b>${val.toFixed(2)} MB</b><br>e2e time: ${r.e2e_ms.toFixed(3)} ms`));
          bar.addEventListener("mouseleave", hideTip);
          const lbl = el("text", { x: x + bW / 2, y: y - 5, "text-anchor": "middle", "font-size": 10.2, "font-weight": 600, fill: "var(--chart-text)" }, svg);
          lbl.textContent = Math.round(val);
        });
      });
    } else {
      const rows = DATA.linear_prog;
      const cats = ["Blog\n2048→8192", "DSV4.1 Up\n2048×5120→2304", "DSV4.1 Up\n4096×5120→2304", "DSV4.1 Down\n2048×2304→5120", "DSV4.1 Down\n4096×2304→5120"];
      const mapY = drawAxes(frame, 0, 2400, 6, "Throughput (TFLOP/s)", cats, (v) => `${v}`);
      drawLegend(svg, [
        { label: "cuBLAS BF16", color: "var(--c-bf16)" },
        { label: "v1 BF16 Quant", color: "var(--c-muted)" },
        { label: "v2 SM100 PTX", color: "var(--c-deq)" },
        { label: "v3 CUTLASS EVT", color: "var(--c-evt)" },
      ], 66, 22);

      const gW = iw / rows.length;
      const bW = Math.min(24, gW * 0.18);
      const series = [
        { key: "bf16_tf", name: "cuBLAS BF16", color: "var(--c-bf16)" },
        { key: "v1_tf", name: "v1 BF16 Quant", color: "var(--c-muted)" },
        { key: "v2_tf", name: "v2 SM100 PTX", color: "var(--c-deq)" },
        { key: "evt_tf", name: "v3 CUTLASS EVT", color: "var(--c-evt)" },
      ];
      rows.forEach((r, i) => {
        const cx = pad.l + gW * (i + 0.5);
        series.forEach((s, j) => {
          const val = r[s.key];
          const x = cx + (j - 1.5) * (bW + 2) - bW / 2;
          const y = mapY(val);
          const h = pad.t + ih - y;
          const bar = el("rect", { x, y, width: bW, height: Math.max(1, h), rx: 3, fill: s.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>${r.shape}</b><br>${s.name}: <b>${val} TFLOP/s</b><br>EVT vs BF16: <b>${r.evt_vs_bf16}×</b> (${r.evt_ms} ms)`));
          bar.addEventListener("mouseleave", hideTip);
          if (s.key === "evt_tf") {
            const sp = el("text", { x: x + bW / 2, y: y - 5, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--c-evt)" }, svg);
            sp.textContent = `${r.evt_vs_bf16.toFixed(2)}×`;
          }
        });
      });
    }
    host.appendChild(svg);
  }

  /* Chart 2: Shrunk-Q MLA & FlashMLA */
  function renderMLAChart(tab = "evt") {
    const host = document.getElementById("chart-mla");
    if (!host || !DATA.mla_scores_evt) return;
    host.innerHTML = "";
    const frame = createChartFrame(760, 355, { l: 64, r: 22, t: 46, b: 56 });
    const { svg, iw, ih, pad } = frame;

    if (tab === "evt") {
      const rows = DATA.mla_scores_evt;
      const cats = ["Decode\nbs16, 8k", "Decode\nbs64, 8k", "Decode\nbs64, 32k", "Prefill\n128t, 16k"];
      const mapY = drawAxes(frame, 0, 1.9, 5, "Speedup vs BF16 Logits", cats, (v) => `${v.toFixed(2)}×`);
      drawLegend(svg, [
        { label: "BF16 Baseline (1.00×)", color: "var(--c-bf16)", line: true, dash: "5 4" },
        { label: "v2 Fused Post-Op", color: "var(--c-deq)" },
        { label: "v3 CUTLASS SM100 EVT", color: "var(--c-evt)" },
      ], 66, 22);

      const y1 = mapY(1.0);
      el("line", { x1: pad.l, x2: pad.l + iw, y1, y2: y1, stroke: "var(--c-bf16)", "stroke-width": 1.6, "stroke-dasharray": "5 4" }, svg);

      const gW = iw / rows.length;
      const bW = 40;
      rows.forEach((r, i) => {
        const cx = pad.l + gW * (i + 0.5);
        const spV2 = r.bf16_ms / r.v2_postop_ms;
        [
          { val: spV2, name: "v2 Fused Post-Op", color: "var(--c-deq)", dx: -bW / 2 - 3 },
          { val: r.evt_vs_bf16, name: "v3 CUTLASS SM100 EVT", color: "var(--c-evt)", dx: bW / 2 + 3 },
        ].forEach((b) => {
          const x = cx + b.dx - bW / 2;
          const y = mapY(b.val);
          const bar = el("rect", { x, y, width: bW, height: Math.max(1, pad.t + ih - y), rx: 3.5, fill: b.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>${r.label}</b><br>${b.name}: <b>${b.val.toFixed(2)}×</b><br>EVT: ${r.evt_ms} ms (${r.evt_tflops} TF/s) | KL: ${r.softmax_kl_mean.toFixed(4)}`));
          bar.addEventListener("mouseleave", hideTip);
          const t = el("text", { x: x + bW / 2, y: y - 6, "text-anchor": "middle", "font-size": 11, "font-weight": 650, fill: "var(--chart-text)" }, svg);
          t.textContent = `${b.val.toFixed(2)}×`;
        });
      });
    } else if (tab === "flash") {
      const cases = DATA.mla_full_attention;
      const cats = ["Decode\nbs64, 8k", "Decode\nbs64, 32k", "Prefill\n128t, 16k"];
      const mapY = drawAxes(frame, 0, 1480, 5, "Peak Attention VRAM (MB)", cats, (v) => `${Math.round(v)}`);
      drawLegend(svg, [
        { label: "BF16 Unfused Peak VRAM", color: "var(--c-bf16)" },
        { label: "L2-Tiled FlashMLA EVT Peak VRAM", color: "var(--c-flash)" },
      ], 66, 22);

      const gW = iw / cases.length;
      const bW = 54;
      cases.forEach((c, i) => {
        const cx = pad.l + gW * (i + 0.5);
        const bf = c.modes[0];
        const fl = c.modes[2];
        const ratio = (bf.peak_alloc_mb / fl.peak_alloc_mb).toFixed(1);
        [
          { m: bf, color: "var(--c-bf16)", dx: -bW / 2 - 4, lbl: `${Math.round(bf.peak_alloc_mb)} MB` },
          { m: fl, color: "var(--c-flash)", dx: bW / 2 + 4, lbl: `${fl.peak_alloc_mb.toFixed(0)} MB (${ratio}× less, ${fl.speedup_vs_bf16.toFixed(2)}×)` },
        ].forEach((b, bi) => {
          const x = cx + b.dx - bW / 2;
          const y = mapY(b.m.peak_alloc_mb);
          const bar = el("rect", { x, y, width: bW, height: Math.max(2, pad.t + ih - y), rx: 4, fill: b.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>${c.label}</b><br>${b.m.mode}<br>Peak VRAM: <b>${b.m.peak_alloc_mb.toFixed(1)} MB</b><br>Latency: <b>${b.m.ms.toFixed(3)} ms</b> (${b.m.speedup_vs_bf16.toFixed(2)}×)<br>Out cosine: ${b.m.out_cosine.toFixed(5)}`));
          bar.addEventListener("mouseleave", hideTip);
          const t = el("text", { x: x + bW / 2 + (bi === 1 ? 8 : 0), y: y - 7, "text-anchor": "middle", "font-size": 10.6, "font-weight": 650, fill: b.color }, svg);
          t.textContent = bi === 0 ? `${Math.round(bf.peak_alloc_mb)} MB` : `${fl.peak_alloc_mb.toFixed(0)} MB (${ratio}× less)`;
          if (bi === 1) {
            const t2 = el("text", { x: x + bW / 2 + 8, y: y - 21, "text-anchor": "middle", "font-size": 10.4, "font-weight": 700, fill: "var(--c-hp)" }, svg);
            t2.textContent = `${fl.speedup_vs_bf16.toFixed(2)}× speed`;
          }
        });
      });
    } else {
      const rows = DATA.mla_kl;
      const cats = ["BF16 Q ×\nNVFP4 K", "Naive NVFP4 Q\n× NVFP4 K", "RHT-128 NVFP4 Q\n+ BF16 RoPE ★", "RHT-128 NVFP4 Q\n+ NVFP4 RoPE"];
      const mapY = drawAxes(frame, 0, 0.024, 6, "Mean Softmax KL (↓ better)", cats, (v) => v.toFixed(3));
      drawLegend(svg, [
        { label: "Decode bs64, 32k", color: "var(--c-tensor)" },
        { label: "Prefill 128t, 16k", color: "var(--c-hp)" },
      ], 66, 22);

      const gW = iw / rows.length;
      const bW = 42;
      rows.forEach((r, i) => {
        const cx = pad.l + gW * (i + 0.5);
        [
          { val: r.dec_kl, top1: r.dec_top1, name: "Decode 32k", color: "var(--c-tensor)", dx: -bW / 2 - 2 },
          { val: r.pre_kl, top1: r.pre_top1, name: "Prefill 16k", color: "var(--c-hp)", dx: bW / 2 + 2 },
        ].forEach((b) => {
          const x = cx + b.dx - bW / 2;
          const y = mapY(b.val);
          const bar = el("rect", { x, y, width: bW, height: Math.max(1, pad.t + ih - y), rx: 3.5, fill: b.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>${r.mode}</b> (${b.name})<br>Softmax KL: <b>${b.val.toFixed(5)}</b><br>Top-1 Match: <b>${b.top1}%</b>`));
          bar.addEventListener("mouseleave", hideTip);
        });
        const bestY = mapY(Math.max(r.dec_kl, r.pre_kl)) - 6;
        const lbl = el("text", { x: cx, y: bestY, "text-anchor": "middle", "font-size": 10.6, "font-weight": i === 2 ? 750 : 500, fill: i === 2 ? "var(--c-hp)" : "var(--chart-text)" }, svg);
        lbl.textContent = r.pre_kl.toFixed(4);
      });
    }
    host.appendChild(svg);
  }

  /* Generic Interactive Multi-Line Chart (LMSYS style) */
  function renderLineChart(hostId, cfg) {
    const host = document.getElementById(hostId);
    if (!host) return;
    host.innerHTML = "";
    const frame = createChartFrame(760, 330, { l: 64, r: 22, t: 54, b: 44 });
    const { svg, iw, ih, pad } = frame;
    const { series, xMin, xMax, yMin, yMax, yTicks, yLabel, xLabel, yFmt, annotations = [] } = cfg;

    const mapX = (x) => pad.l + iw * ((x - xMin) / (xMax - xMin));
    const mapY = drawAxes(frame, yMin, yMax, yTicks, yLabel, null, yFmt);

    // X ticks
    const xTicks = 8;
    for (let i = 0; i <= xTicks; i++) {
      const xv = Math.round(xMin + ((xMax - xMin) * i) / xTicks);
      const x = mapX(xv);
      el("line", { x1: x, x2: x, y1: pad.t, y2: pad.t + ih, stroke: "var(--chart-grid)", "stroke-width": 0.8, opacity: 0.7 }, svg);
      const tx = el("text", { x, y: pad.t + ih + 17, "text-anchor": "middle", "font-size": 11, fill: "var(--chart-text)" }, svg);
      tx.textContent = xv;
    }
    const xl = el("text", { x: pad.l + iw / 2, y: pad.t + ih + 36, "text-anchor": "middle", "font-size": 11.6, "font-weight": 550, fill: "var(--chart-text)" }, svg);
    xl.textContent = xLabel;

    drawLegend(svg, series.map((s) => ({ label: s.label, color: s.color, line: true, dash: s.dash })), 64, 20);

    // Draw series
    series.forEach((s) => {
      if (s.raw) {
        const dRaw = s.xs.map((x, i) => `${i === 0 ? "M" : "L"} ${mapX(x).toFixed(1)} ${mapY(s.raw[i]).toFixed(1)}`).join(" ");
        el("path", { d: dRaw, fill: "none", stroke: s.color, "stroke-width": 1.1, opacity: 0.25 }, svg);
      }
      const d = s.xs.map((x, i) => `${i === 0 ? "M" : "L"} ${mapX(x).toFixed(1)} ${mapY(s.ys[i]).toFixed(1)}`).join(" ");
      el("path", {
        d,
        fill: "none",
        stroke: s.color,
        "stroke-width": s.lw || 2.1,
        "stroke-dasharray": s.dash || undefined,
      }, svg);
    });

    // Optional callout annotations
    annotations.forEach((a) => {
      const ax = mapX(a.x);
      const ay = mapY(a.y);
      el("circle", { cx: ax, cy: ay, r: 4.5, fill: a.color, stroke: "var(--bg)", "stroke-width": 1.5 }, svg);
      const tx = mapX(a.tx);
      const ty = mapY(a.ty);
      el("line", { x1: tx, y1: ty, x2: ax, y2: ay, stroke: a.color, "stroke-width": 1.3, "stroke-dasharray": "3 2" }, svg);
      const t = el("text", { x: tx, y: ty - 5, "text-anchor": a.anchor || "middle", "font-size": 11, "font-weight": 700, fill: a.color }, svg);
      t.textContent = a.text;
    });

    // Interactive vertical hover scrub bar
    const vline = el("line", {
      x1: pad.l, x2: pad.l, y1: pad.t, y2: pad.t + ih,
      stroke: "var(--chart-axis)", "stroke-width": 1, "stroke-dasharray": "3 3", opacity: 0,
    }, svg);

    const overlay = el("rect", { x: pad.l, y: pad.t, width: iw, height: ih, fill: "transparent", style: "cursor:crosshair" }, svg);
    overlay.addEventListener("mousemove", (e) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * frame.W;
      const frac = Math.max(0, Math.min(1, (relX - pad.l) / iw));
      const xs0 = series[0].xs;
      const idx = Math.round(frac * (xs0.length - 1));
      const xVal = xs0[idx];
      const cx = mapX(xVal);
      vline.setAttribute("x1", cx);
      vline.setAttribute("x2", cx);
      vline.setAttribute("opacity", "0.85");

      const lines = series.map((s) => {
        const val = s.raw ? s.raw[idx] : s.ys[idx];
        return `<span style="color:${s.color}">●</span> ${s.short || s.label}: <b>${yFmt(val)}</b>`;
      });
      showTip(e, `<b>Step ${xVal}</b><br>${lines.join("<br>")}`);
    });
    overlay.addEventListener("mouseleave", () => {
      vline.setAttribute("opacity", "0");
      hideTip();
    });

    host.appendChild(svg);
  }

  function renderRLCharts() {
    const p3 = DATA.phase3;
    if (!p3) return;
    const n = p3.bf16_train_bf16_infer.rewards.length;
    const steps = Array.from({ length: n }, (_, i) => i + 1);

    const meta = [
      { key: "bf16_train_bf16_infer", label: "bf16_train_bf16_infer", short: "BF16", color: "var(--c-bf16)" },
      { key: "nvfp4_high_precision_aligned", label: "nvfp4_high_precision (aligned)", short: "NVFP4 HP (aligned)", color: "var(--c-hp)" },
      { key: "nvfp4_dequantized_aligned", label: "nvfp4_dequantized (aligned)", short: "NVFP4 Deq (aligned)", color: "var(--c-deq)" },
      { key: "nvfp4_high_precision_wscale_mismatch", label: "nvfp4_hp (weight-scale mismatch)", short: "Weight-scale mismatch", color: "var(--c-mismatch)", dash: "6 4" },
      { key: "nvfp4_high_precision_tensorwise", label: "nvfp4_hp (tensorwise act)", short: "Tensorwise act", color: "var(--c-tensor)", dash: "2.5 3" },
    ];

    renderLineChart("chart-rl-reward", {
      series: meta.map((m) => ({ ...m, xs: steps, raw: p3[m.key].rewards, ys: ema(p3[m.key].rewards, 0.25) })),
      xMin: 1, xMax: 80, yMin: 0.30, yMax: 0.76, yTicks: 5,
      yLabel: "Verifiable GRPO Reward", xLabel: "Rollout Step",
      yFmt: (v) => v.toFixed(3),
    });

    renderLineChart("chart-rl-gradnorm", {
      series: meta.slice(0, 4).map((m) => ({ ...m, xs: steps, ys: p3[m.key].grad_norms, lw: m.key.includes("mismatch") ? 2.0 : 1.5 })),
      xMin: 1, xMax: 80, yMin: 2.4, yMax: 8.2, yTicks: 5,
      yLabel: "Gradient Norm", xLabel: "Train Step",
      yFmt: (v) => v.toFixed(2),
      annotations: [{ x: 68, y: 7.62, tx: 52, ty: 7.45, color: "var(--c-mismatch)", text: "Weight-scale mismatch spike: 7.62 (+65%)" }],
    });

    renderLineChart("chart-rl-kl", {
      series: meta.map((m) => ({ ...m, xs: steps, ys: p3[m.key].kl_mismatches })),
      xMin: 1, xMax: 80, yMin: -0.003, yMax: 0.08, yTicks: 5,
      yLabel: "Rollout-vs-Train KL", xLabel: "Rollout Step",
      yFmt: (v) => Math.max(0, v).toFixed(4),
      annotations: [{ x: 46, y: 0.0, tx: 54, ty: 0.039, color: "var(--c-hp)", text: "Aligned per-token + per-row: KL = 0.000000" }],
    });
  }

  /* Chart 4: RL Train Time & Latency Breakdown */
  function renderRLLatencyChart(tab = "breakdown") {
    const host = document.getElementById("chart-rl-latency");
    const p3 = DATA.phase3;
    if (!host || !p3) return;
    host.innerHTML = "";

    if (tab === "train") {
      const steps = Array.from({ length: 78 }, (_, i) => i + 3);
      const specs = [
        { key: "bf16_train_bf16_infer", label: "bf16 (med 15.1 ms)", short: "BF16", color: "var(--c-bf16)" },
        { key: "nvfp4_high_precision_aligned", label: "nvfp4_hp PTX (med 17.3 ms)", short: "NVFP4 HP (PTX)", color: "var(--c-hp)" },
        { key: "nvfp4_dequantized_aligned", label: "nvfp4_deq PTX (med 17.6 ms)", short: "NVFP4 Deq (PTX)", color: "var(--c-deq)" },
        { key: "nvfp4_high_precision_tensorwise", label: "tensorwise unopt (med 42.3 ms)", short: "Tensorwise", color: "var(--c-tensor)" },
      ];
      renderLineChart("chart-rl-latency", {
        series: specs.map((s) => {
          const slice = p3[s.key].train_ms.slice(2);
          return { ...s, xs: steps, raw: slice, ys: ema(slice, 0.22) };
        }),
        xMin: 3, xMax: 80, yMin: 10, yMax: 54, yTicks: 5,
        yLabel: "Train Step Time (ms)", xLabel: "Rollout Step (steady-state 3–80)",
        yFmt: (v) => `${v.toFixed(1)} ms`,
      });
      return;
    }

    const frame = createChartFrame(760, 345, { l: 64, r: 22, t: 46, b: 54 });
    const { svg, iw, ih, pad } = frame;
    const keys = ["bf16_train_bf16_infer", "nvfp4_high_precision_aligned", "nvfp4_dequantized_aligned", "nvfp4_high_precision_tensorwise"];
    const cats = ["BF16\nBaseline", "NVFP4 High-Prec\n(Aligned PTX)", "NVFP4 Dequant\n(Aligned PTX)", "NVFP4\nTensorwise"];
    const mapY = drawAxes(frame, 0, 86, 5, "Median Step Latency (ms)", cats, (v) => `${Math.round(v)}`);
    drawLegend(svg, [
      { label: "Weight Sync (48 experts)", color: "var(--c-mismatch)" },
      { label: "Rollout Inference", color: "var(--c-deq)" },
      { label: "Policy Train (Fwd+Bwd+AdamW)", color: "var(--c-evt)" },
    ], 66, 22);

    const gW = iw / keys.length;
    const bW = 72;
    keys.forEach((k, i) => {
      const v = p3[k];
      const s = v.median_sync_ms;
      const r = v.median_rollout_ms;
      const t = v.median_train_ms;
      const tot = s + r + t;
      const x = pad.l + gW * (i + 0.5) - bW / 2;

      const segs = [
        { y0: 0, y1: s, name: "Weight Sync", val: s, color: "var(--c-mismatch)" },
        { y0: s, y1: s + r, name: "Rollout", val: r, color: "var(--c-deq)" },
        { y0: s + r, y1: tot, name: "Train", val: t, color: "var(--c-evt)" },
      ];
      segs.forEach((seg) => {
        const yTop = mapY(seg.y1);
        const yBot = mapY(seg.y0);
        const rect = el("rect", { x, y: yTop, width: bW, height: Math.max(0.5, yBot - yTop), fill: seg.color, style: "cursor:pointer" }, svg);
        rect.addEventListener("mousemove", (e) => showTip(e, `<b>${cats[i].replace("\n", " ")}</b><br>${seg.name}: <b>${seg.val.toFixed(2)} ms</b><br>Total step: <b>${tot.toFixed(2)} ms</b>`));
        rect.addEventListener("mouseleave", hideTip);
      });
      const lbl = el("text", { x: x + bW / 2, y: mapY(tot) - 8, "text-anchor": "middle", "font-size": 10.8, "font-weight": 650, fill: "var(--chart-text)" }, svg);
      lbl.textContent = `${tot.toFixed(1)} ms (sync ${s.toFixed(2)})`;
    });
    host.appendChild(svg);
  }

  /* Chart 5: 4x B200 Production Rollout & NVML */
  function render4xB200Chart(tab = "throughput") {
    const host = document.getElementById("chart-4xb200");
    const p2 = DATA.phase2;
    if (!host || !p2) return;
    host.innerHTML = "";
    const frame = createChartFrame(760, 350, { l: 64, r: 54, t: 46, b: 54 });
    const { svg, iw, ih, pad } = frame;

    if (tab === "throughput") {
      const steps = p2.steps;
      const cats = steps.map((s) => `Step ${s.rollout_step}`);
      const mapY = drawAxes(frame, 0, 2300, 5, "Decode Throughput (tok/s)", cats, (v) => `${Math.round(v)}`);
      drawLegend(svg, [
        { label: "Aggregate Decode tok/s (left)", color: "var(--c-evt)" },
        { label: "Rollout Time s (right)", color: "var(--c-bf16)", line: true },
      ], 66, 22);

      const mapY2 = (v) => pad.t + ih * (1 - v / 15.0);
      for (let i = 0; i <= 5; i++) {
        const tv = (15 * i) / 5;
        const tx = el("text", { x: pad.l + iw + 8, y: mapY2(tv) + 4, "font-size": 11, fill: "var(--c-bf16)" }, svg);
        tx.textContent = `${tv.toFixed(0)}s`;
      }

      const gW = iw / steps.length;
      const bW = 42;
      const linePts = [];
      steps.forEach((s, i) => {
        const cx = pad.l + gW * (i + 0.5);
        const y = mapY(s.agg_gen_tok_per_s);
        const bar = el("rect", { x: cx - bW / 2, y, width: bW, height: pad.t + ih - y, rx: 4, fill: "var(--c-evt)", opacity: 0.88, style: "cursor:pointer" }, svg);
        bar.addEventListener("mousemove", (e) => showTip(e, `<b>GRPO Step ${s.rollout_step}</b> (32 completions)<br>Decode: <b>${s.agg_gen_tok_per_s.toFixed(1)} tok/s</b><br>Rollout time: <b>${s.rollout_time_s.toFixed(2)} s</b><br>Reward: <b>${s.reward_mean.toFixed(3)}</b> | Pass@8: <b>100%</b>`));
        bar.addEventListener("mouseleave", hideTip);
        const t = el("text", { x: cx, y: y - 6, "text-anchor": "middle", "font-size": 10.6, "font-weight": 650, fill: "var(--chart-text)" }, svg);
        t.textContent = Math.round(s.agg_gen_tok_per_s);
        linePts.push([cx, mapY2(s.rollout_time_s)]);
      });
      const d = linePts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
      el("path", { d, fill: "none", stroke: "var(--c-bf16)", "stroke-width": 2.4 }, svg);
      linePts.forEach((p, i) => {
        const c = el("circle", { cx: p[0], cy: p[1], r: 4.5, fill: "var(--c-bf16)", stroke: "var(--bg)", "stroke-width": 1.5, style: "cursor:pointer" }, svg);
        c.addEventListener("mousemove", (e) => showTip(e, `<b>Step ${steps[i].rollout_step}</b><br>Rollout Time: <b>${steps[i].rollout_time_s.toFixed(2)} s</b>`));
        c.addEventListener("mouseleave", hideTip);
      });
    } else if (tab === "reward") {
      const steps = p2.steps;
      const xs = steps.map((s) => s.rollout_step);
      renderLineChart("chart-4xb200", {
        series: [
          { label: "Pass@8 (100% all steps)", short: "Pass@8", color: "var(--c-hp)", xs, ys: steps.map((s) => s.pass_at_8), dash: "6 4" },
          { label: "Mean Verifiable Reward (0.884)", short: "Mean Reward", color: "var(--c-deq)", xs, ys: steps.map((s) => s.reward_mean), lw: 2.5 },
          { label: "Pass@1 Exact Match (87.9%)", short: "Pass@1", color: "var(--c-tensor)", xs, ys: steps.map((s) => s.pass_at_1), dash: "2.5 3" },
        ],
        xMin: 1, xMax: 8, yMin: 0.65, yMax: 1.05, yTicks: 4,
        yLabel: "Verifiable Math Reward", xLabel: "4× B200 GRPO Rollout Step",
        yFmt: (v) => v.toFixed(3),
      });
      return;
    } else {
      const gpus = ["gpu_0", "gpu_1", "gpu_2", "gpu_3"];
      const cats = gpus.map((_, i) => `B200 #${i}\n158.7/179 GiB`);
      const mapY = drawAxes(frame, 0, 120, 6, "Hardware Utilization (%)", cats, (v) => `${Math.round(v)}%`);
      drawLegend(svg, [
        { label: "SM Util Avg %", color: "var(--c-evt)" },
        { label: "SM Util Peak %", color: "var(--c-tensor)" },
        { label: "MemCtrl Avg %", color: "var(--c-deq)" },
        { label: "Power Avg W (right)", color: "var(--c-mismatch)", line: true },
      ], 66, 22);

      const mapP = (w) => pad.t + ih * (1 - w / 800);
      for (let i = 0; i <= 4; i++) {
        const wv = i * 200;
        const tx = el("text", { x: pad.l + iw + 8, y: mapP(wv) + 4, "font-size": 11, fill: "var(--c-mismatch)" }, svg);
        tx.textContent = `${wv}W`;
      }

      const gW = iw / 4;
      const bW = 28;
      const pPts = [];
      gpus.forEach((g, i) => {
        const d = p2.per_gpu[g];
        const cx = pad.l + gW * (i + 0.5);
        [
          { val: d.gpu_util_mean_pct, name: "SM Util Avg", color: "var(--c-evt)", dx: -bW - 3 },
          { val: d.gpu_util_max_pct, name: "SM Util Peak", color: "var(--c-tensor)", dx: 0 },
          { val: d.mem_ctrl_util_mean_pct, name: "MemCtrl Avg", color: "var(--c-deq)", dx: bW + 3 },
        ].forEach((b) => {
          const x = cx + b.dx - bW / 2;
          const y = mapY(b.val);
          const bar = el("rect", { x, y, width: bW, height: pad.t + ih - y, rx: 3, fill: b.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>B200 #${i}</b> (${d.sm_clock_mean_mhz} MHz, ${d.temp_max_c}°C)<br>${b.name}: <b>${b.val.toFixed(1)}%</b><br>Power: <b>${d.power_mean_w.toFixed(0)}W</b> avg / ${d.power_max_w.toFixed(0)}W peak<br>HBM: <b>${d.hbm_peak_gib} / ${d.hbm_total_gib} GiB</b>`));
          bar.addEventListener("mouseleave", hideTip);
        });
        pPts.push([cx, mapP(d.power_mean_w)]);
      });
      const pd = pPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
      el("path", { d: pd, fill: "none", stroke: "var(--c-mismatch)", "stroke-width": 2.4 }, svg);
      pPts.forEach((p, i) => {
        const d = p2.per_gpu[gpus[i]];
        const c = el("circle", { cx: p[0], cy: p[1], r: 5, fill: "var(--c-mismatch)", stroke: "var(--bg)", "stroke-width": 1.5, style: "cursor:pointer" }, svg);
        c.addEventListener("mousemove", (e) => showTip(e, `<b>B200 #${i}</b><br>Power Avg: <b>${d.power_mean_w.toFixed(1)} W</b><br>Power Peak: <b>${d.power_max_w.toFixed(1)} W</b>`));
        c.addEventListener("mouseleave", hideTip);
      });
    }
    host.appendChild(svg);
  }

  /* Chart 6: Phase 2B vLLM Max-Opt Saturation Sweep & 1:1 GRPO Comparison */
  function renderVllmMaxOptChart(tab = "sweep") {
    const host = document.getElementById("chart-vllm-maxopt");
    const p2b = DATA.phase2b;
    const p2 = DATA.phase2;
    if (!host || !p2b || !p2) return;
    host.innerHTML = "";
    const frame = createChartFrame(760, 355, { l: 66, r: 54, t: 46, b: 54 });
    const { svg, iw, ih, pad } = frame;

    if (tab === "sweep") {
      const sweep = p2b.concurrency_sweep;
      const cats = sweep.map((s) => `Batch ${s.concurrency}`);
      const mapY = drawAxes(frame, 0, 24000, 6, "Aggregate Throughput (tok/s)", cats, (v) => `${(v / 1000).toFixed(0)}k`);
      drawLegend(svg, [
        { label: "Decode Output tok/s (left)", color: "var(--c-evt)" },
        { label: "Total Prompt+Gen tok/s (left)", color: "var(--c-deq)" },
        { label: "4-GPU Avg SM Util % (right)", color: "var(--c-mismatch)", line: true },
      ], 66, 22);

      const mapSM = (v) => pad.t + ih * (1 - v / 115);
      for (let i = 0; i <= 5; i++) {
        const sv = i * 20;
        const tx = el("text", { x: pad.l + iw + 8, y: mapSM(sv) + 4, "font-size": 11, fill: "var(--c-mismatch)" }, svg);
        tx.textContent = `${sv}%`;
      }

      const gW = iw / sweep.length;
      const bW = 42;
      const smPts = [];
      sweep.forEach((s, i) => {
        const cx = pad.l + gW * (i + 0.5);
        [
          { val: s.output_tok_per_s, name: "Output tok/s", color: "var(--c-evt)", dx: -bW / 2 - 3 },
          { val: s.total_tok_per_s, name: "Total tok/s", color: "var(--c-deq)", dx: bW / 2 + 3 },
        ].forEach((b) => {
          const x = cx + b.dx - bW / 2;
          const y = mapY(b.val);
          const bar = el("rect", { x, y, width: bW, height: Math.max(2, pad.t + ih - y), rx: 3.5, fill: b.color, style: "cursor:pointer" }, svg);
          const note = (s.concurrency === 64 || s.concurrency === 128) ? "<br><i>Note: live Triton JIT compile stall</i>" : "";
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>Batch ${s.concurrency}</b> (${s.elapsed_s}s)<br>${b.name}: <b>${b.val.toLocaleString()} tok/s</b><br>Per-req: <b>${s.per_req_tok_per_s} tok/s</b><br>4-GPU SM: <b>${s.sm_util_avg_pct}%</b> | MemCtrl: ${s.mem_ctrl_avg_pct}%<br>Power: <b>${s.power_avg_w}W</b> avg / ${s.power_max_w}W peak${note}`));
          bar.addEventListener("mouseleave", hideTip);
          const t = el("text", { x: x + bW / 2, y: y - 6, "text-anchor": "middle", "font-size": 10.4, "font-weight": 650, fill: "var(--chart-text)" }, svg);
          t.textContent = Math.round(b.val).toLocaleString();
        });
        smPts.push([cx, mapSM(s.sm_util_avg_pct)]);
      });
      const pd = smPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
      el("path", { d: pd, fill: "none", stroke: "var(--c-mismatch)", "stroke-width": 2.4 }, svg);
      smPts.forEach((p, i) => {
        const s = sweep[i];
        const c = el("circle", { cx: p[0], cy: p[1], r: 5, fill: "var(--c-mismatch)", stroke: "var(--bg)", "stroke-width": 1.5, style: "cursor:pointer" }, svg);
        c.addEventListener("mousemove", (e) => showTip(e, `<b>Batch ${s.concurrency}</b><br>4-GPU Avg SM Util: <b>${s.sm_util_avg_pct}%</b> (peak ${s.sm_util_max_pct}%)`));
        c.addEventListener("mouseleave", hideTip);
      });
    } else {
      const g2b = p2b.grpo_suite;
      const fp8Fast = Math.min(...p2.steps.map((s) => s.rollout_time_s));
      const nv4Fast = Math.min(...g2b.steps.map((s) => s.rollout_time_s));
      const cats = ["Mean Reward\n(×100)", "Pass@1\n(%)", "Pass@8\n(All 8)", "Fastest Step\n(relative speed)"];
      const mapY = drawAxes(frame, 0, 115, 5, "Score (%) / Relative Speed", cats, (v) => `${Math.round(v)}`);
      drawLegend(svg, [
        { label: "Phase 2: FLASHINFER_MLA (fp8 KV)", color: "var(--c-tensor)" },
        { label: "Phase 2B: FLASHMLA (nvfp4_ds_mla KV)", color: "var(--c-hp)" },
      ], 66, 22);

      const fp8Vals = [p2.overall_reward_mean * 100, p2.overall_pass_at_1 * 100, 100, (100 / fp8Fast)];
      const nv4Vals = [g2b.overall_reward_mean * 100, g2b.overall_pass_at_1 * 100, g2b.overall_pass_at_8 * 100, (100 / nv4Fast)];
      const fp8Txt = [p2.overall_reward_mean.toFixed(3), `${(p2.overall_pass_at_1 * 100).toFixed(1)}%`, "100%", `${fp8Fast.toFixed(2)}s`];
      const nv4Txt = [g2b.overall_reward_mean.toFixed(3), `${(g2b.overall_pass_at_1 * 100).toFixed(1)}%`, "100%", `${nv4Fast.toFixed(2)}s`];

      const gW = iw / cats.length;
      const bW = 46;
      cats.forEach((_, i) => {
        const cx = pad.l + gW * (i + 0.5);
        [
          { val: fp8Vals[i], txt: fp8Txt[i], name: "Phase 2 (fp8 KV)", color: "var(--c-tensor)", dx: -bW / 2 - 3 },
          { val: nv4Vals[i], txt: nv4Txt[i], name: "Phase 2B (nvfp4_ds_mla KV)", color: "var(--c-hp)", dx: bW / 2 + 3 },
        ].forEach((b) => {
          const x = cx + b.dx - bW / 2;
          const y = mapY(b.val);
          const bar = el("rect", { x, y, width: bW, height: Math.max(2, pad.t + ih - y), rx: 3.5, fill: b.color, style: "cursor:pointer" }, svg);
          bar.addEventListener("mousemove", (e) => showTip(e, `<b>${b.name}</b><br>${cats[i].replace("\n", " ")}: <b>${b.txt}</b>`));
          bar.addEventListener("mouseleave", hideTip);
          const t = el("text", { x: x + bW / 2, y: y - 6, "text-anchor": "middle", "font-size": 11, "font-weight": 650, fill: b.color }, svg);
          t.textContent = b.txt;
        });
      });
    }
    host.appendChild(svg);
  }

  /* ---------- Wire Tabs ---------- */
  function bindTabs(groupId, callback) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        group.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        callback(btn.dataset.tab);
      });
    });
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initScrollSpy();
    initCopyButtons();

    renderArchitectureDiagram();
    renderFlashMLADiagram();
    renderRecipeDiagram("hp");
    bindTabs("tabs-recipes", renderRecipeDiagram);

    renderLinearChart("speed");
    bindTabs("tabs-linear", renderLinearChart);

    renderMLAChart("evt");
    bindTabs("tabs-mla", renderMLAChart);

    renderRLCharts();

    renderRLLatencyChart("breakdown");
    bindTabs("tabs-rl-latency", renderRLLatencyChart);

    render4xB200Chart("throughput");
    bindTabs("tabs-4xb200", render4xB200Chart);

    renderVllmMaxOptChart("sweep");
    bindTabs("tabs-vllm-maxopt", renderVllmMaxOptChart);
  });
})();
