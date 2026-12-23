(() => {
  'use strict';

  class LocalChart {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.config = config;
      this.resize = () => this.draw();
      this.canvas.addEventListener('resize', this.resize);
      this.observer = typeof ResizeObserver === 'function'
        ? new ResizeObserver(this.resize)
        : null;
      if (this.observer) this.observer.observe(canvas);
      this.draw();
    }

    destroy() {
      if (this.observer) this.observer.disconnect();
      this.canvas.removeEventListener('resize', this.resize);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    draw() {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = window.devicePixelRatio || 1;
      this.canvas.width = Math.max(1, Math.round(rect.width * ratio));
      this.canvas.height = Math.max(1, Math.round(rect.height * ratio));
      this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.ctx.clearRect(0, 0, rect.width, rect.height);

      if (this.config.type === 'doughnut') this.drawDoughnut(rect);
      else if (this.config.type === 'bar') this.drawBar(rect);
      else this.drawLine(rect);
    }

    setupScale(width, height) {
      return { left: 48, right: width - 12, top: 18, bottom: height - 38 };
    }

    drawGrid(rect, labels, values) {
      const ctx = this.ctx;
      const scale = this.setupScale(rect.width, rect.height);
      ctx.font = '10px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(130,160,195,.12)';
      ctx.fillStyle = '#8298b5';
      ctx.lineWidth = 1;

      const max = Math.max(...values, 1);
      const min = 0;
      for (let i = 0; i <= 4; i++) {
        const y = scale.bottom - ((scale.bottom - scale.top) * i / 4);
        ctx.beginPath();
        ctx.moveTo(scale.left, y);
        ctx.lineTo(scale.right, y);
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(String(Math.round(min + (max - min) * i / 4)), scale.left - 8, y);
      }

      const count = labels.length;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      labels.forEach((label, i) => {
        const x = scale.left + ((scale.right - scale.left) * i / Math.max(1, count - 1));
        ctx.fillText(label, x, scale.bottom + 8);
      });
      return { scale, max };
    }

    drawLine(rect) {
      const data = this.config.data;
      const labels = data.labels;
      const values = data.datasets.flatMap(dataset => dataset.data);
      const { scale, max } = this.drawGrid(rect, labels, values);
      const ctx = this.ctx;

      data.datasets.forEach(dataset => {
        ctx.beginPath();
        ctx.strokeStyle = dataset.borderColor || dataset.backgroundColor;
        ctx.fillStyle = dataset.backgroundColor || 'transparent';
        ctx.lineWidth = dataset.borderWidth || 2;
        dataset.data.forEach((value, i) => {
          const x = scale.left + ((scale.right - scale.left) * i / Math.max(1, labels.length - 1));
          const y = scale.bottom - ((scale.bottom - scale.top) * value / max);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    drawBar(rect) {
      const data = this.config.data;
      const labels = data.labels;
      const values = data.datasets.flatMap(dataset => dataset.data);
      const { scale, max } = this.drawGrid(rect, labels, values);
      const ctx = this.ctx;
      const groupWidth = (scale.right - scale.left) / labels.length;
      const barWidth = Math.min(42, (groupWidth * 0.72) / data.datasets.length);

      data.datasets.forEach((dataset, datasetIndex) => {
        ctx.fillStyle = dataset.backgroundColor || '#55a6ff';
        dataset.data.forEach((value, i) => {
          const center = scale.left + groupWidth * (i + 0.5);
          const width = barWidth;
          const x = center - (data.datasets.length * width) / 2 + datasetIndex * width;
          const height = (scale.bottom - scale.top) * value / max;
          ctx.fillRect(x, scale.bottom - height, width - 3, height);
        });
      });
    }

    drawDoughnut(rect) {
      const ctx = this.ctx;
      const data = this.config.data.datasets[0].data;
      const colors = this.config.data.datasets[0].backgroundColor || [];
      const total = data.reduce((sum, value) => sum + value, 0);
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const radius = Math.min(rect.width, rect.height) * 0.36;
      let angle = -Math.PI / 2;

      data.forEach((value, i) => {
        const next = angle + (value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, angle, next);
        ctx.closePath();
        ctx.fillStyle = colors[i] || '#55a6ff';
        ctx.fill();
        angle = next;
      });

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = '#101d30';
      ctx.fill();
    }
  }

  LocalChart.defaults = { font: { family: 'sans-serif' }, color: '#a9bad0' };
  window.Chart = LocalChart;
})();
