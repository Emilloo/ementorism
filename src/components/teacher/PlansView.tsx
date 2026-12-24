import { useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarPlus,
  Crown,
  Info,
  Layers,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { AppDatabase, PlanTier } from '../../types/domain';
import {
  PLAN_DEFINITIONS,
  calculateAnnualPlanPrice,
  calculateTermPlanPrice,
  getPlanLimits,
} from '../../utils/calculations';
import { Modal } from '../ui/Modal';

type BillingMode = 'monthly' | 'nine_months' | 'annual';

interface PlansViewProps {
  db: AppDatabase;
  currentPlan?: PlanTier;
  onSelectPlan: (plan: PlanTier) => void;
}

const PLAN_ORDER: PlanTier[] = ['free', 'plus', 'pro', 'ultra'];

const PLAN_SUBTITLES: Record<PlanTier, string> = {
  free: 'Başlamaq üçün əsas alətlər',
  plus: 'Artan qruplar üçün balanslı paket',
  pro: 'Peşəkar repetitorlar üçün tam rahatlıq',
  ultra: 'Heç bir limit olmadan maksimum sürət',
};

function getPlanDisplayTitle(plan: PlanTier): string {
  if (plan === 'free') return 'Mentorism Pulsuz';
  if (plan === 'pro') return 'Mentorism Pro';
  if (plan === 'ultra') return 'Mentorism Ultra';
  return 'Mentorism Plus';
}

function getPlanTopBannerText(plan: PlanTier): string | null {
  if (plan === 'pro') return 'İlk 1 ay pulsuz sınaq';
  if (plan === 'ultra') return 'İlk 3 ay 50% endirim';
  return null;
}

function getPlanDetailsList(plan: PlanTier): {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  included: boolean;
}[] {
  const def = getPlanLimits(plan);
  const items: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    included: boolean;
  }[] = [];
  if (def.freeTrialMonths > 0) {
    items.push({
      icon: Sparkles,
      label: `İlk ${def.freeTrialMonths} ay pulsuz yoxlama imkanı`,
      included: true,
    });
  }
  items.push(
    {
      icon: Layers,
      label:
        def.maxGroups === null
          ? 'İstənilən sayda qrup açmaq (Limitsiz)'
          : `Maksimum ${def.maxGroups} qrup açmaq`,
      included: true,
    },
    {
      icon: Users,
      label:
        def.maxStudents === null
          ? 'İstənilən sayda şagird əlavə etmək (Limitsiz)'
          : `Maksimum ${def.maxStudents} şagird`,
      included: true,
    },
    {
      icon: CalendarPlus,
      label:
        def.maxExtraLessonsPerGroup === null
          ? 'Hər qrupa istənilən sayda əlavə dərs salmaq'
          : def.maxExtraLessonsPerGroup === 0
            ? 'Əlavə dərs salmaq mümkün deyil'
            : `Hər qrupa maksimum ${def.maxExtraLessonsPerGroup} əlavə dərs salmaq`,
      included: def.maxExtraLessonsPerGroup === null || def.maxExtraLessonsPerGroup > 0,
    },
    {
      icon: Award,
      label:
        def.maxExamsPerGroup === null
          ? 'Hər qrupa istənilən sayda sınaq salmaq'
          : def.maxExamsPerGroup === 0
            ? 'Qrupa sınaq günü salmaq mümkün deyil'
            : `Hər qrupa maksimum ${def.maxExamsPerGroup} sınaq salmaq`,
      included: def.maxExamsPerGroup === null || def.maxExamsPerGroup > 0,
    },
    {
      icon: BookOpen,
      label: def.canAddHomework
        ? 'Ev tapşırıqlarını istənilən qədər əlavə etmək'
        : 'Ev tapşırığı yazmaq mümkün deyil',
      included: def.canAddHomework,
    },
    {
      icon: Crown,
      label: def.hasCrownOrGoldFrame
        ? 'Avatarın başında qızılı tac / yüklənən fotoda qızılı çərçivə'
        : 'Standart profil görünüşü',
      included: def.hasCrownOrGoldFrame,
    },
  );
  return items;
}

