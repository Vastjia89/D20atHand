import { abilityModifier } from "../lib/encounterUtils";
import { ABILITY_LABELS, type AbilityKey, type AbilityScores } from "../types/dnd";

const KEYS: AbilityKey[] = ["str", "dex", "con", "int", "wis", "cha"];

export function AbilityScoreBar({ abilities }: { abilities: AbilityScores }) {
  return (
    <div className="abilitiesScoreBar">
      {KEYS.map((key) => {
        const modifier = abilityModifier(abilities[key]);
        return (
          <div key={key} className="abilityScoreItem">
            <span className="abilityKey">{ABILITY_LABELS[key]}</span>
            <span className="abilityVal">{abilities[key]}</span>
            <span className="abilityMod">{modifier >= 0 ? `+${modifier}` : modifier}</span>
          </div>
        );
      })}
    </div>
  );
}
