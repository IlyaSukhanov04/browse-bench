import { tint } from './tint';

export type Mood = 'shock' | 'grin' | 'focus';
export type Hair = 'short' | 'long' | 'bun' | 'curly' | 'cap' | 'beanie' | 'bald';

export interface Person {
  skin: string;
  hair: Hair;
  hairColor: string;
  shirt: string;
  mood: Mood;
  glasses?: boolean;
  beard?: boolean;
}

type Ctx = CanvasRenderingContext2D;

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function facePath(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(-17, -64);
  ctx.bezierCurveTo(-18, -86, 18, -86, 17, -64);
  ctx.bezierCurveTo(17, -50, 10, -38, 0, -38);
  ctx.bezierCurveTo(-10, -38, -17, -50, -17, -64);
  ctx.closePath();
}

function hairBack(ctx: Ctx, p: Person) {
  ctx.fillStyle = tint(p.hairColor, -0.2);
  if (p.hair === 'long') {
    ctx.beginPath();
    ctx.moveTo(-20, -66);
    ctx.bezierCurveTo(-24, -94, 24, -94, 20, -66);
    ctx.bezierCurveTo(22, -48, 27, -34, 23, -22);
    ctx.lineTo(-23, -22);
    ctx.bezierCurveTo(-27, -34, -22, -48, -20, -66);
    ctx.fill();
  } else if (p.hair === 'bun') {
    ellipse(ctx, 0, -91, 8.5, 8, tint(p.hairColor, -0.1));
  } else if (p.hair === 'curly') {
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (1.08 - (i / 12) * 1.16);
      ellipse(ctx, Math.cos(a) * 18, -67 - Math.sin(a) * 15, 7, 7, tint(p.hairColor, i % 2 ? -0.12 : -0.2));
    }
  }
}

function hairFront(ctx: Ctx, p: Person) {
  const c = p.hairColor;
  if (p.hair === 'bald') {
    ellipse(ctx, -6, -77, 5, 2.4, 'rgba(255,255,255,0.35)', -0.4);
    return;
  }
  if (p.hair === 'cap' || p.hair === 'beanie') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-18.6, -67);
    ctx.bezierCurveTo(-21, -93, 21, -93, 18.6, -67);
    ctx.quadraticCurveTo(0, -73, -18.6, -67);
    ctx.fill();
    ctx.fillStyle = tint(c, -0.28);
    ctx.beginPath();
    if (p.hair === 'cap') {
      ctx.moveTo(-18, -68);
      ctx.quadraticCurveTo(-3, -77, 17, -69);
      ctx.quadraticCurveTo(30, -66, 30, -62);
      ctx.quadraticCurveTo(10, -67.5, -18, -68);
    } else {
      ctx.moveTo(-19.2, -66);
      ctx.quadraticCurveTo(0, -73, 19.2, -66);
      ctx.lineTo(18.8, -72.5);
      ctx.quadraticCurveTo(0, -79.5, -18.8, -72.5);
    }
    ctx.fill();
    return;
  }
  const gradient = ctx.createLinearGradient(-18, -90, 16, -62);
  gradient.addColorStop(0, tint(c, 0.22));
  gradient.addColorStop(1, c);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-18.4, -60);
  ctx.bezierCurveTo(-23, -94, 23, -95, 18.4, -60);
  if (p.hair === 'long') {
    ctx.bezierCurveTo(17, -72, 6, -78, -2, -79);
    ctx.bezierCurveTo(-10, -77, -17, -70, -18.4, -60);
  } else if (p.hair === 'bun') {
    ctx.bezierCurveTo(15, -76, -15, -76, -18.4, -60);
  } else {
    ctx.bezierCurveTo(17, -70, 14, -74, 9, -74.5);
    ctx.bezierCurveTo(0, -72, -10, -73, -15, -76);
    ctx.bezierCurveTo(-17, -70, -17, -66, -18.4, -60);
  }
  ctx.fill();
}

/** Hats use `hairColor` for the hat, so brows and beards need their own colour. */
function facialHair(p: Person): string {
  return p.hair === 'cap' || p.hair === 'beanie' ? '#3a2a20' : p.hairColor;
}

