import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../../app/providers/useApp";
import { persistenceService } from "../../../shared/persistence/persistence.service";
import { useSrd } from "../../../shared/srd/useSrd";
import { readAbilities, type AbilitySheet } from "../abilities";
import type { EncounterSource, HomebrewMonster } from "../types";

/** Tratti e azioni della scheda di un combattente: ufficiale, creata dal Master, o base di un PNG. */
export function useAbilities(source?: EncounterSource): AbilitySheet | null {
  const { roster } = useApp().state;
  const { data: monsters } = useSrd("monsters");
  const [homebrew, setHomebrew] = useState<HomebrewMonster | null>(null);

  const homebrewId = source && "homebrewId" in source ? source.homebrewId : undefined;
  const srdId = !source ? undefined
    : "srdId" in source ? source.srdId
    : "rosterId" in source ? roster.entities.find((e) => e.id === source.rosterId)?.baseSrdId
    : undefined;

  useEffect(() => {
    if (!homebrewId) return;
    let cancelled = false;
    persistenceService.getCustomMonsters()
      .then((list) => { if (!cancelled) setHomebrew(list.find((m) => m.id === homebrewId) ?? null); })
      .catch((e) => console.error(e));
    return () => { cancelled = true; };
  }, [homebrewId]);

  return useMemo(() => {
    if (homebrewId) {
      return homebrew && readAbilities({ actions: homebrew.actions.map((a) => `<b>${a.name}.</b> ${a.desc}`) });
    }
    const sheet = srdId ? monsters?.find((m) => m.id === srdId) : undefined;
    return sheet ? readAbilities(sheet) : null;
  }, [homebrewId, homebrew, monsters, srdId]);
}
