import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface MobileNavItem<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
}

interface MobileBottomNavProps<T extends string> {
  items: ReadonlyArray<MobileNavItem<T>>;
  activeTab: T;
  onSelectTab: (tab: T) => void;
}

export function MobileBottomNav<T extends string>({
  items,
  activeTab,
  onSelectTab,
}: MobileBottomNavProps<T>) {
  return (
    <nav
      aria-label="Navegação móvel"
      data-testid="mobile-bottom-nav"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2D2BA] bg-[#FFFDF9]/95 dark:border-[#383838] dark:bg-[#292929]/95 backdrop-blur-lg shadow-[0_-6px_24px_rgba(59,30,14,0.08)] dark:shadow-[0_-6px_24px_rgba(0,0,0,0.45)] desktop:hidden pb-safe transition-colors duration-200"
    >
      <div className="mx-auto grid h-16 max-w-xl grid-cols-5 items-stretch px-2 sm:px-4">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#8B5D8E] dark:focus-visible:outline-[#DFAFE4] ${
                active
                  ? 'text-[#8B5D8E] dark:text-[#DFAFE4]'
                  : 'text-[#7D5D49] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:text-[#F3EFF5]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[#F66F97] dark:bg-[#DFAFE4]"
                />
              )}
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active
                    ? 'bg-[#FFE5EE] text-[#3B1E0E] dark:bg-[#4E2C53] dark:text-[#F4DFF6]'
                    : 'bg-transparent'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.25 : 1.75} />
              </span>
              <span
                className={`text-[11px] leading-none tracking-tight ${
                  active
                    ? 'font-bold text-[#3B1E0E] dark:text-[#F3EFF5]'
                    : 'font-medium text-[#6E4B35] dark:text-[#C4BAC9]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
