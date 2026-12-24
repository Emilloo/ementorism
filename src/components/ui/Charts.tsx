import type { LessonRecord } from '../../types/domain';
import { formatAzDate } from '../../utils/calculations';

interface StudentActivityChartProps {
  studentId: string;
  lessons: LessonRecord[];
}

export function StudentActivityChart({ studentId, lessons }: StudentActivityChartProps) {
  const sorted = [...lessons]
    .filter((l) => l.entries.some((e) => e.studentId === studentId))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Hələlik dərs qeydi yoxdur.
      </div>
    );
  }

  const points = sorted.map((lesson) => {
    const entry = lesson.entries.find((e) => e.studentId === studentId)!;
    const attendanceScore =
      entry.attendance === 'present' ? 100 : entry.attendance === 'late' ? 65 : 0;
    const prepScore =
      entry.attendance === 'absent'
        ? 0
        : entry.preparation === 'prepared'
          ? 100
          : entry.preparation === 'partially_prepared'
            ? 55
            : 15;
    return {
      id: lesson.id,
      dateLabel: formatAzDate(lesson.date, 'numeric').slice(0, 5),
      topic: lesson.topic,
      attendanceScore,
      prepScore,
    };
  });

  const width = 560;
  const height = 180;
  const padLeft = 38;
  const padRight = 20;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xPos = (idx: number) => {
    if (points.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (points.length - 1)) * plotW;
  };
  const yPos = (val: number) => padTop + ((100 - val) / 100) * plotH;

  const attendancePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xPos(idx).toFixed(1)} ${yPos(p.attendanceScore).toFixed(1)}`)
    .join(' ');

  const attendanceArea =
    points.length > 1
      ? `${attendancePath} L ${xPos(points.length - 1).toFixed(1)} ${yPos(0).toFixed(1)} L ${xPos(0).toFixed(1)} ${yPos(0).toFixed(1)} Z`
      : '';

  const prepPath = points
    .map((p, idx) => {
      const yOffset = p.prepScore === p.attendanceScore ? 4 : 0;
      return `${idx === 0 ? 'M' : 'L'} ${xPos(idx).toFixed(1)} ${(yPos(p.prepScore) + yOffset).toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-900 dark:text-slate-100">Dərs dinamikası</span>
        <div className="flex items-center gap-4 text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#265C8F]" />
            Davamiyyət
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" />
            Hazırlıq
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full min-w-[280px]"
          role="img"
          aria-label="Şagirdin dərs dinamikası"
        >
          {[0, 50, 100].map((val) => {
            const y = yPos(val);
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700"
                  strokeDasharray={val === 0 ? undefined : '4 4'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="currentColor"
                  className="font-mono-num text-slate-400 dark:text-slate-500"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {points.length > 1 && (
            <>
              <path d={attendanceArea} fill="#265C8F" fillOpacity="0.09" />
              <path
                d={attendancePath}
                fill="none"
                stroke="#265C8F"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={prepPath}
                fill="none"
                stroke="#0F766E"
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {points.map((p, idx) => {
            const cx = xPos(idx);
            const prepOffset = p.prepScore === p.attendanceScore ? 4 : 0;
            return (
              <g key={p.id}>
                <circle
                  cx={cx}
                  cy={yPos(p.attendanceScore)}
                  r="4.5"
                  fill="#265C8F"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                >
                  <title>{`${p.dateLabel} — ${p.topic}: ${p.attendanceScore}%`}</title>
                </circle>
                <circle
                  cx={cx}
                  cy={yPos(p.prepScore) + prepOffset}
                  r="4"
                  fill="#0F766E"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                >
                  <title>{`${p.dateLabel} — ${p.topic}: ${p.prepScore}%`}</title>
                </circle>
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  className="font-mono-num text-slate-400 dark:text-slate-500"
                >
                  {p.dateLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