function BillingModeToggle({
  value,
  onChange,
  compact = false,
}: {
  value: BillingMode;
  onChange: (mode: BillingMode) => void;
  compact?: boolean;
}) {
  const options: { id: BillingMode; label: string; hasDiscount?: boolean }[] = [
    { id: 'annual', label: 'İllik', hasDiscount: true },
    { id: 'nine_months', label: compact ? '9 ay' : '9 aylıq', hasDiscount: true },
    { id: 'monthly', label: 'Aylıq' },
  ];

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border border-slate-200/90 dark:border-white/10 ${
        compact
          ? 'mt-1.5 bg-white p-0.5 dark:bg-[#1C2434]'
          : 'mt-1.5 bg-slate-100 p-1 dark:bg-[#141820]'
      }`}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={
              compact
                ? `relative rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                    active ? 'bg-[#1D6CE0] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`
                : `relative min-h-[34px] rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2A3140] dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`
            }
          >
            {opt.hasDiscount && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 px-1.5 py-[1px] text-[9px] leading-none font-extrabold text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
              >
                %
              </span>
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function PlanPriceBreakdown({
  planId,
  billing,
}: {
  planId: PlanTier;
  billing: BillingMode;
}) {
  const def = PLAN_DEFINITIONS[planId];
  const isPro = planId === 'pro';
  const isUltra = planId === 'ultra';
  const isFree = planId === 'free';
  const nineMonthPrice = calculateTermPlanPrice(planId, 9);
  const annualPrice = calculateAnnualPlanPrice(planId);
  const firstMonthUltra = 14.5;

  if (isFree) {
    return (
      <div className="flex items-baseline gap-1.5 pt-1">
        <span className="font-mono-num text-3xl font-extrabold text-slate-900 dark:text-white">
          0 AZN
        </span>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/ ay</span>
      </div>
    );
  }

  const activeRow =
    billing === 'monthly'
      ? {
          title: isPro
            ? 'İlk 1 ay yoxlama'
            : isUltra
              ? `İlk ${def.firstDiscountMonths || 3} ay ${def.firstMonthDiscountPct}% endirim`
              : 'Aylıq paket',
          subtitle: isPro || isUltra ? `Sonra aylıq ${def.monthlyPriceAzn} AZN` : 'Standart aylıq',
          subtitleHighlight: false,
          priceText: isPro ? '0 AZN' : isUltra ? `${firstMonthUltra} AZN` : `${def.monthlyPriceAzn} AZN`,
          unitText: isPro ? '/ ilk ay' : '/ ay',
        }
      : billing === 'nine_months'
        ? {
            title: '9 aylıq ödəniş',
            subtitle: `${def.annualDiscountPct}% qənaət`,
            subtitleHighlight: true,
            priceText: `${nineMonthPrice} AZN`,
            unitText: '/ 9 ay',
          }
        : {
            title: 'İllik (12 ay)',
            subtitle: `${def.annualDiscountPct}% qənaət`,
            subtitleHighlight: true,
            priceText: `${annualPrice} AZN`,
            unitText: '/ 12 ay',
          };

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2.5 dark:border-white/12 dark:bg-white/[0.03]">
      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{activeRow.title}</p>
      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <p
          className={`text-[11px] ${
            activeRow.subtitleHighlight
              ? 'font-semibold text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {activeRow.subtitle}
        </p>
        <div className="shrink-0 whitespace-nowrap">
          <span className="font-mono-num text-[15px] font-extrabold text-slate-900 dark:text-white">
            {activeRow.priceText}
          </span>
          <span className="ml-1 text-[10.5px] text-slate-500 dark:text-slate-400">
            {activeRow.unitText}
          </span>
        </div>
      </div>
    </div>
  );
}

export function PlansView({ db, currentPlan = 'free', onSelectPlan }: PlansViewProps) {
  const [billing, setBilling] = useState<BillingMode>('monthly');
  const [detailPlan, setDetailPlan] = useState<PlanTier | null>(null);

  const activeDef = getPlanLimits(currentPlan);

  return (
    <div className="space-y-6">
      {/* Compact Usage + Billing Header */}
      <div className="th-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
            <Crown className="h-5 w-5" fill="currentColor" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Aktiv plan</p>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {activeDef.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-white/10 dark:bg-[#1E232E]">
              <Layers className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="font-mono-num">
                {db.groups.length} / {activeDef.maxGroups ?? '∞'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-white/10 dark:bg-[#1E232E]">
              <Users className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span className="font-mono-num">
                {db.students.length} / {activeDef.maxStudents ?? '∞'}
              </span>
            </span>
          </div>

          <BillingModeToggle value={billing} onChange={setBilling} />
        </div>
      </div>

      {/* ChatGPT-inspired 4-Card Pricing Grid */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((planId) => {
          const def = PLAN_DEFINITIONS[planId];
          const isCurrent = currentPlan === planId;
          const isPro = planId === 'pro';
          const isUltra = planId === 'ultra';
          const isFree = planId === 'free';
          const topBannerText = getPlanTopBannerText(planId);

          const featureRows: {
            icon: React.ComponentType<{ className?: string }>;
            text: string;
            enabled: boolean;
          }[] = [
            {
              icon: Layers,
              text:
                def.maxGroups === null
                  ? 'İstənilən sayda qrup'
                  : `Maksimum ${def.maxGroups} qrup`,
              enabled: true,
            },
            {
              icon: Users,
              text:
                def.maxStudents === null
                  ? 'İstənilən sayda şagird'
                  : `Maksimum ${def.maxStudents} şagird`,
              enabled: true,
            },
            {
              icon: CalendarPlus,
              text:
                def.maxExtraLessonsPerGroup === null
                  ? 'İstənilən sayda əlavə dərs'
                  : def.maxExtraLessonsPerGroup === 0
                    ? 'Əlavə dərs yoxdur'
                    : `Hər qrupa ${def.maxExtraLessonsPerGroup} əlavə dərs`,
              enabled:
                def.maxExtraLessonsPerGroup === null || def.maxExtraLessonsPerGroup > 0,
            },
            {
              icon: Award,
              text:
                def.maxExamsPerGroup === null
                  ? 'İstənilən sayda sınaq günü'
                  : def.maxExamsPerGroup === 0
                    ? 'Sınaq günü salmaq yoxdur'
                    : `Hər qrupa ${def.maxExamsPerGroup} sınaq günü`,
              enabled: def.maxExamsPerGroup === null || def.maxExamsPerGroup > 0,
            },
            {
              icon: BookOpen,
              text: def.canAddHomework
                ? 'Limitsiz ev tapşırığı'
                : 'Ev tapşırığı yazmaq yoxdur',
              enabled: def.canAddHomework,
            },
            {
              icon: Crown,
              text: def.hasCrownOrGoldFrame
                ? 'Avatarda tac və qızılı çərçivə'
                : 'Standart profil',
              enabled: def.hasCrownOrGoldFrame,
            },
          ];

          return (
            <article
              key={planId}
              className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition-all ${
                isPro
                  ? 'border-[#1D6CE0] bg-[#F5F9FF] shadow-[0_8px_28px_-10px_rgba(29,108,224,0.22)] dark:border-[#1D6CE0] dark:bg-[#111A28] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6)]'
                  : isCurrent
                    ? 'border-2 border-[#265C8F] bg-white shadow-sm dark:border-sky-400 dark:bg-[#161B22]'
                    : 'border-slate-200/90 bg-white shadow-sm dark:border-white/10 dark:bg-[#161B22]'
              }`}
            >
              <div>
                {/* Top Full-Bleed ChatGPT Blue Strip (on Pro & Ultra) */}
                {topBannerText ? (
                  <div
                    className={`px-4 py-2 text-center text-xs font-bold tracking-wide text-white ${
                      isPro ? 'bg-[#1D6CE0]' : 'bg-[#265C8F] dark:bg-[#1F4E7A]'
                    }`}
                  >
                    {topBannerText}
                  </div>
                ) : (
                  <div className="h-[32px]" aria-hidden="true" />
                )}

                <div className="space-y-4 px-4 pb-4 pt-3">
                  {/* Card Top Header Row (Plan badge + inline 12/9/1 month toggle on paid cards) */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      {isFree ? 'Adi' : def.name}
                    </span>

                    {!isFree && (
                      <BillingModeToggle value={billing} onChange={setBilling} compact />
                    )}
                  </div>

                  {/* Bold Display Title + 1-Line Subtitle (ChatGPT style) */}
                  <div>
                    <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {isFree
                        ? 'Mentorism Pulsuz'
                        : isPro
                          ? 'Mentorism Pro'
                          : isUltra
                            ? 'Mentorism Ultra'
                            : 'Mentorism Plus'}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {PLAN_SUBTITLES[planId]}
                    </p>
                  </div>

                  {/* Full-width Pill CTA Button */}
                  <div>
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => onSelectPlan(planId)}
                      className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all ${
                        isCurrent
                          ? 'cursor-default border border-slate-300 bg-transparent text-slate-500 dark:border-white/20 dark:text-slate-300'
                          : isPro
                            ? 'bg-[#0082FB] text-white hover:bg-[#0070DC]'
                            : isFree
                              ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/20 dark:bg-transparent dark:text-white dark:hover:bg-white/5'
                              : 'btn-primary rounded-full'
                      }`}
                    >
                      {isPro && !isCurrent && <Sparkles className="h-4 w-4" />}
                      <span>
                        {isCurrent
                          ? 'Aktiv planınız'
                          : isFree
                            ? 'Pulsuz plana keç'
                            : isPro
                              ? '1 ay pulsuz yoxla'
                              : 'Planı seç'}
                      </span>
                    </button>
                  </div>

                  {/* Pricing Box: ChatGPT-style Clean Inner Bordered Container */}
                  <PlanPriceBreakdown planId={planId} billing={billing} />

                  {/* Feature List with crisp line icons (ChatGPT vertical list look) */}
                  <ul className="space-y-2.5 pt-1 text-xs font-medium">
                    {featureRows.map((row) => {
                      const Icon = row.icon;
                      return (
                        <li
                          key={row.text}
                          className={`flex items-center gap-2.5 ${
                            row.enabled
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              row.enabled
                                ? isPro
                                  ? 'text-[#1D6CE0] dark:text-sky-400'
                                  : 'text-slate-600 dark:text-slate-300'
                                : 'text-slate-400 dark:text-slate-600'
                            }`}
                          />
                          <span>{row.text}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Card Bottom Footer: "Ətraflı" */}
              <div className="border-t border-slate-200/70 px-5 py-3 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setDetailPlan(planId)}
                  className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold text-[#265C8F] transition-colors hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-white/5"
                >
                  <Info className="h-3.5 w-3.5" />
                  <span>Ətraflı</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Plan Details Modal ("Ətraflı") — Matches ChatGPT card styling directly */}
      <Modal
        isOpen={Boolean(detailPlan)}
        onClose={() => setDetailPlan(null)}
        tone="chatgpt"
        hideHeader
        maxWidthClass="max-w-md"
        containerClassName={
          detailPlan === 'pro'
            ? 'border-[#1D6CE0] bg-[#F5F9FF] dark:border-[#1D6CE0] dark:bg-[#111A28]'
            : ''
        }
        title={detailPlan ? `${getPlanDisplayTitle(detailPlan)} — Ətraflı` : ''}
      >
        {detailPlan && (() => {
          const def = PLAN_DEFINITIONS[detailPlan];
          const items = getPlanDetailsList(detailPlan);
          const isCurrent = currentPlan === detailPlan;
          const isPro = detailPlan === 'pro';
          const isUltra = detailPlan === 'ultra';
          const isFree = detailPlan === 'free';
          const topBannerText = getPlanTopBannerText(detailPlan);

          return (
            <div>
              {topBannerText && (
                <div
                  className={`px-4 py-2 text-center text-xs font-bold tracking-wide text-white ${
                    isPro ? 'bg-[#1D6CE0]' : 'bg-[#265C8F] dark:bg-[#1F4E7A]'
                  }`}
                >
                  {topBannerText}
                </div>
              )}

              <div className="space-y-4 p-5">
                {/* Top tier badge + inline billing toggle + close X button */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    {isFree ? 'Adi' : def.name}
                  </span>

                  <div className="flex items-center gap-2">
                    {!isFree && (
                      <BillingModeToggle value={billing} onChange={setBilling} compact />
                    )}

                    <button
                      type="button"
                      onClick={() => setDetailPlan(null)}
                      aria-label="Bağla"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Bold Display Title + 1-Line Subtitle */}
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {getPlanDisplayTitle(detailPlan)}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {PLAN_SUBTITLES[detailPlan]}
                  </p>
                </div>

                {/* Full-width Pill CTA */}
                <div>
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => {
                      onSelectPlan(detailPlan);
                      setDetailPlan(null);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all ${
                      isCurrent
                        ? 'cursor-default border border-slate-300 bg-transparent text-slate-500 dark:border-white/20 dark:text-slate-300'
                        : isPro
                          ? 'bg-[#0082FB] text-white hover:bg-[#0070DC]'
                          : isFree
                            ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/20 dark:bg-transparent dark:text-white dark:hover:bg-white/5'
                            : 'btn-primary rounded-full'
                    }`}
                  >
                    {isPro && !isCurrent && <Sparkles className="h-4 w-4" />}
                    <span>
                      {isCurrent
                        ? 'Aktiv planınız'
                        : isFree
                          ? 'Pulsuz plana keç'
                          : isPro
                            ? '1 ay pulsuz yoxla'
                            : 'Planı seç'}
                    </span>
                  </button>
                </div>

                {/* Inner Bordered Pricing Breakdown */}
                <PlanPriceBreakdown planId={detailPlan} billing={billing} />

                {/* Detailed Feature Rows — Exact ChatGPT Icon List */}
                <ul className="space-y-3 pt-1 text-sm font-medium">
                  {items.map((item) => {
                    const Icon = item.included ? item.icon : X;
                    return (
                      <li
                        key={item.label}
                        className={`flex items-start gap-3 ${
                          item.included
                            ? 'text-slate-800 dark:text-slate-200'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            item.included
                              ? isPro
                                ? 'text-[#1D6CE0] dark:text-sky-400'
                                : 'text-slate-600 dark:text-slate-300'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                        />
                        <span>{item.label}</span>
                      </li>
                    );
                  })}
                </ul>

                {/* Subtle Bottom Close Pill */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setDetailPlan(null)}
                    className="flex min-h-[38px] w-full items-center justify-center rounded-full border border-slate-200/90 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                  >
                    Bağla
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
