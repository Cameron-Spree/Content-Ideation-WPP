'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AlternateHook,
  BrandGuardrails,
  ChannelOption,
  ContentIdeaCard,
  DataSourceStatus,
  OverallCoverageMetrics,
  RawSignalItem,
} from '@/types';
import {
  DEFAULT_GUARDRAILS,
  INITIAL_DATA_SOURCES,
  INITIAL_IDEA_CARDS,
  INITIAL_RAW_SIGNALS,
} from './mockData';
import { calculateCoverageMetrics } from './scoring';

const STORAGE_KEY = 'wpp-content-ideation-v2';

const DEFAULT_ENABLED_SOURCES = INITIAL_DATA_SOURCES.map((s) => s.id);

interface PersistedState {
  cards: ContentIdeaCard[];
  guardrails: BrandGuardrails;
  dataSources: DataSourceStatus[];
  enabledSources: string[];
}

interface IdeationContextValue {
  cards: ContentIdeaCard[];
  guardrails: BrandGuardrails;
  dataSources: DataSourceStatus[];
  enabledSources: string[];
  rawSignals: RawSignalItem[];
  metrics: OverallCoverageMetrics;
  hydrated: boolean;
  toggleShortlist: (id: string) => void;
  archiveCard: (id: string) => void;
  restoreCard: (id: string) => void;
  toggleChannel: (id: string, channel: ChannelOption) => void;
  toggleSourceEnabled: (id: string) => void;
  applyReangle: (
    id: string,
    title: string,
    hook: string,
    alternates?: AlternateHook[]
  ) => void;
  addIngestedCards: (newCards: ContentIdeaCard[], sourceId?: string) => void;
  updateGuardrails: (next: BrandGuardrails) => void;
  resetDemoData: () => void;
}

const IdeationContext = createContext<IdeationContextValue | null>(null);

export function IdeationProvider({ children }: { children: React.ReactNode }) {
  const [cards, setCards] = useState<ContentIdeaCard[]>(INITIAL_IDEA_CARDS);
  const [guardrails, setGuardrails] =
    useState<BrandGuardrails>(DEFAULT_GUARDRAILS);
  const [dataSources, setDataSources] =
    useState<DataSourceStatus[]>(INITIAL_DATA_SOURCES);
  const [enabledSources, setEnabledSources] = useState<string[]>(
    DEFAULT_ENABLED_SOURCES
  );
  const [rawSignals, setRawSignals] =
    useState<RawSignalItem[]>(INITIAL_RAW_SIGNALS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
          setCards(parsed.cards);
        }
        if (parsed.guardrails) {
          setGuardrails(parsed.guardrails);
        }
        if (
          Array.isArray(parsed.dataSources) &&
          parsed.dataSources.length > 0 &&
          Array.isArray(parsed.dataSources[0]?.crawlerSteps)
        ) {
          setDataSources(parsed.dataSources);
        }
        if (Array.isArray(parsed.enabledSources)) {
          setEnabledSources(parsed.enabledSources);
        }
      }
    } catch {
      // Ignore malformed local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        cards,
        guardrails,
        dataSources,
        enabledSources,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [cards, guardrails, dataSources, enabledSources, hydrated]);

  const metrics = useMemo(() => calculateCoverageMetrics(cards), [cards]);

  const toggleShortlist = useCallback((id: string) => {
    setCards((prev) =>
      prev.map((card) =>
        card.id === id
          ? { ...card, shortlisted: !card.shortlisted, archived: false }
          : card
      )
    );
  }, []);

  const archiveCard = useCallback((id: string) => {
    setCards((prev) =>
      prev.map((card) =>
        card.id === id
          ? { ...card, archived: true, shortlisted: false }
          : card
      )
    );
  }, []);

  const restoreCard = useCallback((id: string) => {
    setCards((prev) =>
      prev.map((card) =>
        card.id === id ? { ...card, archived: false } : card
      )
    );
  }, []);

  const toggleChannel = useCallback((id: string, channel: ChannelOption) => {
    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== id) return card;
        const exists = card.selectedChannels.includes(channel);
        const nextChannels = exists
          ? card.selectedChannels.filter((c) => c !== channel)
          : [...card.selectedChannels, channel];
        return { ...card, selectedChannels: nextChannels };
      })
    );
  }, []);

  const applyReangle = useCallback(
    (
      id: string,
      title: string,
      hook: string,
      alternates?: AlternateHook[]
    ) => {
      setCards((prev) =>
        prev.map((card) =>
          card.id === id
            ? {
                ...card,
                workingTitle: title,
                coreHook: hook,
                alternateHooks: alternates ?? card.alternateHooks,
              }
            : card
        )
      );
    },
    []
  );

  const addIngestedCards = useCallback(
    (newCards: ContentIdeaCard[], sourceId?: string) => {
      setCards((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const filtered = newCards.filter((c) => !existingIds.has(c.id));
        return [...filtered, ...prev];
      });
      if (sourceId) {
        setDataSources((prev) =>
          prev.map((ds) =>
            ds.id === sourceId
              ? {
                  ...ds,
                  status: 'synced',
                  recordsIngested: ds.recordsIngested + newCards.length,
                  lastSyncedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
                }
              : ds
          )
        );
      }
    },
    []
  );

  const toggleSourceEnabled = useCallback((id: string) => {
    setEnabledSources((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const updateGuardrails = useCallback((next: BrandGuardrails) => {
    setGuardrails(next);
  }, []);

  const resetDemoData = useCallback(() => {
    setCards(INITIAL_IDEA_CARDS);
    setGuardrails(DEFAULT_GUARDRAILS);
    setDataSources(INITIAL_DATA_SOURCES);
    setEnabledSources(DEFAULT_ENABLED_SOURCES);
    setRawSignals(INITIAL_RAW_SIGNALS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<IdeationContextValue>(
    () => ({
      cards,
      guardrails,
      dataSources,
      enabledSources,
      rawSignals,
      metrics,
      hydrated,
      toggleShortlist,
      archiveCard,
      restoreCard,
      toggleChannel,
      toggleSourceEnabled,
      applyReangle,
      addIngestedCards,
      updateGuardrails,
      resetDemoData,
    }),
    [
      cards,
      guardrails,
      dataSources,
      enabledSources,
      rawSignals,
      metrics,
      hydrated,
      toggleShortlist,
      archiveCard,
      restoreCard,
      toggleChannel,
      toggleSourceEnabled,
      applyReangle,
      addIngestedCards,
      updateGuardrails,
      resetDemoData,
    ]
  );

  return (
    <IdeationContext.Provider value={value}>
      {children}
    </IdeationContext.Provider>
  );
}

export function useIdeation(): IdeationContextValue {
  const ctx = useContext(IdeationContext);
  if (!ctx) {
    throw new Error('useIdeation must be used within an IdeationProvider');
  }
  return ctx;
}
