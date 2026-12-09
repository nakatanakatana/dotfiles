#!/usr/bin/env node

const BRAILLE = ' ⣀⣄⣤⣦⣶⣷⣿';
const R = '\x1b[0m';
const DIM = '\x1b[2m';
const LABEL = '\x1b[38;5;250m';
const VALUE = '\x1b[38;5;245m';

const EFFORT_ICONS: Record<string, string> = {
  low: '○',
  medium: '◑',
  high: '●',
  xhigh: '◉',
  max: '◈',
};

function gradient(pct: number): string {
  if (pct < 50) {
    const r = Math.round(pct * 5.1);
    return `\x1b[38;2;${r};200;80m`;
  } else {
    const g = Math.round(200 - (pct - 50) * 4);
    return `\x1b[38;2;255;${Math.max(g, 0)};60m`;
  }
}

function brailleBar(pct: number, width = 8): string {
  pct = Math.min(Math.max(pct, 0), 100);
  const level = pct / 100;
  let bar = '';
  for (let i = 0; i < width; i++) {
    const segStart = i / width;
    const segEnd = (i + 1) / width;
    if (level >= segEnd) {
      bar += BRAILLE[7];
    } else if (level <= segStart) {
      bar += BRAILLE[0];
    } else {
      const frac = (level - segStart) / (segEnd - segStart);
      bar += BRAILLE[Math.min(Math.floor(frac * 7), 7)];
    }
  }
  return bar;
}

function formatResetAt(unixTs: number, timeOnly = false): string {
  const date = new Date(unixTs * 1000);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  if (timeOnly) {
    return `${hours}:${minutes}:${seconds}`;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  return `${year}-${month}-${day}(${dow}) ${hours}:${minutes}:${seconds}`;
}

function fmt(label: string, pct: number, resetText?: string): string {
  const p = Math.round(pct);
  const reset = resetText != null ? ` ${LABEL}󰑐${R} ${VALUE}${resetText}${R}` : '';
  return `${LABEL}${label}${R} ${gradient(pct)}${brailleBar(pct)}${R} ${VALUE}${p}%${R}${reset}`;
}

async function main(): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf-8'));

  const model: string = data?.model?.display_name ?? 'Claude';
  const effortIcon = EFFORT_ICONS[data?.effort?.level];
  const parts: string[] = [effortIcon ? `${VALUE}${effortIcon}${R} ${model}` : model];

  const ctx: number | undefined = data?.context_window?.used_percentage;
  if (ctx !== undefined && ctx !== null) {
    parts.push(fmt('󰍛', ctx));
  }

  const five: number | undefined = data?.rate_limits?.five_hour?.used_percentage;
  const fiveReset: number | undefined = data?.rate_limits?.five_hour?.resets_at;
  if (five !== undefined && five !== null) {
    parts.push(fmt('󰅐', five, fiveReset != null ? formatResetAt(fiveReset, true) : undefined));
  }

  const week: number | undefined = data?.rate_limits?.seven_day?.used_percentage;
  const weekReset: number | undefined = data?.rate_limits?.seven_day?.resets_at;
  if (week !== undefined && week !== null) {
    parts.push(fmt('󰃭', week, weekReset != null ? formatResetAt(weekReset) : undefined));
  }

  process.stdout.write(parts.join(` ${DIM}│${R} `));
}

main();
