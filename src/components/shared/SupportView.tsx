import { MessageCircle, Instagram, Phone, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../i18n/translations';

export function SupportView() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="th-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Phone className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-slate-100">
            {t('navSupport')}
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <a
            href="https://wa.me/994707101252"
            target="_blank"
            rel="noopener noreferrer"
            className="th-card-interactive flex items-center justify-between gap-3 p-4 sm:p-5 transition-transform duration-150 hover:scale-[1.02] active:scale-[1.04]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  WhatsApp
                </p>
                <p className="font-mono-num whitespace-nowrap text-base font-extrabold text-[#0F172A] dark:text-slate-100">
                  (+994)-70-710-12-52
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-400" />
          </a>

          <a
            href="https://instagram.com/blitzai.az"
            target="_blank"
            rel="noopener noreferrer"
            className="th-card-interactive flex items-center justify-between gap-3 p-4 sm:p-5 transition-transform duration-150 hover:scale-[1.02] active:scale-[1.04]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
                <Instagram className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-pink-700 dark:text-pink-300">
                  Instagram
                </p>
                <p className="whitespace-nowrap text-base font-extrabold text-[#0F172A] dark:text-slate-100">
                  blitzai.az
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-400" />
          </a>
        </div>
      </section>
    </div>
  );
}
