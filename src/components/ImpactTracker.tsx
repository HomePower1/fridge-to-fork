import type { ImpactSummary } from '../types';
import type { CookedTotals } from '../lib/cook';
import { formatMoney, formatWeight } from '../lib/format';

interface ImpactTrackerProps {
  impact: ImpactSummary;
  cooked: CookedTotals;
}

interface Stat {
  label: string;
  value: string;
  hint: string;
  accent: string;
}

export function ImpactTracker({ impact, cooked }: ImpactTrackerProps) {
  const stats: Stat[] = [
    {
      label: 'Ingredients tracked',
      value: String(impact.totalIngredients),
      hint: 'in your fridge',
      accent: 'blue',
    },
    {
      label: 'Urgent ingredients',
      value: String(impact.urgentIngredients),
      hint: 'use today or soon',
      accent: 'amber',
    },
    {
      label: 'Could be rescued',
      value: String(impact.rescuableIngredients),
      hint: 'by recommended meals',
      accent: 'green',
    },
    {
      label: 'Estimated saved',
      value: formatMoney(impact.dollarsSaved),
      hint: 'kept out of the bin',
      accent: 'teal',
    },
    {
      label: 'Food waste avoided',
      value: formatWeight(impact.wasteAvoidedKg),
      hint: 'by cooking urgent items',
      accent: 'violet',
    },
  ];

  if (cooked.mealsCooked > 0) {
    stats.push(
      {
        label: 'Meals cooked',
        value: String(cooked.mealsCooked),
        hint: `${cooked.itemsRescued} ingredients used up`,
        accent: 'green',
      },
      {
        label: 'Saved by cooking',
        value: formatMoney(cooked.dollarsRescued),
        hint: `${formatWeight(cooked.wasteRescuedKg)} rescued`,
        accent: 'teal',
      },
    );
  }

  return (
    <section className="panel" aria-label="Impact tracker">
      <div className="panel__header">
        <h2 className="panel__title">Waste-reduction impact</h2>
        <p className="panel__subtitle">Live estimate based on your inventory and meal ideas</p>
      </div>
      <div className="impact-grid">
        {stats.map((stat) => (
          <div key={stat.label} className={`impact-card impact-card--${stat.accent}`}>
            <span className="impact-card__value">{stat.value}</span>
            <span className="impact-card__label">{stat.label}</span>
            <span className="impact-card__hint">{stat.hint}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
