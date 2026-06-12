import { tint } from './tint';

type Ctx = CanvasRenderingContext2D;

function gradient(ctx: Ctx, y0: number, y1: number, from: string, to: string) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
}

function round(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function disc(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx: Ctx, points: number[], fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function line(ctx: Ctx, points: number[], stroke: string, width: number) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.stroke();
}

/** Every prop is centred on the origin and fits a box of about 60 by 60 units. */
export const PROPS = {
  phone(ctx, accent) {
    ctx.rotate(0.16);
    round(ctx, -17, -31, 34, 62, 6, '#0c0d10');
    round(ctx, -15.4, -29.4, 30.8, 58.8, 4.6, gradient(ctx, -29, 29, tint(accent, 0.45), tint(accent, -0.35)));
    round(ctx, -5, -27, 10, 2.8, 1.4, '#0c0d10');
    for (let i = 0; i < 6; i++) {
      round(ctx, -11 + (i % 3) * 8, -14 + Math.floor(i / 3) * 9, 6, 6, 1.6, 'rgba(255,255,255,0.85)');
    }
  },
  laptop(ctx, accent) {
    round(ctx, -30, -24, 60, 39, 3, '#1a1c20');
    round(ctx, -27.6, -21.6, 55.2, 34, 1.5, gradient(ctx, -22, 12, tint(accent, 0.25), tint(accent, -0.55)));
    for (let i = 0; i < 6; i++) {
      round(ctx, -23, -17 + i * 4.6, [22, 34, 15, 28, 38, 19][i], 2, 1, i % 2 ? '#ffffff' : 'rgba(255,255,255,0.6)');
    }
    poly(ctx, [-34, 15, 34, 15, 39, 23, -39, 23], '#aeb4bb');
    poly(ctx, [-39, 23, 39, 23, 37, 25.4, -37, 25.4], '#6c727a');
  },
  chip(ctx, accent) {
    for (let i = -3; i <= 3; i++) {
      round(ctx, i * 6 - 1.2, -29, 2.4, 58, 1, '#d9b45a');
      round(ctx, -29, i * 6 - 1.2, 58, 2.4, 1, '#d9b45a');
    }
    round(ctx, -24, -24, 48, 48, 4, gradient(ctx, -24, 24, '#3b4048', '#14161a'));
    round(ctx, -14, -14, 28, 28, 2.4, gradient(ctx, -14, 14, tint(accent, 0.35), tint(accent, -0.3)));
  },
  controller(ctx, accent) {
    ctx.fillStyle = gradient(ctx, -18, 24, '#ffffff', '#b9c0ca');
    ctx.beginPath();
    ctx.moveTo(-20, -17);
    ctx.bezierCurveTo(-33, -16, -38, 22, -30, 25);
    ctx.bezierCurveTo(-22, 27, -18, 11, -11, 10);
    ctx.lineTo(11, 10);
    ctx.bezierCurveTo(18, 11, 22, 27, 30, 25);
    ctx.bezierCurveTo(38, 22, 33, -16, 20, -17);
    ctx.fill();
    round(ctx, -24, -8, 13, 4.4, 1, '#22252b');
    round(ctx, -19.7, -12.3, 4.4, 13, 1, '#22252b');
    disc(ctx, 18, -11, 2.8, 2.8, accent);
    disc(ctx, 18, 0, 2.8, 2.8, tint(accent, -0.3));
    disc(ctx, 12.6, -5.5, 2.8, 2.8, '#22252b');
    disc(ctx, 23.4, -5.5, 2.8, 2.8, '#22252b');
    disc(ctx, -8, 4, 4.4, 4.4, '#22252b');
    disc(ctx, 8, 4, 4.4, 4.4, '#22252b');
  },
  trophy(ctx, accent) {
    ctx.strokeStyle = '#d99a12';
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 17, -14, 9, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = gradient(ctx, -28, 10, '#fff0a0', '#e39a10');
    ctx.beginPath();
    ctx.moveTo(-18, -28);
    ctx.lineTo(18, -28);
    ctx.bezierCurveTo(18, -4, 10, 6, 0, 8);
    ctx.bezierCurveTo(-10, 6, -18, -4, -18, -28);
    ctx.fill();
    round(ctx, -3.4, 6, 6.8, 12, 1, '#c8840c');
    round(ctx, -14, 17, 28, 11, 2, tint(accent, -0.35));
  },
  burger(ctx) {
    ctx.fillStyle = gradient(ctx, -28, -4, '#f7b65a', '#c9731f');
    ctx.beginPath();
    ctx.moveTo(-30, -6);
    ctx.bezierCurveTo(-30, -36, 30, -36, 30, -6);
    ctx.fill();
    for (const [x, y] of [[-14, -18], [-4, -23], [8, -21], [17, -14], [-20, -11], [2, -14]]) disc(ctx, x, y, 1.9, 1.2, '#fff2d2');
    ctx.fillStyle = '#5fae35';
    ctx.beginPath();
    ctx.moveTo(-33, -6);
    for (let i = 0; i <= 11; i++) ctx.quadraticCurveTo(-30 + i * 6 - 3, i % 2 ? 4 : -2, -30 + i * 6, -1);
    ctx.lineTo(33, -6);
    ctx.fill();
    round(ctx, -30, 0, 60, 4, 2, '#d8392c');
    poly(ctx, [-31, 4, 31, 4, 20, 13, 12, 5, -4, 15, -14, 5], '#ffc82e');
    round(ctx, -31, 5, 62, 9, 4, '#5b2d17');
    poly(ctx, [-29, 5, 24, 5, 14, 11, 6, 6, -8, 13, -16, 6], '#ffc82e');
    round(ctx, -30, 15, 60, 11, 5.4, gradient(ctx, 15, 26, '#eda447', '#b9661b'));
  },
  skillet(ctx) {
    ctx.rotate(-0.3);
    round(ctx, 22, -4, 26, 8, 4, '#33261f');
    disc(ctx, -4, 0, 29, 27, '#17181b');
    disc(ctx, -4, 0, 25, 23, '#2f3237');
    disc(ctx, -11, 2, 13, 11, '#ffffff');
    disc(ctx, 7, -7, 12, 10, '#fbfaf4');
    disc(ctx, -11, 1, 5.6, 5, '#ffad14');
    disc(ctx, 8, -7, 5.2, 4.6, '#ffad14');
    disc(ctx, 6, 12, 4.6, 4, '#d9382b');
    disc(ctx, -4, -16, 4.4, 3.6, '#d9382b');
  },
  noodles(ctx, accent) {
    disc(ctx, 0, -6, 31, 12, tint(accent, -0.35));
    disc(ctx, 0, -7, 28, 10, '#e58a2a');
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = i % 2 ? '#ffe08a' : '#f7c75a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-12 + i * 3, -8 + (i % 3), 10, 4.6, i * 0.3, 0, Math.PI * 1.6);
      ctx.stroke();
    }
    disc(ctx, 13, -10, 7, 5, '#ffffff');
    disc(ctx, 13, -10, 3.4, 2.6, '#ff9d1c');
    ctx.fillStyle = gradient(ctx, -6, 26, accent, tint(accent, -0.5));
    ctx.beginPath();
    ctx.moveTo(-31, -5);
    ctx.bezierCurveTo(-29, 18, -16, 26, 0, 26);
    ctx.bezierCurveTo(16, 26, 29, 18, 31, -5);
    ctx.bezierCurveTo(20, 8, -20, 8, -31, -5);
    ctx.fill();
    line(ctx, [-26, -34, 0, -8], '#7b4a24', 2.2);
    line(ctx, [-19, -36, 5, -9], '#7b4a24', 2.2);
  },
  dumbbell(ctx, accent) {
    ctx.rotate(-0.42);
    round(ctx, -20, -3, 40, 6, 2, '#c9ced6');
    for (const side of [-1, 1]) {
      round(ctx, side * 21 - 5, -20, 10, 40, 3, gradient(ctx, -20, 20, '#4a4f58', '#16181c'));
      round(ctx, side * 29.5 - 3.5, -14, 7, 28, 2.4, gradient(ctx, -14, 14, tint(accent, 0.2), tint(accent, -0.35)));
    }
  },
  clock(ctx, accent) {
    disc(ctx, 0, 0, 29, 29, tint(accent, -0.35));
    disc(ctx, 0, 0, 25, 25, '#ffffff');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, [Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * 22.4, Math.sin(a) * 22.4], '#22252b', 1.8);
    }
    line(ctx, [0, 0, -8, -9], '#17181a', 3.4);
    line(ctx, [0, 0, 10, -14], '#17181a', 2.4);
    disc(ctx, 0, 0, 2.6, 2.6, accent);
  },
  chart(ctx, accent) {
    [14, 22, 18, 31, 42].forEach((h, i) =>
      round(ctx, -30 + i * 12.4, 27 - h, 9, h, 1, gradient(ctx, 27 - h, 27, tint(accent, 0.35), tint(accent, -0.3))),
    );
    line(ctx, [-28, 6, -13, -6, -2, 0, 20, -24], '#ffffff', 5);
    poly(ctx, [28, -33, 25, -14, 9, -28], '#ffffff');
  },
  crash(ctx, accent) {
    line(ctx, [-30, -22, -14, -10, -4, -17, 10, 4, 17, -1, 27, 20], '#ffffff', 9);
    line(ctx, [-30, -22, -14, -10, -4, -17, 10, 4, 17, -1, 27, 20], accent, 5.4);
    poly(ctx, [33, 30, 14, 22, 32, 11], accent);
  },
  coins(ctx) {
    const stack = (x: number, n: number) => {
      for (let i = 0; i < n; i++) {
        disc(ctx, x, 25 - i * 6, 12.4, 4.6, '#a86a06');
        disc(ctx, x, 22.6 - i * 6, 12.4, 4.6, i === n - 1 ? '#ffe27a' : '#f0b420');
      }
    };
    stack(-18, 4);
    stack(17, 6);
    stack(0, 9);
  },
  tent(ctx, accent) {
    poly(ctx, [-34, 24, 0, -26, 34, 24], gradient(ctx, -26, 24, tint(accent, 0.3), tint(accent, -0.25)));
    poly(ctx, [0, -26, 34, 24, 13, 24], tint(accent, -0.4));
    poly(ctx, [-13, 24, 0, -8, 13, 24], '#ffd98a');
    poly(ctx, [-13, 24, 0, -8, -3, 24], '#7a4c1c');
  },
  camera(ctx, accent) {
    round(ctx, -12, -24, 24, 12, 3, '#26292f');
    round(ctx, -31, -16, 62, 39, 5, gradient(ctx, -16, 23, '#3e434b', '#15171a'));
    round(ctx, -31, -8, 62, 5, 0, accent);
    disc(ctx, 0, 4, 17, 17, '#0c0d0f');
    disc(ctx, 0, 4, 12, 12, gradient(ctx, -8, 16, '#6aa6d8', '#122338'));
    disc(ctx, -4, 0, 3.4, 3, 'rgba(255,255,255,0.8)');
    round(ctx, 20, -13, 7, 4, 1, '#ffd21f');
  },
  pin(ctx, accent) {
    disc(ctx, 0, 27, 15, 4, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = gradient(ctx, -32, 26, tint(accent, 0.25), tint(accent, -0.25));
    ctx.beginPath();
    ctx.moveTo(0, 27);
    ctx.bezierCurveTo(-8, 8, -21, 2, -21, -12);
    ctx.bezierCurveTo(-21, -40, 21, -40, 21, -12);
    ctx.bezierCurveTo(21, 2, 8, 8, 0, 27);
    ctx.fill();
    disc(ctx, 0, -12, 8.6, 8.6, '#ffffff');
  },
  plane(ctx, accent) {
    ctx.rotate(-0.35);
    poly(ctx, [-4, 2, -18, 26, -9, 26, 14, 2], '#aab3bf');
    poly(ctx, [-4, -4, -14, -24, -6, -24, 14, -4], '#cfd6de');
    poly(ctx, [-26, -4, -36, -20, -28, -20, -16, -4], accent);
    ctx.fillStyle = gradient(ctx, -8, 8, '#ffffff', '#b8c1cc');
    ctx.beginPath();
    ctx.moveTo(-34, -4);
    ctx.lineTo(22, -8);
    ctx.quadraticCurveTo(37, -5, 37, 0);
    ctx.quadraticCurveTo(34, 7, 18, 7);
    ctx.lineTo(-26, 5);
    ctx.fill();
    for (let i = 0; i < 6; i++) disc(ctx, -14 + i * 6, -2, 1.5, 1.5, '#2c4a68');
  },
} satisfies Record<string, (ctx: Ctx, accent: string) => void>;

export type PropId = keyof typeof PROPS;
