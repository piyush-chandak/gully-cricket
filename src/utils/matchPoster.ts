import { APP_NAME, APP_TAGLINE } from '../constants/appConstants';
import { MatchState } from '../types/cricket';
import { formatInningsOvers } from './cricketEngine';
import { getPlayerOfMatch } from './playerOfMatch';

function drawBrutalBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  radius = 18
) {
  // Hard offset shadow
  ctx.fillStyle = '#121212';
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, w, h, radius);
  ctx.fill();

  // Main box
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#121212';
  ctx.stroke();
}

export async function generateAndSharePoster(match: MatchState): Promise<'shared' | 'downloaded'> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Background + subtle dot grid
  ctx.fillStyle = '#f5e8d0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(18, 18, 18, 0.12)';
  for (let gx = 24; gx < canvas.width; gx += 32) {
    for (let gy = 24; gy < canvas.height; gy += 32) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Header Banner
  drawBrutalBox(ctx, 56, 56, 968, 150, '#c8f169');
  ctx.fillStyle = '#121212';
  ctx.font = '900 54px Arial, sans-serif';
  ctx.fillText(APP_NAME, 96, 128);
  ctx.font = '800 24px Arial, sans-serif';
  ctx.fillText(`${APP_TAGLINE.toUpperCase()} · MATCH POSTER`, 96, 174);

  // Match Title
  drawBrutalBox(ctx, 56, 236, 968, 100, '#fffdf7');
  ctx.fillStyle = '#121212';
  ctx.font = '900 36px Arial, sans-serif';
  ctx.fillText(`${match.config.teamA}  vs  ${match.config.teamB}`, 96, 298);

  // Innings Cards
  let curY = 368;
  match.innings.forEach((inn, idx) => {
    const bg = idx === 0 ? '#9bd7ff' : '#ff8fab';
    drawBrutalBox(ctx, 56, curY, 968, 220, bg);
    ctx.fillStyle = '#121212';
    ctx.font = '800 24px Arial, sans-serif';
    ctx.fillText(`INNINGS ${idx + 1} · ${inn.battingTeam.toUpperCase()}`, 96, curY + 54);

    ctx.font = '900 72px monospace';
    ctx.fillText(`${inn.runs}/${inn.wickets}`, 96, curY + 142);

    ctx.font = '800 30px monospace';
    ctx.fillText(`(${formatInningsOvers(inn)} ov)`, 380, curY + 138);

    const topBat = Object.entries(inn.batters)
      .filter(([, b]) => b.balls > 0 || b.runs > 0)
      .sort((a, b) => b[1].runs - a[1].runs)[0];
    if (topBat) {
      ctx.font = '700 24px Arial, sans-serif';
      ctx.fillText(`Top: ${topBat[0]} ${topBat[1].runs}(${topBat[1].balls})`, 96, curY + 190);
    }

    curY += 248;
  });

  // Result Banner
  if (match.resultText) {
    drawBrutalBox(ctx, 56, curY, 968, 124, '#ffd166');
    ctx.fillStyle = '#121212';
    ctx.font = '900 38px Arial, sans-serif';
    ctx.fillText(match.resultText, 96, curY + 76);
    curY += 154;
  }

  // Player of the Match
  const potm = getPlayerOfMatch(match);
  if (potm) {
    drawBrutalBox(ctx, 56, curY, 968, 140, '#a8f5c8');
    ctx.fillStyle = '#121212';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('PLAYER OF THE MATCH', 96, curY + 48);
    ctx.font = '900 38px Arial, sans-serif';
    ctx.fillText(`${potm.name}  —  ${potm.summary}`, 96, curY + 104);
  }

  // Footer
  ctx.fillStyle = '#121212';
  ctx.font = '800 24px Arial, sans-serif';
  ctx.fillText('piyush-chandak.github.io/gully-cricket', 56, 1295);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not render poster');

  const file = new File([blob], 'gully-cricket-result.png', { type: 'image/png' });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `${match.config.teamA} vs ${match.config.teamB}`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Fallback to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'gully-cricket-result.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
