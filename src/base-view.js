import { createProgress, GEARS, LOOT } from './expedition-progress.js';

function getStorage() {
  try { return window.localStorage; } catch { return undefined; }
}
const account = createProgress(getStorage());

export function createBaseView(seed, menu) {
  const view = document.querySelector('#base-view');
  const summary = document.querySelector('#stash-summary');
  const actions = document.querySelector('#stash-actions');
  const take = document.querySelector('#stash-take');
  const seedView = document.querySelector('#expedition-seed');
  seedView.textContent = '区画 ' + seed;
  const picked = { helmet: true, rig: true };
  function newButton(title, blocked, execute) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.disabled = blocked;
    button.addEventListener('click', () => { execute(); update(); });
    actions.append(button);
  }
  function update() {
    const { progress } = account;
    summary.textContent = [
      progress.credits + ' C', ...Object.entries(LOOT).map(([key, item]) => item.label + ' ' + progress.stash[key]),
      '帰還 ' + progress.returns + ' / 喪失 ' + progress.losses,
    ].join('  ·  ');
    actions.replaceChildren();
    take.replaceChildren();
    for (const [key, item] of Object.entries(LOOT)) {
      if (progress.stash[key]) newButton(item.label + 'を売る +' + item.price + ' C', false, () => account.sell(key));
    }
    for (const [key, gear] of Object.entries(GEARS)) {
      const title = gear.label + 'を作る (' + gear.credits + ' C ＋ ' +
        Object.entries(gear.materials).map(([item, n]) => LOOT[item].label + n).join('、') + ')';
      const canCraft = progress.credits >= gear.credits &&
        Object.entries(gear.materials).every(([item, n]) => progress.stash[item] >= n);
      newButton(title, !canCraft, () => account.craft(key));
      if (!progress.gear[key]) continue;
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = picked[key];
      box.addEventListener('change', () => { picked[key] = box.checked; });
      label.append(box, ' ' + gear.label + 'を持ち込む (保有 ' + progress.gear[key] + ')');
      take.append(label);
    }
  }
  update();
  return {
    deploy() {
      const loadout = account.deploy(picked);
      if (loadout) view.hidden = true;
      return loadout;
    },
    settle(win, cargo, loadout) {
      account.settle(win, cargo, loadout);
      update();
      view.hidden = false;
      menu.dataset.phase = 'result';
    },
  };
}
