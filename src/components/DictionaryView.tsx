import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  CaseSensitive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  HandHeart,
  Hash,
  HeartPulse,
  ListOrdered,
  MapPin,
  Palette,
  PawPrint,
  Search,
  Users,
  Utensils,
} from 'lucide-react';
import { LIBRAS_SIGNS } from '../data/librasSigns';
import {
  buildDictionaryCategorySections,
  catalogItemToSign,
  DICTIONARY_CATEGORIES,
  formatEntryLabel,
  formatVlibrasEntry,
  queryVlibrasCatalog,
  type DictionaryCategoryId,
  type DictionaryCategorySection,
  type VlibrasCatalogItem,
} from '../utils/vlibrasCatalog';
import { SignDemoModal } from './SignDemoModal';
import type { VLibrasAvatarId } from './VLibrasPlayer';

interface DictionaryViewProps {
  defaultAvatar?: VLibrasAvatarId;
  defaultSpeed?: 0.7 | 1 | 1.4;
  onPracticeSign?: (signId: string) => void;
  practicedSignIds?: string[];
}

interface CatalogApiResponse {
  source: 'vlibras-oficial' | 'acervo-local';
  totalCatalogCount: number;
  filteredCount: number;
  page: number;
  totalPages: number;
  items: VlibrasCatalogItem[];
}

interface CategoriesApiResponse {
  source: 'vlibras-oficial' | 'acervo-local';
  totalCatalogCount: number;
  sections: DictionaryCategorySection[];
}

const CATEGORY_ICONS: Record<DictionaryCategoryId, React.ComponentType<{ className?: string }>> = {
  alfabeto: CaseSensitive,
  'numeros-cardinais': Hash,
  'numeros-ordinais': ListOrdered,
  cumprimentos: HandHeart,
  comidas: Utensils,
  cores: Palette,
  familia: Users,
  tempo: Clock,
  animais: PawPrint,
  verbos: Activity,
  saude: HeartPulse,
  lugares: MapPin,
  higiene: Droplets,
  outros: BookOpen,
};

const CATEGORY_SWATCHES = [
  {
    iconBg:
      'bg-[#F4ECF5] text-[#8B5D8E] group-hover:bg-[#8B5D8E] group-hover:text-white dark:bg-[#3D2540] dark:text-[#DFAFE4] dark:group-hover:bg-[#8B5D8E] dark:group-hover:text-white',
    hoverBorder:
      'hover:border-[#8B5D8E] hover:bg-[#FAF5FB] dark:hover:border-[#DFAFE4] dark:hover:bg-[#322434]',
    arrow: 'group-hover:text-[#8B5D8E] dark:group-hover:text-[#DFAFE4]',
  },
  {
    iconBg:
      'bg-[#FFEAF0] text-[#B8325D] group-hover:bg-[#F66F97] group-hover:text-[#3B1E0E] dark:bg-[#4E2C53] dark:text-[#F4DFF6] dark:group-hover:bg-[#A864AE] dark:group-hover:text-white',
    hoverBorder:
      'hover:border-[#F66F97] hover:bg-[#FFF5F8] dark:hover:border-[#C79AC9] dark:hover:bg-[#352638]',
    arrow: 'group-hover:text-[#B8325D] dark:group-hover:text-[#F4DFF6]',
  },
  {
    iconBg:
      'bg-[#FFF3DF] text-[#9B5707] group-hover:bg-[#FEB860] group-hover:text-[#3B1E0E] dark:bg-[#3A212B] dark:text-[#FF8EB2] dark:group-hover:bg-[#F66F97] dark:group-hover:text-[#3B1E0E]',
    hoverBorder:
      'hover:border-[#FEB860] hover:bg-[#FFF9EF] dark:hover:border-[#F66F97] dark:hover:bg-[#322228]',
    arrow: 'group-hover:text-[#9B5707] dark:group-hover:text-[#FF8EB2]',
  },
  {
    iconBg:
      'bg-[#FFEFE8] text-[#C83D05] group-hover:bg-[#FA500B] group-hover:text-white dark:bg-[#432333] dark:text-[#FFB3CC] dark:group-hover:bg-[#EC709B] dark:group-hover:text-[#3B1E0E]',
    hoverBorder:
      'hover:border-[#FA500B] hover:bg-[#FFF7F3] dark:hover:border-[#FF9EBE] dark:hover:bg-[#35222C]',
    arrow: 'group-hover:text-[#FA500B] dark:group-hover:text-[#FFB3CC]',
  },
] as const;

