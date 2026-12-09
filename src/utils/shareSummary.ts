import { APP_NAME, APP_TAGLINE } from '../constants/appConstants';
import { MatchState } from '../types/cricket';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  formatInningsOvers,
  formatOvers,
  totalExtras,
} from './cricketEngine';

function pad(text: string, width: number, rightAlign = false): string {
  const s = text.slice(0, width);
  return rightAlign ? s.padStart(width, ' ') : s.padEnd(width, ' ');
}

export function buildMatchSummaryText(match: MatchState): string {
  const lines: string[] = [];
  const titleTag = match.config.isSuperOver ? 'SUPER OVER' : 'MATCH SUMMARY';

  lines.push(`*${APP_NAME} — ${titleTag}*`);
  lines.push(`${match.config.teamA} vs ${match.config.teamB}`);
  lines.push('================================');

  match.innings.forEach((inn, idx) => {
    lines.push('');
    lines.push(
      `*Innings ${idx + 1}: ${inn.battingTeam}* — *${inn.runs}/${inn.wickets}* (${formatInningsOvers(inn)} ov · CRR ${calcRunRate(inn.runs, inn.legalBalls)})`
    );

    const batters = Object.entries(inn.batters).filter(
      ([, b]) => b.balls > 0 || b.runs > 0 || b.outHow || b.retired
    );

    if (batters.length > 0) {
      lines.push('```');
      lines.push(`${pad('Batter', 13)} ${pad('R(B)', 7, true)} ${pad('4/6', 5, true)} ${pad('SR', 5, true)}`);
      lines.push('---------------------------------');
      batters.forEach(([name, b]) => {
        const tag = b.outHow ? '' : b.retired ? '^' : '*';
        const scoreCol = `${b.runs}${tag}(${b.balls})`;
        const boundCol = `${b.fours}/${b.sixes}`;
        const srCol = calcStrikeRate(b.runs, b.balls);
        lines.push(
          `${pad(name, 13)} ${pad(scoreCol, 7, true)} ${pad(boundCol, 5, true)} ${pad(srCol, 5, true)}`
        );
      });
      lines.push('```');
    }

    lines.push(
      `Extras: ${totalExtras(inn.extras)} (Wd ${inn.extras.wide}, Nb ${inn.extras.nb}, B ${inn.extras.bye}, Lb ${inn.extras.lb})`
    );

    const bowlers = Object.entries(inn.bowlers).filter(
      ([, bw]) => bw.legalBalls > 0 || bw.runs > 0 || bw.wickets > 0
    );

    if (bowlers.length > 0) {
      lines.push('```');
      lines.push(`${pad('Bowler', 13)} ${pad('O', 5, true)} ${pad('R-W', 6, true)} ${pad('ECO', 5, true)}`);
      lines.push('---------------------------------');
      bowlers.forEach(([name, bw]) => {
        const ovCol = formatOvers(bw.legalBalls);
        const rwCol = `${bw.runs}-${bw.wickets}`;
        const ecoCol = calcEconomy(bw.runs, bw.legalBalls);
        lines.push(
          `${pad(name, 13)} ${pad(ovCol, 5, true)} ${pad(rwCol, 6, true)} ${pad(ecoCol, 5, true)}`
        );
      });
      lines.push('```');
    }

    if (inn.fow.length > 0) {
      lines.push(
        `FOW: ${inn.fow.map((f) => `${f.score}/${f.wickets} (${f.batter})`).join(', ')}`
      );
    }
  });

  if (match.resultText) {
    lines.push('');
    lines.push(`*RESULT: ${match.resultText}*`);
  }

  lines.push('');
  lines.push('--------------------------------');
  lines.push(`Scored with *${APP_NAME}* — _${APP_TAGLINE}_`);
  lines.push('https://piyush-chandak.github.io/gully-cricket/');

  return lines.join('\n');
}
