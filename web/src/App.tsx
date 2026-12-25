import { useState } from 'react';
import { Today } from './components/Today';
import { Plan } from './components/Plan';
import { Recipes } from './components/Recipes';
import { NutritionScreen } from './components/Nutrition';
import { Grocery } from './components/Grocery';
import { Icon, type IconName } from './components/icons';

type Tab = 'today' | 'plan' | 'recipes' | 'nutrition' | 'grocery';

const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: 'today', label: 'Today', icon: 'today' },
  { key: 'plan', label: 'Plan', icon: 'plan' },
  { key: 'recipes', label: 'Recipes', icon: 'recipes' },
  { key: 'nutrition', label: 'Calories', icon: 'calories' },
  { key: 'grocery', label: 'Grocery', icon: 'grocery' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('today');

  return (
    <div className="shell">
      <div className="blobs" aria-hidden="true">
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
      </div>
      <aside className="sidebar">
        <div className="side-brand">
          <span className="side-logo" aria-hidden="true">🌿</span>
          <div>
            <div className="side-name">Vitara</div>
            <div className="side-tag">Your Health. Your Rhythm.</div>
          </div>
        </div>
        <nav className="side-nav" aria-label="Sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`side-link${tab === t.key ? ' active' : ''}`}
              aria-current={tab === t.key ? 'page' : undefined}
              onClick={() => setTab(t.key)}
            >
              <span className="side-icon">{<Icon name={t.icon} />}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="side-foot">Oil-free · offline · on this device</div>
      </aside>

      <div className="content">
        {tab === 'today' && <Today />}
        {tab === 'plan' && <Plan />}
        {tab === 'recipes' && <Recipes />}
        {tab === 'nutrition' && <NutritionScreen />}
        {tab === 'grocery' && <Grocery />}
      </div>

      <nav className="tabbar" aria-label="Main sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? 'active' : ''}
            aria-current={tab === t.key ? 'page' : undefined}
            onClick={() => setTab(t.key)}
          >
            <span className="tabicon">{<Icon name={t.icon} />}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