function face(ctx: Ctx, p: Person) {
  const lift = p.mood === 'shock' ? 3 : p.mood === 'focus' ? -1.4 : 0.8;
  const eyeR = p.mood === 'shock' ? 4.4 : p.mood === 'focus' ? 2.7 : 3.4;
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 7, -62, 4.1, eyeR, '#ffffff');
    ellipse(ctx, side * 7 + 0.7, -62, 2.2, Math.min(2.4, eyeR), '#2a1c14');
    ellipse(ctx, side * 7 + 1.5, -63, 0.7, 0.7, '#ffffff');
    ctx.strokeStyle = tint(facialHair(p), -0.35);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const inner = p.mood === 'focus' ? -66.4 : -68 - lift * 0.8;
    const outer = p.mood === 'focus' ? -69.4 : -67 - lift;
    ctx.moveTo(side * 3, inner);
    ctx.quadraticCurveTo(side * 7, Math.min(inner, outer) - 1.8, side * 11.4, outer);
    ctx.stroke();
  }
  ctx.strokeStyle = tint(p.skin, -0.32);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(1, -60);
  ctx.quadraticCurveTo(4, -54, 0, -53.6);
  ctx.stroke();

  if (p.beard) {
    ctx.save();
    facePath(ctx);
    ctx.clip();
    ctx.fillStyle = tint(facialHair(p), -0.1);
    ctx.beginPath();
    ctx.moveTo(-19, -58);
    ctx.quadraticCurveTo(-11, -51, 0, -52);
    ctx.quadraticCurveTo(11, -51, 19, -58);
    ctx.lineTo(19, -34);
    ctx.lineTo(-19, -34);
    ctx.fill();
    ctx.restore();
  }

  if (p.mood === 'shock') {
    ellipse(ctx, 0, -46, 4.8, 5.8, '#4a1512');
    ellipse(ctx, 0, -42.6, 3.2, 2, '#d1545a');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -51, 6, 1.7);
  } else if (p.mood === 'grin') {
    ctx.fillStyle = '#4a1512';
    ctx.beginPath();
    ctx.moveTo(-7.6, -50);
    ctx.quadraticCurveTo(0, -48.4, 7.6, -50);
    ctx.quadraticCurveTo(5.4, -41.8, 0, -41.8);
    ctx.quadraticCurveTo(-5.4, -41.8, -7.6, -50);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-6.6, -49.7);
    ctx.quadraticCurveTo(0, -48.3, 6.6, -49.7);
    ctx.quadraticCurveTo(0, -44.8, -6.6, -49.7);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#7a3a32';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5, -47);
    ctx.quadraticCurveTo(1, -48.6, 5.4, -46.4);
    ctx.stroke();
  }

  if (p.glasses) {
    ctx.strokeStyle = '#17181a';
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(side * 7 - 5.9, -67, 11.8, 9.8, 3.4);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-1.2, -63);
    ctx.lineTo(1.2, -63);
    ctx.stroke();
  }
}

/** Draw a bust with its bottom edge at y = 0 and the crown near y = -90. */
export function drawPerson(ctx: Ctx, p: Person): void {
  hairBack(ctx, p);

  // Neck, then shoulders with a light side and a dark side.
  ctx.fillStyle = tint(p.skin, -0.22);
  ctx.beginPath();
  ctx.moveTo(-8, -48);
  ctx.lineTo(8, -48);
  ctx.lineTo(10, -24);
  ctx.lineTo(-10, -24);
  ctx.fill();
  const cloth = ctx.createLinearGradient(-38, 0, 38, 0);
  cloth.addColorStop(0, tint(p.shirt, 0.18));
  cloth.addColorStop(0.55, p.shirt);
  cloth.addColorStop(1, tint(p.shirt, -0.4));
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-41, 1);
  ctx.bezierCurveTo(-41, -20, -32, -25, -11, -31);
  ctx.quadraticCurveTo(0, -20, 11, -31);
  ctx.bezierCurveTo(32, -25, 41, -20, 41, 1);
  ctx.fill();

  ellipse(ctx, -17.4, -60, 3.2, 5, tint(p.skin, -0.05));
  ellipse(ctx, 17.4, -60, 3.2, 5, tint(p.skin, -0.25));
  const skin = ctx.createLinearGradient(-17, -70, 17, -52);
  skin.addColorStop(0, tint(p.skin, 0.16));
  skin.addColorStop(0.55, p.skin);
  skin.addColorStop(1, tint(p.skin, -0.24));
  ctx.fillStyle = skin;
  facePath(ctx);
  ctx.fill();

  face(ctx, p);
  hairFront(ctx, p);
}