const LOCAL_SEED_ITEMS: VlibrasCatalogItem[] = LIBRAS_SIGNS.map((s) => formatVlibrasEntry(s.gloss));

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  defaultAvatar = 'icaro',
  defaultSpeed = 1,
  onPracticeSign,
  practicedSignIds = [],
}) => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DictionaryCategoryId | null>(null);
  const [page, setPage] = useState(1);

  const initialSeed = useMemo(
    () => queryVlibrasCatalog(LOCAL_SEED_ITEMS, { page: 1, limit: 40 }),
    []
  );
  const initialSectionsSeed = useMemo(
    () => buildDictionaryCategorySections(LOCAL_SEED_ITEMS, { previewLimit: 2 }),
    []
  );

  const [catalogData, setCatalogData] = useState<CatalogApiResponse>({
    source: 'acervo-local',
    ...initialSeed,
  });
  const [categoriesData, setCategoriesData] = useState<CategoriesApiResponse>({
    source: 'acervo-local',
    ...initialSectionsSeed,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [modalSession, setModalSession] = useState<{
    items: VlibrasCatalogItem[];
    index: number;
  } | null>(null);

  const isCategoryBlocksScreen = selectedCategory === null && !debouncedSearch.trim();

  // Debounce typing to keep server search snappy
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function fetchData() {
      setIsLoading(true);
      try {
        if (isCategoryBlocksScreen) {
          const res = await fetch('/api/vlibras/categories?previewLimit=2', {
            signal: controller.signal,
          });
          if (res.ok && !cancelled) {
            const data = (await res.json()) as CategoriesApiResponse;
            setCategoriesData(data);
          }
        } else {
          const params = new URLSearchParams({
            q: debouncedSearch,
            category: selectedCategory ?? 'all',
            page: String(page),
            limit: '40',
          });
          const res = await fetch(`/api/vlibras/catalog?${params.toString()}`, {
            signal: controller.signal,
          });
          if (res.ok && !cancelled) {
            const data = (await res.json()) as CatalogApiResponse;
            setCatalogData(data);
          }
        }
      } catch {
        if (!cancelled) {
          if (isCategoryBlocksScreen) {
            const fallbackSections = buildDictionaryCategorySections(LOCAL_SEED_ITEMS, {
              previewLimit: 2,
            });
            setCategoriesData({ source: 'acervo-local', ...fallbackSections });
          } else {
            const fallback = queryVlibrasCatalog(LOCAL_SEED_ITEMS, {
              q: debouncedSearch,
              category: selectedCategory ?? 'all',
              page,
              limit: 40,
            });
            setCatalogData({ source: 'acervo-local', ...fallback });
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void fetchData();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isCategoryBlocksScreen, debouncedSearch, selectedCategory, page]);

  useEffect(() => {
    setModalSession(null);
  }, [page, debouncedSearch, selectedCategory]);

  const handleSpeak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR';
    window.speechSynthesis.speak(u);
  };

  const handleOpenCategory = (catId: DictionaryCategoryId) => {
    setSelectedCategory(catId);
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCategoryMeta = useMemo(
    () =>
      selectedCategory === null
        ? null
        : DICTIONARY_CATEGORIES.find((c) => c.id === selectedCategory) ?? null,
    [selectedCategory]
  );

  const totalCatalogCount = isCategoryBlocksScreen
    ? categoriesData.totalCatalogCount
    : catalogData.totalCatalogCount;

  const modalItem =
    modalSession && modalSession.items[modalSession.index]
      ? modalSession.items[modalSession.index]
      : null;

  const modalSign = modalItem ? catalogItemToSign(modalItem) : null;

  return (
    <section aria-labelledby="dictionary-heading" className="space-y-5">
      {/* Compact Header (without descriptive text) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!isCategoryBlocksScreen && (
            <button
              type="button"
              onClick={handleBackToCategories}
              data-testid="dictionary-back-button"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#292929] dark:text-[#F3EFF5] dark:hover:bg-[#323232]"
            >
              <ArrowLeft className="h-4 w-4" />
              Categorias
            </button>
          )}
          <h1
            id="dictionary-heading"
            className="text-2xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] sm:text-3xl"
          >
            {activeCategoryMeta
              ? activeCategoryMeta.label
              : debouncedSearch.trim()
                ? 'Resultados da busca'
                : 'Dicionário'}
          </h1>
        </div>

        <p
          data-testid="dictionary-count-summary"
          className="text-xs font-mono tabular-nums text-[#7D5D49] dark:text-[#9E93A4]"
        >
          {isCategoryBlocksScreen
            ? `${categoriesData.sections.length} categorias · ${totalCatalogCount.toLocaleString('pt-BR')} sinais`
            : `${catalogData.filteredCount.toLocaleString('pt-BR')} sinais${
                catalogData.totalPages > 1
                  ? ` · Pág. ${catalogData.page}/${catalogData.totalPages}`
                  : ''
              }`}
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D5D49] dark:text-[#9E93A4]" />
        <input
          type="search"
          aria-label="Buscar sinal no dicionário"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            activeCategoryMeta
              ? `Buscar em ${activeCategoryMeta.label}...`
              : 'Buscar sinal...'
          }
          className="min-h-[46px] w-full rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] pl-10 pr-4 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:outline-none dark:border-[#383838] dark:bg-[#292929] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9]"
        />
      </div>

      {/* SCREEN 1: Category Blocks Grid */}
      {isCategoryBlocksScreen ? (
        isLoading && categoriesData.sections.length === 0 ? (
          <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-10 text-center text-sm text-[#7D5D49] dark:text-[#9E93A4]">
            Carregando categorias...
          </div>
        ) : (
          <div
            data-testid="dictionary-category-blocks"
            className="grid grid-cols-2 gap-3 sm:gap-4 desktop:grid-cols-4"
          >
            {categoriesData.sections.map((section, idx) => {
              const Icon = CATEGORY_ICONS[section.id] ?? BookOpen;
              const swatch = CATEGORY_SWATCHES[idx % CATEGORY_SWATCHES.length];
              return (
                <button
                  key={section.id}
                  type="button"
                  data-testid={`dictionary-category-block-${section.id}`}
                  onClick={() => handleOpenCategory(section.id)}
                  className={`group flex min-h-[118px] flex-col justify-between rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-4 text-left transition-colors ${swatch.hoverBorder}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${swatch.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 text-[#7D5D49] dark:text-[#9E93A4] transition-transform group-hover:translate-x-0.5 ${swatch.arrow}`}
                    />
                  </div>

                  <div className="mt-4">
                    <h2 className="text-sm sm:text-base font-bold text-[#3B1E0E] dark:text-[#F3EFF5] leading-snug">
                      {section.label}
                    </h2>
                    <p className="mt-1 text-xs font-mono tabular-nums text-[#7D5D49] dark:text-[#9E93A4]">
                      {section.totalCount.toLocaleString('pt-BR')} sinais
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : isLoading && catalogData.items.length === 0 ? (
        <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-10 text-center text-sm text-[#7D5D49] dark:text-[#9E93A4]">
          Carregando sinais...
        </div>
      ) : catalogData.items.length === 0 ? (
        <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-10 text-center">
          <p className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
            Nenhum sinal encontrado
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDebouncedSearch('');
              setPage(1);
            }}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-xl border border-[#E2D2BA] px-4 py-2 text-xs font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:text-[#F3EFF5] dark:hover:bg-[#323232]"
          >
            Limpar busca
          </button>
        </div>
      ) : (
        /* SCREEN 2: Signs Inside the Selected Category / Search */
        <>
          <div
            data-testid="dictionary-visual-gallery"
            className="grid grid-cols-2 gap-3 sm:gap-4 desktop:grid-cols-5"
          >
            {catalogData.items.map((item, idx) => {
              const label = formatEntryLabel(item);
              const itemSign = catalogItemToSign(item);
              const isPracticed = practicedSignIds.includes(itemSign.id);
              const isModalOpenForThis = modalItem?.id === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid="dictionary-gallery-card"
                  aria-label={`Abrir sinal ${label}`}
                  onClick={() => setModalSession({ items: catalogData.items, index: idx })}
                  className={`flex min-h-[76px] items-center justify-between gap-2 rounded-2xl border bg-[#FFFDF9] dark:bg-[#292929] px-4 py-3.5 text-left transition-colors ${
                    isModalOpenForThis
                      ? 'border-[#8B5D8E] ring-2 ring-[#8B5D8E]/20 dark:border-[#C79AC9] dark:ring-[#C79AC9]/25'
                      : 'border-[#E2D2BA] hover:border-[#F66F97] hover:bg-[#FFF5F8] dark:border-[#383838] dark:hover:border-[#B383B7] dark:hover:bg-[#312633]'
                  }`}
                >
                  <span className="text-sm sm:text-base font-bold text-[#3B1E0E] dark:text-[#F3EFF5] line-clamp-2">
                    {label}
                  </span>
                  {isPracticed && (
                    <CheckCircle2
                      aria-label="Praticado"
                      className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {catalogData.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] px-4 py-3">
              <button
                type="button"
                disabled={catalogData.page <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </button>
              <span className="text-xs font-mono tabular-nums text-[#6E4B35] dark:text-[#C4BAC9]">
                Página {catalogData.page} de {catalogData.totalPages}
              </span>
              <button
                type="button"
                disabled={catalogData.page >= catalogData.totalPages}
                onClick={() => {
                  setPage((p) => Math.min(catalogData.totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40"
              >
                Próxima
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Video Demonstration Modal */}
      {modalItem && modalSign && modalSession && (
        <SignDemoModal
          item={modalItem}
          defaultAvatar={defaultAvatar}
          defaultSpeed={defaultSpeed}
          isPracticed={practicedSignIds.includes(modalSign.id)}
          canPrev={modalSession.index > 0}
          canNext={modalSession.index < modalSession.items.length - 1}
          onPrev={() =>
            setModalSession((prev) =>
              prev && prev.index > 0 ? { ...prev, index: prev.index - 1 } : prev
            )
          }
          onNext={() =>
            setModalSession((prev) =>
              prev && prev.index < prev.items.length - 1
                ? { ...prev, index: prev.index + 1 }
                : prev
            )
          }
          onClose={() => setModalSession(null)}
          onPracticeSign={onPracticeSign}
          onSpeak={handleSpeak}
        />
      )}
    </section>
  );
};
